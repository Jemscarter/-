export type Year = 1 | 2 | 3;
export type Semester = 1 | 2;

export interface Course {
  id: string;
  name: string;
  year: Year;
  semester: Semester;
  color: string;
  isHidden?: boolean;
  createdAt: number;
}

export interface Document {
  id: string;
  courseId: string;
  title: string;
  content: string; // URL for cloud, Base64/Text for local
  type: 'text' | 'file' | 'link' | 'video' | 'code_project' | 'code_snippet';
  language?: 'javascript' | 'python' | 'csharp' | 'html' | 'css';
  fileName?: string;
  createdAt: number;
}

export interface UserPreferences {
  email?: string;
}

export interface SystemSettings {
  lockedYears: Year[];
  defaultYear: Year;
  defaultSemester: Semester;
}

export interface CloudConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

declare global {
  interface Window {
    mammoth: any;
    pyodide: any;
    loadPyodide: any;
    JSZip: any;
    pdfjsLib: any;
    $: any;
    jQuery: any;
  }
}