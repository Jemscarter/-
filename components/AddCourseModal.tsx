import React, { useState, useEffect } from 'react';
import { X, Lock } from 'lucide-react';
import { Year, Semester } from '../types';
import { StorageService } from '../services/storageService';

interface AddCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (name: string, year: Year, semester: Semester, color: string) => void;
  currentYear: Year;
  isRestricted?: boolean;
}

const COLORS = [
  'bg-blue-500', 'bg-indigo-500', 'bg-purple-500', 
  'bg-pink-500', 'bg-rose-500', 'bg-orange-500', 
  'bg-emerald-500', 'bg-teal-500'
];

const AddCourseModal: React.FC<AddCourseModalProps> = ({ isOpen, onClose, onAdd, currentYear }) => {
  const [name, setName] = useState('');
  const [year, setYear] = useState<Year>(currentYear);
  const [semester, setSemester] = useState<Semester>(1);
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [lockedYears, setLockedYears] = useState<number[]>([]);

  useEffect(() => {
    if(isOpen) {
        // Load defaults from System Settings
        const settings = StorageService.getSystemSettings();
        setLockedYears(settings.lockedYears);
        setYear(settings.defaultYear);
        setSemester(settings.defaultSemester);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleYearSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
      const selected = Number(e.target.value) as Year;
      const isLocked = lockedYears.includes(selected);
      
      if (isLocked) {
          if (confirm(`שים לב: שנה ${selected} חסומה בהגדרות. האם אתה בטוח?`)) {
              setYear(selected);
          }
          // Else do nothing (keep current)
      } else {
          setYear(selected);
      }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onAdd(name, year, semester, selectedColor);
      setName('');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl animate-fade-in-up">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-xl font-bold text-gray-800">הוסף קורס חדש</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">שם הקורס</label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="לדוגמה: משפט חוקתי"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-shadow text-right"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
                 שנה
                 {lockedYears.includes(year) && <Lock size={12} className="text-orange-500" />}
              </label>
              <select 
                value={year}
                onChange={handleYearSelect}
                className={`w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-white text-right`}
              >
                <option value={1}>שנה 1</option>
                <option value={2}>שנה 2</option>
                <option value={3}>שנה 3</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">סמסטר</label>
              <select 
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value) as Semester)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none bg-white text-right"
              >
                <option value={1}>סמסטר 1</option>
                <option value={2}>סמסטר 2</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">צבע</label>
            <div className="flex flex-wrap gap-3">
              {COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-8 h-8 rounded-full ${color} transition-transform ${selectedColor === color ? 'ring-2 ring-offset-2 ring-gray-800 scale-110' : 'hover:scale-110'}`}
                />
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="w-full bg-primary text-white py-3 rounded-xl font-semibold shadow-lg hover:bg-indigo-700 transition-colors mt-2"
          >
            צור קורס
          </button>
        </form>
      </div>
    </div>
  );
};

export default AddCourseModal;