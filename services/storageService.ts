import { Course, Document, SystemSettings } from '../types';
import { FirebaseService } from './firebase';
import { 
  collection, 
  getDocs, 
  addDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  updateDoc 
} from 'firebase/firestore';
import { 
  ref, 
  uploadString, 
  getDownloadURL, 
  deleteObject 
} from 'firebase/storage';

const COURSES_KEY = 'quicklearn_courses_v3';
const DOCS_META_KEY = 'quicklearn_docs_v3';
const PREFS_KEY = 'quicklearn_prefs_v1';
const PIN_KEY = 'quicklearn_pin';
const SETTINGS_KEY = 'quicklearn_settings_v1';

// IndexedDB Constants for Local Mode
const DB_NAME = 'QuickLearnDB';
const STORE_NAME = 'files';
const DB_VERSION = 1;

const generateId = () => Math.random().toString(36).substr(2, 9);

// --- Local IndexedDB Helpers ---
const openLocalDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = (event) => resolve((event.target as IDBOpenDBRequest).result);
    request.onerror = (event) => reject((event.target as IDBOpenDBRequest).error);
  });
};

const localDbSave = async (id: string, content: string): Promise<void> => {
    const db = await openLocalDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(content, id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
};

const localDbGet = async (id: string): Promise<string | null> => {
    const db = await openLocalDB();
    return new Promise((resolve, reject) => {
        const req = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
    });
};

const localDbDelete = async (id: string): Promise<void> => {
    const db = await openLocalDB();
    return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
    });
};

// --- Main Service ---

