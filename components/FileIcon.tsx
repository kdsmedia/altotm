import React from 'react';
import { FileCode, FileJson, FileType, FileCog, File } from 'lucide-react';

interface FileIconProps {
  filename: string;
  className?: string;
}

export const FileIcon: React.FC<FileIconProps> = ({ filename, className = "w-4 h-4" }) => {
  if (filename.endsWith('.kt')) return <FileCode className={`${className} text-orange-500 dark:text-orange-400`} />;
  if (filename.endsWith('.xml')) return <FileCode className={`${className} text-blue-500 dark:text-blue-400`} />;
  if (filename.endsWith('.gradle.kts') || filename.endsWith('.gradle')) return <FileCog className={`${className} text-green-600 dark:text-green-400`} />;
  if (filename.endsWith('.properties')) return <FileCog className={`${className} text-yellow-500 dark:text-yellow-400`} />;
  if (filename.endsWith('.json')) return <FileJson className={`${className} text-yellow-500 dark:text-yellow-300`} />;
  
  return <File className={`${className} text-slate-500 dark:text-slate-400`} />;
};