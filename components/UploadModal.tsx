import React, { useState } from 'react';
import { X, Upload, FileText, Link as LinkIcon, Video, Code, Loader, Terminal, Folder } from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (title: string, content: string, type: 'text' | 'file' | 'link' | 'video' | 'code_project' | 'code_snippet', fileName?: string, language?: string) => void;
  nextDocNumber: number;
}

const UploadModal: React.FC<UploadModalProps> = ({ isOpen, onClose, onUpload, nextDocNumber }) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'code' | 'project' | 'link' | 'video'>('upload');
  const [file, setFile] = useState<File | null>(null);
  const [folderFiles, setFolderFiles] = useState<FileList | null>(null);
  const [text, setText] = useState('');
  const [url, setUrl] = useState('');
  const [customTitle, setCustomTitle] = useState(`שיעור ${nextDocNumber}`);
  const [isLoading, setIsLoading] = useState(false);
  const [codeLanguage, setCodeLanguage] = useState<'javascript' | 'python' | 'csharp'>('javascript');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleFolderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          setFolderFiles(e.target.files);
          setCustomTitle("פרויקט WEB (תיקייה)");
      }
  };

  const processFolderToZip = async (files: FileList): Promise<string | null> => {
      try {
          let html = "<h1>Index not found</h1>";
          let css = "";
          let js = "";

          for (let i = 0; i < files.length; i++) {
              const f = files[i];
              if (f.name.endsWith('.html')) html = await f.text();
              if (f.name.endsWith('.css')) css = await f.text();
              if (f.name.endsWith('.js')) js = await f.text();
          }

          return JSON.stringify({ html, css, js });
      } catch (e) {
          console.error(e);
          return null;
      }
  };

  const handleZipProject = async (file: File): Promise<string | null> => {
    return new Promise((resolve) => {
        if (!window.JSZip) {
             console.error("JSZip not loaded");
             alert("רכיב ZIP לא נטען. אנא רענן את העמוד.");
             resolve(null);
             return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const result = e.target?.result;
                const zip = new window.JSZip(result);
                
                let html = "";
                let css = "";
                let js = "";

                Object.keys(zip.files).forEach(filename => {
                    const lower = filename.toLowerCase();
                    if (lower.endsWith('.html')) html = zip.file(filename).asText();
                    if (lower.endsWith('.css')) css = zip.file(filename).asText();
                    if (lower.endsWith('.js')) js = zip.file(filename).asText();
                });

                resolve(JSON.stringify({ html, css, js }));
            } catch (err) {
                console.error("Zip Error", err);
                alert("שגיאה בקריאת קובץ ה-ZIP.");
                resolve(null);
            }
        };
        reader.onerror = () => resolve(null);
        reader.readAsArrayBuffer(file);
    });
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
        if (activeTab === 'upload' && file) {
            const ext = file.name.split('.').pop()?.toLowerCase();
            
            // Code File Detection
            if (['js', 'py', 'cs', 'html', 'css', 'json', 'ts', 'jsx', 'tsx'].includes(ext || '')) {
                const textContent = await file.text();
                let lang = 'javascript';
                if(ext === 'py') lang = 'python';
                if(ext === 'cs') lang = 'csharp';
                if(ext === 'html') lang = 'html';
                if(ext === 'css') lang = 'css';
                
                onUpload(customTitle, textContent, 'code_snippet', file.name, lang);
                handleClose();
                return;
            }

            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                let type: 'video' | 'file' = 'file';
                if (file.type.startsWith('video/')) type = 'video';
                
                let finalContent = content;
                
                if (ext === 'pdf' && !content.includes('application/pdf')) {
                    finalContent = content.replace('data:', 'data:application/pdf;');
                }
                
                if (ext === 'docx' && !content.includes('application/vnd.openxmlformats-officedocument.wordprocessingml.document')) {
                   finalContent = content.replace(/^data:[^;]+;/, 'data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;');
                }

                if (ext === 'pptx' && !content.includes('application/vnd.openxmlformats-officedocument.presentationml.presentation')) {
                   finalContent = content.replace(/^data:[^;]+;/, 'data:application/vnd.openxmlformats-officedocument.presentationml.presentation;');
                }
                
                onUpload(customTitle, finalContent, type, file.name);
                handleClose();
            };
            reader.readAsDataURL(file);

        } else if (activeTab === 'video' && file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const content = e.target?.result as string;
                onUpload(customTitle, content, 'video', file.name);
                handleClose();
            };
            reader.readAsDataURL(file);

        } else if (activeTab === 'project') {
             if (folderFiles) {
                 const projectContent = await processFolderToZip(folderFiles);
                 if (projectContent) {
                     onUpload(customTitle, projectContent, 'code_project', 'פרויקט תיקייה');
                     handleClose();
                 }
             } else if (file && file.name.endsWith('.zip')) {
                 const projectContent = await handleZipProject(file);
                 if (projectContent) {
                     onUpload(customTitle, projectContent, 'code_project', file.name);
                     handleClose();
                 }
             }

        } else if (activeTab === 'code' && text.trim()) {
            onUpload(customTitle, text, 'code_snippet', undefined, codeLanguage);
            handleClose();

        } else if (activeTab === 'link' && url.trim()) {
            onUpload(customTitle, url, 'link');
            handleClose();
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setFolderFiles(null);
    setText('');
    setUrl('');
    setCustomTitle(`שיעור ${nextDocNumber}`);
    setIsLoading(false);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 shrink-0">
          <h3 className="text-lg font-bold text-gray-800">הוסף תוכן</h3>
          <button onClick={handleClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
            
          <div className="mb-4">
             <label className="block text-sm font-medium text-gray-700 mb-1">כותרת</label>
             <input 
                type="text" 
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-right"
             />
          </div>

          <div className="flex flex-wrap gap-2 mb-6 bg-gray-100 p-1 rounded-lg">
            {[
                { id: 'upload', icon: Upload, label: 'קובץ' },
                { id: 'video', icon: Video, label: 'וידאו' },
                { id: 'project', icon: Folder, label: 'פרויקט WEB' },
                { id: 'code', icon: Terminal, label: 'קוד' },
                { id: 'link', icon: LinkIcon, label: 'קישור' },
            ].map(tab => (
                 <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 min-w-[70px] py-2 text-xs md:text-sm font-medium rounded-md transition-all flex items-center justify-center gap-1.5 
                        ${activeTab === tab.id ? 'bg-white shadow text-primary' : 'text-gray-500 hover:text-gray-700'}
                    `}
                 >
                    <tab.icon size={16} /> {tab.label}
                 </button>
            ))}
          </div>

          <div className="min-h-[160px] flex flex-col justify-center">
            {activeTab === 'upload' && (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors relative">
                <input 
                    type="file" 
                    accept=".pdf,.docx,.pptx,.txt"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                />
                <div className="p-3 bg-white rounded-full shadow-sm mb-2">
                    <Upload size={24} className="text-primary" />
                </div>
                <p className="text-sm text-gray-800 font-bold text-center px-4 mb-1">
                    {file ? file.name : "Word, PDF, PPTX"}
                </p>
                <p className="text-xs text-gray-500 text-center mb-2">
                    גרור את הקובץ לכאן או לחץ לבחירה
                </p>
                </div>
            )}

            {activeTab === 'video' && (
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors relative">
                <input 
                    type="file" 
                    accept="video/*"
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                />
                <div className="p-3 bg-white rounded-full shadow-sm mb-2">
                    <Video size={24} className="text-secondary" />
                </div>
                <p className="text-sm text-gray-600 font-medium text-center px-4">
                    {file ? file.name : "גרור וידאו (MP4, WEBM) לכאן"}
                </p>
                </div>
            )}

            {activeTab === 'project' && (
                <div className="flex flex-col gap-4">
                     <div className="border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center bg-gray-50 hover:bg-gray-100 transition-colors relative">
                        <input 
                            type="file" 
                            accept=".zip"
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={handleFileChange}
                        />
                        <div className="p-2 bg-white rounded-full shadow-sm mb-2">
                            <Code size={20} className="text-accent" />
                        </div>
                        <p className="text-xs text-gray-600 font-medium text-center">
                            {file ? file.name : "העלה קובץ ZIP"}
                        </p>
                    </div>

                    <div className="relative flex items-center py-2">
                        <div className="flex-grow border-t border-gray-300"></div>
                        <span className="flex-shrink-0 mx-4 text-gray-400 text-xs">או תיקייה</span>
                        <div className="flex-grow border-t border-gray-300"></div>
                    </div>

                    <div className="border-2 border-dashed border-indigo-200 rounded-xl p-6 flex flex-col items-center justify-center bg-indigo-50 hover:bg-indigo-100 transition-colors relative">
                        <input 
                            type="file"
                            // @ts-ignore
                            webkitdirectory="" 
                            directory=""
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            onChange={handleFolderChange}
                        />
                        <div className="p-2 bg-white rounded-full shadow-sm mb-2">
                            <Folder size={20} className="text-indigo-500" />
                        </div>
                        <p className="text-xs text-gray-600 font-medium text-center">
                            {folderFiles ? `${folderFiles.length} קבצים נבחרו` : "גרור תיקייה לכאן"}
                        </p>
                    </div>
                </div>
            )}

            {activeTab === 'link' && (
                <div>
                    <label className="block text-sm text-gray-600 mb-2">קישור למסמך</label>
                    <input 
                        type="url"
                        placeholder="https://..."
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-right"
                    />
                </div>
            )}

            {activeTab === 'code' && (
                <div className="flex flex-col h-full">
                     <div className="flex gap-2 mb-2">
                        {['javascript', 'python', 'csharp'].map(lang => (
                             <button
                                key={lang}
                                onClick={() => setCodeLanguage(lang as any)}
                                className={`px-3 py-1 rounded text-xs font-bold capitalize border ${codeLanguage === lang ? 'bg-gray-800 text-white border-gray-800' : 'bg-white text-gray-600 border-gray-300'}`}
                             >
                                 {lang}
                             </button>
                        ))}
                     </div>
                    <textarea
                        className="w-full h-48 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent outline-none resize-none text-sm font-mono bg-gray-50 text-left"
                        dir="ltr"
                        placeholder={`הדבק קוד ${codeLanguage} כאן...`}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        spellCheck={false}
                    ></textarea>
                </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t border-gray-100 shrink-0">
          <button 
            onClick={handleSubmit}
            disabled={isLoading || ((activeTab === 'upload' || activeTab === 'video') && !file) || ((activeTab === 'project') && (!file && !folderFiles)) || (activeTab === 'code' && !text) || (activeTab === 'link' && !url)}
            className="w-full bg-primary text-white px-4 py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading && <Loader size={18} className="animate-spin" />}
            {isLoading ? "שומר במכשיר..." : "הוסף לקורס"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;