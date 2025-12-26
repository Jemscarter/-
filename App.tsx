import React, { useState, useEffect } from 'react';
import { Plus, ArrowRight, Search, FileText, Trash2, Github, LayoutGrid, BookOpen, Lock, Video, Code, Terminal, Settings, ChevronDown, ChevronUp, Cloud } from 'lucide-react';
import { Course, Document, Year, Semester, SystemSettings } from './types';
import { StorageService } from './services/storageService';
import CourseCard from './components/CourseCard';
import AddCourseModal from './components/AddCourseModal';
import UploadModal from './components/UploadModal';
import DocumentPreviewModal from './components/DocumentPreviewModal';
import PinModal from './components/PinModal';
import SettingsModal from './components/SettingsModal';

function App() {
  const [systemSettings, setSystemSettings] = useState<SystemSettings>(StorageService.getSystemSettings());
  const [selectedYear, setSelectedYear] = useState<Year>(systemSettings.defaultYear);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isCloud, setIsCloud] = useState(false);

  // Modals
  const [isAddCourseModalOpen, setIsAddCourseModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [pinAction, setPinAction] = useState<'delete_course' | 'settings' | null>(null);
  const [courseToDelete, setCourseToDelete] = useState<string | null>(null);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  
  const [sem1Open, setSem1Open] = useState(true);
  const [sem2Open, setSem2Open] = useState(true);
  const [nextDocNum, setNextDocNum] = useState(1);

  // Initial Load
  useEffect(() => {
    const init = async () => {
        setLoading(true);
        try {
            const loadedCourses = await StorageService.fetchCourses();
            setCourses(loadedCourses);
            setIsCloud(StorageService.isCloudMode());
        } catch(e) { console.error(e); }
        finally { setLoading(false); }
    };
    init();
  }, []);

  // Load docs when course selected
  useEffect(() => {
    if (selectedCourse) {
      setLoading(true);
      StorageService.fetchDocuments(selectedCourse.id).then(docs => {
          setDocuments(docs);
          setLoading(false);
          StorageService.getNextDocumentNumber(selectedCourse.id).then(num => setNextDocNum(num));
      });
    }
  }, [selectedCourse]);

  const handleYearChange = (year: Year) => {
      const isLocked = systemSettings.lockedYears.includes(year);
      if (isLocked) {
          if (confirm(`שנה ${year} חסומה כרגע. האם אתה בטוח?`)) setSelectedYear(year);
      } else {
          setSelectedYear(year);
      }
  };

  const handleAddCourse = async (name: string, year: Year, semester: Semester, color: string) => {
    try {
        setLoading(true);
        const newCourse = await StorageService.saveCourse({ name, year, semester, color });
        setCourses(prev => [...prev, newCourse]);
    } catch (e: any) {
        alert("שגיאה בשמירת הקורס.");
    } finally { setLoading(false); }
  };

  const initiateDeleteCourse = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCourseToDelete(id);
    setPinAction('delete_course');
    setIsPinModalOpen(true);
  };

  const initiateHideCourse = async (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      const course = courses.find(c => c.id === id);
      if(course) {
          await StorageService.toggleCourseVisibility(id, course.isHidden || false);
          // Refresh local state optimization
          setCourses(prev => prev.map(c => c.id === id ? { ...c, isHidden: !c.isHidden } : c));
      }
  }

  const handlePinSuccess = async () => {
    if (pinAction === 'delete_course' && courseToDelete) {
        setLoading(true);
        await StorageService.deleteCourse(courseToDelete);
        setCourses(prev => prev.filter(c => c.id !== courseToDelete));
        setCourseToDelete(null);
        setLoading(false);
    } else if (pinAction === 'settings') {
        setIsSettingsModalOpen(true);
    }
    setPinAction(null);
  };

  const handleUploadDocument = async (title: string, content: string, type: 'text' | 'file' | 'link' | 'video' | 'code_project' | 'code_snippet', fileName?: string, language?: string) => {
    if (!selectedCourse) return;
    try {
        setLoading(true); // Uploading can take time
        const newDoc = await StorageService.saveDocument({ courseId: selectedCourse.id, title, content, type, fileName, language: language as any });
        setDocuments(prev => [newDoc, ...prev]);
    } catch (e: any) {
        console.error(e);
        alert("שגיאה בשמירת המסמך.");
    } finally { setLoading(false); }
  };

  const handleDeleteDocument = async (doc: Document, e: React.MouseEvent) => {
    e.stopPropagation();
    if(confirm("למחוק את המסמך הזה?")) {
      await StorageService.deleteDocument(doc);
      setDocuments(prev => prev.filter(d => d.id !== doc.id));
    }
  }

  const filteredCourses = courses.filter(c => c.year === selectedYear && c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const sem1Courses = filteredCourses.filter(c => c.semester === 1);
  const sem2Courses = filteredCourses.filter(c => c.semester === 2);

  const renderCourseGrid = (courseList: Course[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {courseList.map(course => (
            <CourseCard 
                key={course.id} 
                course={{...course}} 
                onClick={() => setSelectedCourse(course)}
                onDelete={(e) => initiateDeleteCourse(course.id, e)}
                onToggleHide={(e) => initiateHideCourse(course.id, e)}
                docCount={0} // Optimistic/Lazy count
            />
        ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F3F4F6] pb-20 font-sans" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 shadow-sm transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
             {selectedCourse && (
                <button onClick={() => setSelectedCourse(null)} className="p-2 -mr-2 rounded-full hover:bg-gray-100 text-gray-600 transition-colors">
                  <ArrowRight size={20} />
                </button>
             )}
            <h1 className="text-xl md:text-2xl font-bold text-gray-800 tracking-tight flex items-center gap-2">
               <span className={`text-white rounded-lg p-1 ${isCloud ? 'bg-indigo-600' : 'bg-gray-500'}`} title={isCloud ? "מחובר לענן" : "מקומי"}><LayoutGrid size={20} /></span>
               <span className="hidden xs:inline">{selectedCourse ? selectedCourse.name : 'QuickLearn'}</span>
            </h1>
          </div>
          
          {!selectedCourse && (
            <div className="relative hidden md:block flex-1 max-w-lg mx-auto">
              <input type="text" placeholder="חפש קורס..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pr-11 pl-4 py-2.5 rounded-full bg-white border border-gray-300 shadow-sm focus:ring-4 focus:ring-primary/20 focus:border-primary outline-none text-base transition-all text-right" />
              <Search className="absolute right-4 top-3 text-gray-400" size={18} />
            </div>
          )}

          <div className="flex items-center gap-2 shrink-0">
            {isCloud && !selectedCourse && (
              <span title="מחובר לענן">
                <Cloud size={16} className="text-indigo-500 animate-pulse" />
              </span>
            )}
            {!selectedCourse && (
                <button onClick={() => { setPinAction('settings'); setIsPinModalOpen(true); }} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors"><Settings size={20} /></button>
            )}
            {selectedCourse && (
               <button onClick={() => setIsUploadModalOpen(true)} disabled={loading} className="flex items-center gap-2 bg-primary hover:bg-indigo-700 text-white px-4 py-2 rounded-full text-sm font-bold transition-all shadow-md active:scale-95 disabled:opacity-50">
                  <Plus size={18} /><span className="hidden sm:inline">הוסף מסמך</span>
               </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading && !selectedCourse && <div className="text-center py-10"><div className="animate-spin inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div><p className="mt-2 text-gray-500">טוען קורסים...</p></div>}
        
        {!loading && !selectedCourse && (
          <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row items-center justify-between mb-8 gap-4">
               <div className="flex bg-white p-1 rounded-2xl shadow-sm border border-gray-100 w-full sm:w-auto overflow-x-auto">
                 {[1, 2, 3].map((year) => {
                    const isLocked = systemSettings.lockedYears.includes(year as Year);
                    return (
                        <button
                            key={year}
                            onClick={() => handleYearChange(year as Year)}
                            className={`flex-1 sm:flex-none px-6 py-2 rounded-xl text-sm font-bold transition-all duration-300 whitespace-nowrap flex items-center justify-center gap-2 ${selectedYear === year ? 'bg-primary text-white shadow-md' : isLocked ? 'text-gray-400 hover:bg-gray-50' : 'text-gray-500 hover:bg-gray-50'}`}
                        >
                            שנה {year}
                            {isLocked && <Lock size={12} className={selectedYear === year ? "text-white/70" : "text-orange-400"} />}
                        </button>
                    );
                 })}
               </div>
               
               <button onClick={() => setIsAddCourseModalOpen(true)} className="flex items-center gap-2 bg-white text-primary border border-primary px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-50 transition-colors shadow-sm">
                   <Plus size={18} /> קורס חדש
               </button>
            </div>

            <div className="space-y-8">
                {[
                    { id: 1, title: 'סמסטר 1', courses: sem1Courses, open: sem1Open, setOpen: setSem1Open },
                    { id: 2, title: 'סמסטר 2', courses: sem2Courses, open: sem2Open, setOpen: setSem2Open }
                ].sort((a, b) => (systemSettings.defaultSemester === 2 ? b.id - a.id : a.id - b.id)).map(section => (
                    <div key={section.id} className="bg-white/50 rounded-2xl border border-gray-200 overflow-hidden">
                        <button 
                            onClick={() => section.setOpen(!section.open)}
                            className="w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors"
                        >
                            <div className="flex items-center gap-3">
                                <span className="bg-indigo-100 text-indigo-700 font-bold px-3 py-1 rounded-lg text-sm">{section.title}</span>
                                <span className="text-gray-400 text-sm">({section.courses.length} קורסים)</span>
                            </div>
                            {section.open ? <ChevronUp size={20} className="text-gray-400"/> : <ChevronDown size={20} className="text-gray-400"/>}
                        </button>
                        
                        {section.open && (
                            <div className="p-6 border-t border-gray-100">
                                {section.courses.length > 0 ? renderCourseGrid(section.courses) : (
                                    <p className="text-center text-gray-400 italic py-4">אין קורסים בסמסטר זה</p>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>
            
             {filteredCourses.length === 0 && courses.length > 0 && (
                <div className="text-center py-20 animate-pulse">
                    <p className="text-gray-400">אין קורסים תואמים לחיפוש בשנה זו.</p>
                </div>
            )}
          </div>
        )}

        {selectedCourse && (
          <div className="animate-fade-in space-y-6">
             <div className="flex items-center gap-2 text-sm text-gray-500 bg-white px-4 py-2 rounded-lg shadow-sm w-fit">
                <span>שנה {selectedCourse.year}</span>
                <span>•</span>
                <span>סמסטר {selectedCourse.semester}</span>
             </div>

             {loading ? <div className="text-center py-20 text-gray-400">טוען מסמכים...</div> : (
                 <div className="flex flex-col gap-4">
                    {documents.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-dashed border-gray-200">
                        <div className="w-20 h-20 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center mb-4"><BookOpen size={40} /></div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">אין מסמכים</h3>
                        <p className="text-gray-500 text-center max-w-sm mb-6">הקורס עדיין ריק.</p>
                        <button onClick={() => setIsUploadModalOpen(true)} className="text-primary font-bold hover:underline">+ הוסף מסמך</button>
                      </div>
                    ) : (
                      documents.map((doc) => (
                        <div key={doc.id} onClick={() => setPreviewDoc(doc)} className="bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-gray-100 hover:shadow-lg hover:border-primary/20 hover:-translate-y-0.5 transition-all cursor-pointer flex items-start justify-between gap-4 group">
                          <div className="flex items-start gap-4 flex-1 min-w-0">
                            <div className={`w-12 h-12 rounded-xl flex-shrink-0 flex items-center justify-center shadow-sm ${doc.type === 'link' ? 'bg-gray-800 text-white' : doc.type === 'video' ? 'bg-red-500 text-white' : doc.type === 'code_project' ? 'bg-yellow-500 text-white' : 'bg-indigo-100 text-indigo-600'}`}>
                               {doc.type === 'link' && <Github size={24} />} {doc.type === 'text' && <FileText size={24} />} {doc.type === 'file' && <FileText size={24} />} {doc.type === 'video' && <Video size={24} />} {doc.type === 'code_project' && <Code size={24} />} {doc.type === 'code_snippet' && <Terminal size={24} />}
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-center">
                               <h4 className="font-bold text-gray-800 truncate text-lg mb-1">{doc.title}</h4>
                               <div className="text-xs text-gray-400 flex flex-wrap items-center gap-2">
                                    <span>{new Date(doc.createdAt).toLocaleDateString('he-IL')}</span>
                                    {doc.fileName && <><span className="text-gray-300">|</span><span className="truncate max-w-[150px] dir-ltr">{doc.fileName}</span></>}
                               </div>
                            </div>
                          </div>
                          <button onClick={(e) => handleDeleteDocument(doc, e)} className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"><Trash2 size={20} /></button>
                        </div>
                      ))
                    )}
                 </div>
             )}
          </div>
        )}
      </main>

      <AddCourseModal isOpen={isAddCourseModalOpen} onClose={() => setIsAddCourseModalOpen(false)} onAdd={handleAddCourse} currentYear={selectedYear} isRestricted={false} />
      {selectedCourse && <UploadModal isOpen={isUploadModalOpen} onClose={() => setIsUploadModalOpen(false)} onUpload={handleUploadDocument} nextDocNumber={nextDocNum} />}
      <DocumentPreviewModal document={previewDoc} onClose={() => setPreviewDoc(null)} />
      <PinModal isOpen={isPinModalOpen} onClose={() => { setIsPinModalOpen(false); setPinAction(null); setCourseToDelete(null); }} onSuccess={handlePinSuccess} />
      <SettingsModal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} />
    </div>
  );
}

export default App;