export const StorageService = {
  isCloudMode: () => FirebaseService.isConfigured(),

  // --- Courses ---

  fetchCourses: async (): Promise<Course[]> => {
    if (FirebaseService.isConfigured()) {
        const db = FirebaseService.getDb();
        if(!db) return [];
        try {
            const snap = await getDocs(collection(db, 'courses'));
            return snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
        } catch(e) { console.error(e); return []; }
    } else {
        // Local
        const data = localStorage.getItem(COURSES_KEY);
        return data ? JSON.parse(data) : [];
    }
  },

  saveCourse: async (course: Omit<Course, 'id' | 'createdAt'>): Promise<Course> => {
    const newCourse: any = {
      ...course,
      createdAt: Date.now(),
      isHidden: false,
    };

    if (FirebaseService.isConfigured()) {
        const db = FirebaseService.getDb()!;
        const ref = await addDoc(collection(db, 'courses'), newCourse);
        return { ...newCourse, id: ref.id };
    } else {
        const courses = await StorageService.fetchCourses();
        newCourse.id = generateId();
        localStorage.setItem(COURSES_KEY, JSON.stringify([...courses, newCourse]));
        return newCourse;
    }
  },

  deleteCourse: async (courseId: string) => {
    if (FirebaseService.isConfigured()) {
        const db = FirebaseService.getDb()!;
        await deleteDoc(doc(db, 'courses', courseId));
        // Note: In a real app, we should use Cloud Functions to recursively delete sub-documents.
        // For now, we leave orphaned docs to keep client code simple.
    } else {
        const courses = await StorageService.fetchCourses();
        const newCourses = courses.filter(c => c.id !== courseId);
        localStorage.setItem(COURSES_KEY, JSON.stringify(newCourses));
        // Clean docs
        const allDocsStr = localStorage.getItem(DOCS_META_KEY);
        if(allDocsStr) {
            const allDocs: Document[] = JSON.parse(allDocsStr);
            const toDelete = allDocs.filter(d => d.courseId === courseId);
            toDelete.forEach(d => localDbDelete(d.id));
            const toKeep = allDocs.filter(d => d.courseId !== courseId);
            localStorage.setItem(DOCS_META_KEY, JSON.stringify(toKeep));
        }
    }
  },

  toggleCourseVisibility: async (courseId: string, currentStatus: boolean): Promise<boolean> => {
    const newStatus = !currentStatus;
    if (FirebaseService.isConfigured()) {
        const db = FirebaseService.getDb()!;
        await updateDoc(doc(db, 'courses', courseId), { isHidden: newStatus });
    } else {
        const courses = await StorageService.fetchCourses();
        const idx = courses.findIndex(c => c.id === courseId);
        if(idx > -1) {
            courses[idx].isHidden = newStatus;
            localStorage.setItem(COURSES_KEY, JSON.stringify(courses));
        }
    }
    return newStatus;
  },

  // --- Documents ---

  fetchDocuments: async (courseId: string): Promise<Document[]> => {
      if (FirebaseService.isConfigured()) {
          const db = FirebaseService.getDb()!;
          const q = query(collection(db, 'documents'), where('courseId', '==', courseId));
          const snap = await getDocs(q);
          const docs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Document));
          return docs.sort((a, b) => b.createdAt - a.createdAt);
      } else {
          const data = localStorage.getItem(DOCS_META_KEY);
          if(!data) return [];
          const all: Document[] = JSON.parse(data);
          return all.filter(d => d.courseId === courseId).sort((a, b) => b.createdAt - a.createdAt);
      }
  },

  loadDocumentContent: async (doc: Document): Promise<string | null> => {
      if (FirebaseService.isConfigured()) {
          // In cloud mode, content is either a direct string (link/code) or a URL (file/video)
          // If it's a URL to Firebase Storage (file/video), we return it directly (it's a public/signed URL)
          // However, for Text/Code stored in Firestore, 'content' field has the data.
          // BUT, for very large files, we might have stored them in Storage even if text.
          
          // Current logic: 'content' field in Firestore holds the data OR the URL.
          // If type is 'file' or 'video', content is the download URL.
          // If type is 'text' or 'code', content is the text.
          return doc.content;
      } else {
          // Local Mode
          // Check LS first (legacy or small text)
          if(doc.content && doc.content.length > 50) return doc.content; // If content is in metadata (link/short text)
          
          // Check IDB
          const blob = await localDbGet(doc.id);
          return blob || doc.content;
      }
  },

  saveDocument: async (docData: Omit<Document, 'id' | 'createdAt'>): Promise<Document> => {
      const isCloud = FirebaseService.isConfigured();
      const newId = generateId();
      let finalContent = docData.content;

      if (isCloud) {
          // If it's a heavy file/video, upload to Storage
          if (docData.type === 'file' || docData.type === 'video' || (docData.type === 'code_project' && docData.content.length > 100000)) {
               const storage = FirebaseService.getStorage()!;
               const storageRef = ref(storage, `uploads/${docData.courseId}/${newId}_${docData.fileName || 'file'}`);
               
               // docData.content is a DataURL (base64) from UploadModal
               await uploadString(storageRef, docData.content, 'data_url');
               finalContent = await getDownloadURL(storageRef);
          }
          
          // Save Metadata to Firestore
          const newDoc: any = {
              ...docData,
              content: finalContent,
              createdAt: Date.now()
          };
          
          const db = FirebaseService.getDb()!;
          const refRes = await addDoc(collection(db, 'documents'), newDoc);
          return { ...newDoc, id: refRes.id };

      } else {
          // Local Mode
          const newDoc: Document = {
              ...docData,
              id: newId,
              createdAt: Date.now(),
              content: "" // Don't store heavy in LS
          };

          // Save Heavy
          if (docData.type === 'file' || docData.type === 'video' || docData.type === 'code_project') {
              await localDbSave(newId, docData.content);
          } else {
              // Text/Link/Code - store in metadata if small, or IDB if big?
              // For consistency with previous code, store Links in content, others in IDB if strict
              // But 'content' prop is used for display. 
              // Let's store everything in IDB for safety except links
              if(docData.type === 'link') {
                  newDoc.content = docData.content;
              } else {
                  await localDbSave(newId, docData.content);
              }
          }

          // Save Metadata
          const allDocs = await StorageService.fetchDocuments(docData.courseId); // Wait, fetchDocuments filters. We need all.
          const rawLS = localStorage.getItem(DOCS_META_KEY);
          const fullList = rawLS ? JSON.parse(rawLS) : [];
          localStorage.setItem(DOCS_META_KEY, JSON.stringify([...fullList, newDoc]));
          
          return newDoc;
      }
  },

  // Fixed: renaming parameter 'doc' to 'document' to avoid shadowing Firestore's 'doc' function
  deleteDocument: async (document: Document) => {
      if (FirebaseService.isConfigured()) {
          const db = FirebaseService.getDb()!;
          await deleteDoc(doc(db, 'documents', document.id));
          // Delete storage if needed
          if ((document.type === 'file' || document.type === 'video') && document.content.startsWith('http')) {
             try {
                 const storage = FirebaseService.getStorage()!;
                 // Extract ref from URL is hard, better to reconstruct path if possible or ignore
                 // For now, we skip deleting the file from bucket to avoid permission errors if simpler setup
             } catch(e) {}
          }
      } else {
          await localDbDelete(document.id);
          const rawLS = localStorage.getItem(DOCS_META_KEY);
          if(rawLS) {
              const list: Document[] = JSON.parse(rawLS);
              localStorage.setItem(DOCS_META_KEY, JSON.stringify(list.filter(d => d.id !== document.id)));
          }
      }
  },

  // --- Sync Util ---
  getNextDocumentNumber: async (courseId: string): Promise<number> => {
      const docs = await StorageService.fetchDocuments(courseId);
      return docs.length + 1;
  },

  // --- Settings & Auth (Local Only for now) ---
  checkPin: (inputPin: string): boolean => {
    const storedPin = localStorage.getItem(PIN_KEY) || '1826';
    return inputPin === storedPin;
  },

  changePin: (oldPin: string, newPin: string): boolean => {
     if (StorageService.checkPin(oldPin)) {
         localStorage.setItem(PIN_KEY, newPin);
         return true;
     }
     return false;
  },

  getUserEmail: (): string | null => {
      const data = localStorage.getItem(PREFS_KEY);
      try { return data ? JSON.parse(data).email : null; } catch (e) { return null; }
  },

  setUserEmail: (email: string) => {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ email }));
  },

  getSystemSettings: (): SystemSettings => {
      const data = localStorage.getItem(SETTINGS_KEY);
      if (data) { try { return JSON.parse(data); } catch (e) {} }
      return { lockedYears: [1, 3], defaultYear: 2, defaultSemester: 1 };
  },

  saveSystemSettings: (settings: SystemSettings) => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }
};