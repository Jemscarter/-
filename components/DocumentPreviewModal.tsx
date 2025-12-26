import React, { useState, useRef, useEffect } from 'react';
import { X, ExternalLink, Download, Play, Pause, Maximize2, Terminal, AlertCircle, FileCode, FileText, Image as ImageIcon, ChevronRight, ChevronLeft, ZoomIn, ZoomOut, Presentation, Minimize2 } from 'lucide-react';
import { Document } from '../types';
import { StorageService } from '../services/storageService';

interface DocumentPreviewModalProps {
  document: Document | null;
  onClose: () => void;
}

/* --- Helper Components --- */

const CodeExecutor: React.FC<{ code: string, language: string }> = ({ code, language }) => {
    // ... (CodeExecutor implementation remains unchanged) ...
    const [output, setOutput] = useState<string[]>([]);
    const [isRunning, setIsRunning] = useState(false);
    const [isPyodideReady, setIsPyodideReady] = useState(false);

    useEffect(() => {
        if (language === 'python') {
             if (window.pyodide) {
                 setIsPyodideReady(true);
             } else if (window.loadPyodide) {
                 window.loadPyodide().then((p: any) => {
                     window.pyodide = p;
                     setIsPyodideReady(true);
                 });
             }
        }
    }, [language]);

    const runCode = async () => {
        setOutput([]);
        setIsRunning(true);
        try {
            if (language === 'javascript') {
                const logs: string[] = [];
                const originalLog = console.log;
                console.log = (...args) => { logs.push(args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ')); };
                try {
                    // eslint-disable-next-line
                    const result = new Function(code)();
                    if (result !== undefined) logs.push(String(result));
                } catch (e: any) { logs.push("Error: " + e.message); }
                console.log = originalLog;
                setOutput(logs.length ? logs : ["(ביצוע הסתיים ללא פלט)"]);
            } else if (language === 'python') {
                if (!isPyodideReady) { setOutput(["טוען את Python..."]); return; }
                // @ts-ignore
                window.pyodide.setStdout({ batched: (msg) => setOutput(prev => [...prev, msg]) });
                try {
                    // @ts-ignore
                    await window.pyodide.runPythonAsync(code);
                } catch(err: any) { setOutput(prev => [...prev, String(err)]); }
            } else { setOutput(["ההרצה אינה נתמכת בדפדפן."]); }
        } catch (e: any) { setOutput(prev => [...prev, "Error: " + e.message]); } finally { setIsRunning(false); }
    };

    return (
        <div className="flex flex-col h-full bg-[#1e1e1e] rounded-lg overflow-hidden font-mono text-sm shadow-lg border border-gray-700" dir="ltr">
             <div className="flex justify-between items-center bg-[#252526] px-4 py-2 border-b border-gray-700 shrink-0">
                 <div className="flex items-center gap-2">
                     <FileCode size={14} className="text-blue-400"/>
                     <span className="text-gray-300 text-xs uppercase font-bold">{language}</span>
                 </div>
                 {(language === 'javascript' || language === 'python') && (
                     <button onClick={runCode} disabled={isRunning} className={`flex items-center gap-2 px-3 py-1 rounded text-xs transition-colors font-bold ${isRunning ? 'bg-gray-600 text-gray-300' : 'bg-green-600 hover:bg-green-700 text-white'}`}>
                        <Play size={12} /> {isRunning ? 'רץ...' : 'הרץ'}
                     </button>
                 )}
             </div>
             <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
                 <div className="w-full md:w-3/5 p-4 border-b md:border-b-0 md:border-r border-gray-700 overflow-auto bg-[#1e1e1e]">
                     <pre className="text-blue-300 whitespace-pre-wrap leading-relaxed font-mono text-sm text-left">{code}</pre>
                 </div>
                 <div className="w-full md:w-2/5 bg-black p-4 text-green-400 overflow-auto flex flex-col border-t md:border-t-0 text-left">
                     <span className="text-gray-500 text-xs mb-2 select-none border-b border-gray-800 pb-1 font-bold">TERMINAL OUTPUT</span>
                     {output.map((line, i) => <div key={i} className="break-all border-b border-gray-900 pb-1 mb-1">{line}</div>)}
                 </div>
             </div>
        </div>
    );
};

const CodeSandbox: React.FC<{ initialCode: any }> = ({ initialCode }) => {
  // ... (CodeSandbox implementation remains unchanged) ...
  const [html, setHtml] = useState(initialCode.html || '<h1>Hello</h1>');
  const [css, setCss] = useState(initialCode.css || 'body { color: blue; }');
  const [js, setJs] = useState(initialCode.js || '');
  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js'>('html');
  const [srcDoc, setSrcDoc] = useState('');

  useEffect(() => {
    const timeout = setTimeout(() => {
        setSrcDoc(`<!DOCTYPE html><html><head><style>${css}</style></head><body>${html}<script>try{${js}}catch(e){console.error(e)}<\/script></body></html>`);
    }, 800);
    return () => clearTimeout(timeout);
  }, [html, css, js]);

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white rounded-lg border border-gray-700" dir="ltr">
        <div className="flex border-b border-gray-700 bg-gray-800 justify-between shrink-0">
            <div className="flex">{['html', 'css', 'js'].map(lang => (<button key={lang} onClick={() => setActiveTab(lang as any)} className={`px-5 py-3 text-xs font-bold uppercase ${activeTab === lang ? 'bg-[#1e1e1e] text-blue-400 border-t-2 border-blue-400' : 'text-gray-400'}`}>{lang}</button>))}</div>
            <div className="mr-4 flex items-center gap-2 text-xs font-bold text-green-400">LIVE PREVIEW</div>
        </div>
        <div className="flex-1 flex flex-col md:flex-row h-full min-h-0 overflow-hidden">
            <div className="w-full md:w-1/2 flex flex-col border-r border-gray-700 bg-[#1e1e1e]">
                <textarea className="flex-1 w-full bg-transparent p-4 text-sm font-mono outline-none resize-none text-gray-300" value={activeTab === 'html' ? html : activeTab === 'css' ? css : js} onChange={(e) => { const val = e.target.value; if(activeTab === 'html') setHtml(val); if(activeTab === 'css') setCss(val); if(activeTab === 'js') setJs(val); }} spellCheck={false} />
            </div>
            <div className="w-full md:w-1/2 bg-white relative"><iframe srcDoc={srcDoc} className="w-full h-full border-none absolute inset-0" sandbox="allow-scripts allow-modals" /></div>
        </div>
    </div>
  );
}

const VideoPlayer: React.FC<{ src: string }> = ({ src }) => {
    // ... (VideoPlayer implementation remains unchanged) ...
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [rate, setRate] = useState(1);
    const togglePlay = () => { if(videoRef.current) { if(videoRef.current.paused) { videoRef.current.play(); setIsPlaying(true); } else { videoRef.current.pause(); setIsPlaying(false); } } }
    return (
        <div className="w-full h-full flex flex-col items-center justify-center bg-black rounded-lg overflow-hidden relative group shadow-2xl" dir="ltr">
            <video ref={videoRef} src={src} className="max-h-full max-w-full object-contain" onClick={togglePlay} onEnded={() => setIsPlaying(false)} controls={false} />
            <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-6 flex items-center gap-6 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={togglePlay} className="text-white hover:text-primary"><Play size={28} /></button>
                <button onClick={() => { const r = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1; setRate(r); if(videoRef.current) videoRef.current.playbackRate = r; }} className="text-white font-bold text-xs bg-white/20 px-3 py-1.5 rounded">{rate}x</button>
            </div>
        </div>
    )
}

const PdfViewer: React.FC<{ url: string }> = ({ url }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [pdf, setPdf] = useState<any>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [scale, setScale] = useState(1.0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Auto-fit calculation
        const updateScale = () => {
             if (window.innerWidth < 768) {
                 // Mobile fit
                 setScale(0.6);
             } else {
                 // Desktop fit
                 setScale(1.2);
             }
        };
        updateScale();
    }, []);

    useEffect(() => {
        const loadPdf = async () => {
            if (!window.pdfjsLib) return;
            try {
                const loadingTask = window.pdfjsLib.getDocument(url);
                const pdfDoc = await loadingTask.promise;
                setPdf(pdfDoc);
                setLoading(false);
            } catch (err) { setLoading(false); }
        };
        loadPdf();
    }, [url]);

    useEffect(() => {
        const renderPage = async () => {
            if (!pdf || !canvasRef.current) return;
            const page = await pdf.getPage(pageNumber);
            
            const viewport = page.getViewport({ scale: scale });
            const canvas = canvasRef.current;
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;
            await page.render({ canvasContext: context, viewport: viewport }).promise;
        };
        renderPage();
    }, [pdf, pageNumber, scale]);

    if (loading) return <div className="h-full flex items-center justify-center"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div></div>;

    return (
        <div className="h-full flex flex-col bg-gray-100 rounded-lg overflow-hidden relative">
             <div ref={containerRef} className="flex-1 overflow-auto bg-gray-200/50 relative w-full p-2 md:p-8 text-center">
                 <div className="inline-block shadow-lg bg-white relative">
                     <canvas ref={canvasRef} dir="ltr" className="block" />
                 </div>
             </div>
             <div className="bg-white p-3 border-t border-gray-200 flex items-center justify-between shrink-0 shadow z-10">
                 <div className="flex items-center gap-2">
                     <button onClick={() => setPageNumber(p => Math.max(1, p - 1))} disabled={pageNumber <= 1} className="p-2 hover:bg-gray-100 rounded-full disabled:opacity-50"><ChevronRight size={20} /></button>
                     <span className="text-sm font-medium">עמוד {pageNumber} מתוך {pdf?.numPages}</span>
                     <button onClick={() => setPageNumber(p => Math.min(pdf?.numPages || 1, p + 1))} disabled={pageNumber >= (pdf?.numPages || 1)} className="p-2 hover:bg-gray-100 rounded-full disabled:opacity-50"><ChevronLeft size={20} /></button>
                 </div>
                 <div className="flex items-center gap-2">
                     <button onClick={() => setScale(s => Math.max(0.1, s - 0.05))} className="p-2 hover:bg-gray-100 rounded-full"><ZoomOut size={18} /></button>
                     <span className="text-sm w-12 text-center" dir="ltr">{Math.round(scale * 100)}%</span>
                     <button onClick={() => setScale(s => Math.min(5, s + 0.05))} className="p-2 hover:bg-gray-100 rounded-full"><ZoomIn size={18} /></button>
                 </div>
             </div>
        </div>
    );
}

