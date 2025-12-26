import React, { useState, useEffect, useRef } from 'react';
import { X, Lock, ArrowLeft } from 'lucide-react';
import { StorageService } from '../services/storageService';

interface PinModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

const PinModal: React.FC<PinModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (StorageService.checkPin(pin)) {
      onSuccess();
      onClose();
    } else {
      setError(true);
      setPin('');
      inputRef.current?.focus();
    }
  };

  const handleForgotPassword = () => {
      const subject = encodeURIComponent("שחזור קוד PIN QuickLearn");
      const body = encodeURIComponent("שלום,\n\nשכחתי את קוד ה-PIN שלי ל-QuickLearn. תוכלו לעזור לי?");
      window.location.href = `mailto:jeremy.garcini@gmail.com?subject=${subject}&body=${body}`;
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl w-full max-w-sm shadow-2xl animate-fade-in-up overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            <Lock size={18} className="text-primary"/>
            אבטחה
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          <p className="text-sm text-gray-600 mb-4 text-center">
            פעולה זו דורשת קוד PIN מנהל.
          </p>

          <div className="relative mb-4">
            <input 
              ref={inputRef}
              type="password" 
              inputMode="numeric"
              maxLength={4}
              value={pin}
              onChange={(e) => { setPin(e.target.value); setError(false); }}
              placeholder="קוד PIN"
              className={`w-full text-center text-2xl tracking-[0.5em] font-bold px-4 py-3 border rounded-xl focus:ring-2 outline-none transition-all
                ${error 
                    ? 'border-red-300 focus:border-red-500 focus:ring-red-200 bg-red-50 text-red-600 placeholder-red-300' 
                    : 'border-gray-300 focus:border-primary focus:ring-primary/20 bg-white text-gray-800'
                }
              `}
              dir="ltr"
            />
          </div>

          {error && (
              <p className="text-xs text-red-500 text-center font-bold mb-4 animate-pulse">
                  קוד שגוי. נסה שוב.
              </p>
          )}

          <button 
            type="submit" 
            className="w-full bg-primary text-white py-3 rounded-xl font-bold hover:bg-indigo-700 shadow-md transition-all flex items-center justify-center gap-2"
          >
            אישור <ArrowLeft size={18} />
          </button>

          <div className="mt-4 text-center">
              <button 
                type="button"
                onClick={handleForgotPassword}
                className="text-xs text-gray-400 hover:text-primary underline"
              >
                  שכחתי קוד?
              </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PinModal;