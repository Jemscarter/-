import React, { useState, useEffect } from 'react';
import { X, ShieldCheck, Save, AlertCircle, Settings as SettingsIcon, LayoutTemplate, Cloud, CloudOff } from 'lucide-react';
import { StorageService } from '../services/storageService';
import { FirebaseService } from '../services/firebase';
import { Year, Semester, SystemSettings, CloudConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'security' | 'system' | 'cloud'>('cloud');
  
  // Security State
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [message, setMessage] = useState<{type: 'success' | 'error', text: string} | null>(null);

  // System State
  const [settings, setSettings] = useState<SystemSettings>({
      lockedYears: [],
      defaultYear: 2,
      defaultSemester: 1
  });

  // Cloud State
  const [cloudConfig, setCloudConfig] = useState<CloudConfig>({
      apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: ''
  });
  const [isCloudActive, setIsCloudActive] = useState(false);

  useEffect(() => {
      if(isOpen) {
          setSettings(StorageService.getSystemSettings());
          setMessage(null);
          
          const existingConfig = FirebaseService.getConfig();
          if (existingConfig) {
              setCloudConfig(existingConfig);
              setIsCloudActive(true);
          } else {
              setIsCloudActive(false);
          }
      }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (newPin.length < 4) { setMessage({ type: 'error', text: "הקוד חייב להיות לפחות 4 תווים." }); return; }
    if (newPin !== confirmPin) { setMessage({ type: 'error', text: "הקודים אינם תואמים." }); return; }
    if (StorageService.changePin(currentPin, newPin)) {
        setMessage({ type: 'success', text: "הקוד שונה בהצלחה!" });
        setTimeout(() => { setCurrentPin(''); setNewPin(''); setConfirmPin(''); }, 1000);
    } else { setMessage({ type: 'error', text: "קוד ישן שגוי." }); }
  };

  const handleSaveSettings = () => {
      StorageService.saveSystemSettings(settings);
      setMessage({ type: 'success', text: "הגדרות נשמרו." });
      setTimeout(() => window.location.reload(), 1000);
  }

  const handleSaveCloud = () => {
      FirebaseService.saveConfig(cloudConfig);
      // Reload happens in service
  };

  const handleDisconnectCloud = () => {
      if(confirm("האם אתה בטוח? חיבור הענן יוסר ותחזור למצב מקומי.")) {
          FirebaseService.clearConfig();
      }
  };

  const toggleYearLock = (year: Year) => {
      const isLocked = settings.lockedYears.includes(year);
      setSettings({...settings, lockedYears: isLocked ? settings.lockedYears.filter(y => y !== year) : [...settings.lockedYears, year]});
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl animate-fade-in-up overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <SettingsIcon size={20} className="text-gray-600"/>
            הגדרות
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="flex bg-gray-100 p-1 mx-6 mt-4 rounded-lg overflow-x-auto">
             {[
                 {id: 'cloud', icon: Cloud, label: 'ענן / DB'},
                 {id: 'system', icon: LayoutTemplate, label: 'מערכת'},
                 {id: 'security', icon: ShieldCheck, label: 'אבטחה'}
             ].map(tab => (
                 <button 
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex-1 py-2 text-xs md:text-sm font-bold rounded-md flex items-center justify-center gap-2 transition-all whitespace-nowrap px-2 ${activeTab === tab.id ? 'bg-white shadow text-primary' : 'text-gray-500'}`}
                >
                    <tab.icon size={16} /> {tab.label}
                </button>
             ))}
        </div>
        
        <div className="p-6 overflow-y-auto">
            {message && (
                <div className={`p-3 rounded-lg text-sm font-medium flex items-center gap-2 mb-4 ${message.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    <AlertCircle size={16}/> {message.text}
                </div>
            )}

            {activeTab === 'cloud' && (
                <div className="space-y-4">
                    <div className={`p-4 rounded-xl border ${isCloudActive ? 'bg-indigo-50 border-indigo-200' : 'bg-gray-50 border-gray-200'}`}>
                        <div className="flex items-center gap-3 mb-2">
                            <div className={`p-2 rounded-full ${isCloudActive ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-200 text-gray-500'}`}>
                                {isCloudActive ? <Cloud size={24} /> : <CloudOff size={24} />}
                            </div>
                            <div>
                                <h4 className="font-bold text-gray-800">{isCloudActive ? "מחובר לענן" : "מצב מקומי (Offline)"}</h4>
                                <p className="text-xs text-gray-500">{isCloudActive ? "המידע מסונכרן ומשותף לכולם." : "המידע שמור בדפדפן שלך בלבד."}</p>
                            </div>
                        </div>
                    </div>

                    {!isCloudActive ? (
                        <div className="space-y-3">
                            <p className="text-sm text-gray-600">כדי לשתף מידע בין משתמשים, צור פרויקט ב-<a href="https://console.firebase.google.com" target="_blank" className="text-primary underline">Firebase</a> והדבק את ההגדרות כאן.</p>
                            <textarea 
                                className="w-full h-32 p-3 text-xs font-mono border border-gray-300 rounded-lg text-left bg-gray-50"
                                dir="ltr"
                                placeholder={`{
  "apiKey": "...",
  "authDomain": "...",
  "projectId": "...",
  "storageBucket": "...",
  "messagingSenderId": "...",
  "appId": "..."
}`}
                                onChange={(e) => {
                                    try {
                                        const parsed = JSON.parse(e.target.value);
                                        setCloudConfig(parsed);
                                    } catch(err) { /* ignore until valid json */ }
                                }}
                            ></textarea>
                            <button onClick={handleSaveCloud} className="w-full bg-primary text-white py-3 rounded-xl font-bold hover:bg-indigo-700 shadow transition-all">
                                התחבר לענן
                            </button>
                        </div>
                    ) : (
                        <div>
                             <p className="text-sm text-gray-600 mb-4">אתה מחובר לפרויקט: <b>{cloudConfig.projectId}</b></p>
                             <button onClick={handleDisconnectCloud} className="w-full bg-red-50 text-red-600 border border-red-200 py-3 rounded-xl font-bold hover:bg-red-100 transition-all">
                                התנתק (חזור למצב מקומי)
                            </button>
                        </div>
                    )}
                </div>
            )}

            {activeTab === 'system' && (
                <div className="space-y-6">
                    <div>
                        <h4 className="text-sm font-bold text-gray-700 mb-3">חסימת שנים</h4>
                        <div className="space-y-2">
                            {[1, 2, 3].map((year) => (
                                <label key={year} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                                    <span className="font-bold text-gray-700">שנה {year}</span>
                                    <input type="checkbox" checked={settings.lockedYears.includes(year as Year)} onChange={() => toggleYearLock(year as Year)} className="w-5 h-5 accent-primary rounded" />
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">שנה ברירת מחדל</label>
                            <select value={settings.defaultYear} onChange={(e) => setSettings({...settings, defaultYear: Number(e.target.value) as Year})} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold outline-none">
                                <option value={1}>שנה 1</option>
                                <option value={2}>שנה 2</option>
                                <option value={3}>שנה 3</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">סמסטר ברירת מחדל</label>
                            <select value={settings.defaultSemester} onChange={(e) => setSettings({...settings, defaultSemester: Number(e.target.value) as Semester})} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold outline-none">
                                <option value={1}>סמסטר 1</option>
                                <option value={2}>סמסטר 2</option>
                            </select>
                        </div>
                    </div>
                    <button onClick={handleSaveSettings} className="w-full bg-primary text-white py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-lg transition-all flex items-center justify-center gap-2">
                        <Save size={18} /> שמור הגדרות
                    </button>
                </div>
            )}

            {activeTab === 'security' && (
                <form onSubmit={handleChangePin} className="space-y-4">
                    <input type="password" inputMode="numeric" value={currentPin} onChange={(e) => setCurrentPin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-right" placeholder="קוד PIN ישן" required dir="ltr"/>
                    <input type="password" inputMode="numeric" value={newPin} onChange={(e) => setNewPin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-right" placeholder="קוד חדש" required dir="ltr"/>
                    <input type="password" inputMode="numeric" value={confirmPin} onChange={(e) => setConfirmPin(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg text-right" placeholder="אישור קוד חדש" required dir="ltr"/>
                    <button type="submit" className="w-full bg-gray-800 text-white py-3 rounded-xl font-bold hover:bg-gray-900 shadow-lg transition-all flex items-center justify-center gap-2 mt-4">
                        <Save size={18} /> עדכן סיסמה
                    </button>
                </form>
            )}
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;