const PptxSmartPreview: React.FC<{ url: string }> = ({ url }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const scrollWrapperRef = useRef<HTMLDivElement>(null);
    const [loading, setLoading] = useState(true);
    const [scale, setScale] = useState(0.5);

    useEffect(() => {
        // Set Default Scale based on device and orientation
        const width = window.innerWidth;
        const height = window.innerHeight;
        
        if (width < 768 && height > width) {
            // Mobile Portrait -> 30%
            setScale(0.3);
        } else if (width < 900) {
            // Mobile Landscape / Tablet -> 50%
            setScale(0.5);
        } else {
            // Desktop -> 50%
            setScale(0.5);
        }
    }, []);

    useEffect(() => {
        const render = async () => {
             let attempts = 0;
             while ((!window.$ || !window.$.fn.pptxToHtml) && attempts < 20) {
                 await new Promise(resolve => setTimeout(resolve, 500));
                 attempts++;
             }

             if (containerRef.current && window.$ && window.$.fn.pptxToHtml) {
                 containerRef.current.innerHTML = "";
                 try {
                     window.$(containerRef.current).pptxToHtml({
                         pptxFileUrl: url,
                         slideMode: false,
                         keyBoardShortCut: false,
                         mediaProcess: true,
                         slideModeConfig: { first: 1, nav: false, showPlayPauseBtn: false }
                     });
                     setLoading(false);
                     
                     // Center content logic
                     setTimeout(() => {
                         if (scrollWrapperRef.current) {
                             const wrapper = scrollWrapperRef.current;
                             const contentWidth = containerRef.current?.offsetWidth || 1000;
                             const wrapperWidth = wrapper.clientWidth;
                             // Scroll to middle
                             wrapper.scrollLeft = (contentWidth * scale - wrapperWidth) / 2;
                         }
                     }, 500);

                 } catch (e) { setLoading(false); }
             }
        }
        render();
    }, [url]); // Added dependency on url only, scale affects style directly

    return (
        <div className="h-full flex flex-col bg-gray-100 rounded-lg overflow-hidden relative">
            {/* Same container structure as PDF viewer for scrolling/zooming */}
            <div ref={scrollWrapperRef} className="flex-1 overflow-auto bg-gray-200/50 relative w-full p-2 md:p-8 text-center" dir="ltr">
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center z-20">
                         <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
                    </div>
                )}
                {/* Scale Transform Wrapper */}
                <div 
                    style={{ transform: `scale(${scale})`, transformOrigin: 'top center', transition: 'transform 0.1s ease-out' }} 
                    className="inline-block"
                >
                    <div ref={containerRef} className="pptx-container bg-white shadow-lg origin-top" style={{ width: '1000px' }}>
                        {/* PPTX Rendered Here */}
                    </div>
                </div>
            </div>
            
            {/* Zoom Controls Bar */}
            <div className="bg-white p-3 border-t border-gray-200 flex items-center justify-center gap-4 shrink-0 shadow z-10">
                 <button onClick={() => setScale(s => Math.max(0.1, s - 0.05))} className="p-2 hover:bg-gray-100 rounded-full"><ZoomOut size={18} /></button>
                 <span className="text-sm font-bold w-12 text-center" dir="ltr">{Math.round(scale * 100)}%</span>
                 <button onClick={() => setScale(s => Math.min(3, s + 0.05))} className="p-2 hover:bg-gray-100 rounded-full"><ZoomIn size={18} /></button>
                 <div className="text-xs text-gray-400 mr-4">מצגת PowerPoint</div>
            </div>
        </div>
    );
};

