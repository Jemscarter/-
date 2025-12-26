import React from 'react';
import { Course } from '../types';
import { BookOpen, Trash2, Eye, EyeOff, ChevronLeft } from 'lucide-react';

interface CourseCardProps {
  course: Course;
  onClick: () => void;
  onDelete: (e: React.MouseEvent) => void;
  onToggleHide: (e: React.MouseEvent) => void;
  docCount: number;
}

const CourseCard: React.FC<CourseCardProps> = ({ course, onClick, onDelete, onToggleHide, docCount }) => {
  return (
    <div 
      onClick={onClick}
      className={`
        relative group cursor-pointer 
        aspect-square rounded-2xl p-6 
        bg-white shadow-md hover:shadow-xl 
        transform transition-all duration-300 hover:-translate-y-1
        border border-gray-100 flex flex-col justify-between overflow-hidden
        ${course.isHidden ? 'opacity-60 grayscale bg-gray-50' : ''}
      `}
    >
      {/* Decorative colored background blob - Positioned left for RTL aesthetic */}
      {!course.isHidden && (
          <div className={`absolute top-0 left-0 w-32 h-32 rounded-br-full opacity-10 ${course.color} transition-all group-hover:scale-110`} />
      )}

      <div className="z-10 flex justify-between items-start">
        <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-600 mb-4`}>
          {course.semester}
        </span>
        
        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
                onClick={onToggleHide}
                className="p-1.5 bg-gray-100 hover:bg-gray-200 rounded-full text-gray-500"
                title={course.isHidden ? "הצג מחדש" : "הסתר"}
            >
                {course.isHidden ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button 
                onClick={onDelete}
                className="p-1.5 bg-red-50 hover:bg-red-100 rounded-full text-red-500"
                title="מחק"
            >
                <Trash2 size={16} />
            </button>
        </div>
      </div>

      <div className="z-10">
        <h3 className={`text-xl md:text-2xl font-bold leading-tight break-words line-clamp-3 ${course.isHidden ? 'text-gray-400' : 'text-gray-800'}`}>
          {course.name}
        </h3>
        {course.isHidden && <span className="text-xs text-gray-400 italic">(מוסתר)</span>}
      </div>

      <div className="z-10 flex items-center justify-between mt-auto pt-4">
        <div className="flex items-center text-gray-500 text-sm">
          <BookOpen size={16} className="ml-1.5" />
          <span>{docCount} מסמכים</span>
        </div>
        <div className={`
          w-10 h-10 rounded-full flex items-center justify-center 
          text-white shadow-lg ${course.isHidden ? 'bg-gray-400' : course.color}
          group-hover:scale-110 transition-transform
        `}>
          <ChevronLeft size={20} />
        </div>
      </div>
    </div>
  );
};

export default CourseCard;