const DocxSmartPreview: React.FC<{ url: string }> = ({ url }) => {
    // ... (Docx implementation remains unchanged) ...
    const [content, setContent] = useState<string>('');
    useEffect(() => {
        const load = async () => {
            let attempts = 0; while (!window.mammoth && attempts < 20) { await new Promise(resolve => setTimeout(resolve, 200)); attempts++; }
            if (window.mammoth) {
                const res = await fetch(url); const buf = await res.arrayBuffer();
                const result = await window.mammoth.convertToHtml({ arrayBuffer: buf });
                setContent(result.value || "Empty");
            }
        }; load();
    }, [url]);
    return <div className="h-full overflow-y-auto bg-white"><div className="max-w-[21cm] mx-auto bg-white min-h-full p-8 md:p-12 shadow-sm my-4 border border-gray-100"><div className="prose prose-lg max-w-none" dangerouslySetInnerHTML={{ __html: content }} dir="auto" /></div></div>;
};

const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({ document, onClose }) => {
  // ... (Main Modal wrapper implementation remains unchanged) ...
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const modalContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
      // Reset state when doc changes
      setBlobUrl(null);
      setContent(null);

      if (!document) return;

      const loadContent = async () => {
          setLoading(true);
          try {
              // Fetch full content from IndexedDB (or legacy LS)
              const loadedContent = await StorageService.loadDocumentContent(document);
              if (!loadedContent) {
                  setContent(null);
                  return;
              }
              
              setContent(loadedContent);

              // If it's binary file type, create blob
              if (document.type === 'file' || document.type === 'video') {
                  const res = await fetch(loadedContent);
                  const blob = await res.blob();
                  setBlobUrl(URL.createObjectURL(blob));
              }
          } catch(e) {
              console.error(e);
          } finally {
              setLoading(false);
          }
      };

      loadContent();

      return () => { if (blobUrl) URL.revokeObjectURL(blobUrl); }
  }, [document]);

  if (!document) return null;

  const toggleFullScreen = () => {
      if (!window.document.fullscreenElement) {
          modalContentRef.current?.requestFullscreen();
      } else {
          if (window.document.exitFullscreen) {
            window.document.exitFullscreen();
          }
      }
  };

  const renderViewer = () => {
      if (loading) return <div className="flex h-full items-center justify-center gap-3"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div><span className="text-gray-500 font-bold">טוען תוכן כבד...</span></div>;
      
      if (!content) return <div className="flex items-center justify-center h-full text-red-500 font-bold">שגיאה בטעינת הקובץ. ייתכן שנמחק.</div>;

      if (document.type === 'code_project') { try { return <CodeSandbox initialCode={JSON.parse(content)} />; } catch(e) {} }
      if (document.type === 'code_snippet') return <CodeExecutor code={content} language={document.language || 'text'} />;
      if (document.type === 'text') return <textarea readOnly className="w-full h-full bg-white text-gray-800 p-8 text-base resize-none focus:outline-none" value={content} />;
      if (document.type === 'link') return <div className="flex flex-col items-center justify-center h-full text-center p-8"><ExternalLink size={32} className="text-indigo-500 mb-4"/><a href={content} target="_blank" className="bg-indigo-600 text-white px-8 py-3 rounded-full">פתח קישור</a></div>;
      
      if (blobUrl) {
          const lowerName = document.fileName?.toLowerCase() || '';
          if (document.type === 'video') return <div className="h-full bg-black flex items-center justify-center"><VideoPlayer src={blobUrl} /></div>;
          if (lowerName.includes('pptx')) return <PptxSmartPreview url={blobUrl} />;
          if (lowerName.includes('docx')) return <DocxSmartPreview url={blobUrl} />;
          if (content.includes('application/pdf') || lowerName.endsWith('.pdf')) return <PdfViewer url={blobUrl} />;
          return <div className="h-full flex items-center justify-center bg-gray-100"><img src={blobUrl} className="max-w-full max-h-full object-contain" /></div>;
      }
      return <div>Preview Unavailable</div>;
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-2 md:p-6 animate-fade-in">
      <div ref={modalContentRef} className="bg-white rounded-xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden relative">
        <div className="h-16 px-6 border-b border-gray-100 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-3 overflow-hidden">
             <div className="p-2 bg-gray-100 rounded-lg text-gray-600">{document.type === 'video' ? <Play size={20}/> : <FileText size={20}/>}</div>
             <h3 className="text-base font-bold text-gray-800 truncate">{document.title}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={toggleFullScreen} className="p-2 hover:bg-gray-100 rounded-full text-gray-400" title="מסך מלא">
                <Maximize2 size={20} />
            </button>
            <button onClick={onClose} className="p-2 hover:bg-red-50 hover:text-red-500 rounded-full text-gray-400">
                <X size={24} />
            </button>
          </div>
        </div>
        <div className="flex-1 bg-[#F3F4F6] overflow-hidden relative"><div className="absolute inset-0 p-4 md:p-6 flex flex-col"><div className="flex-1 bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">{renderViewer()}</div></div></div>
      </div>
    </div>
  );
};

export default DocumentPreviewModal;