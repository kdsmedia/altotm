import React, { useState, useEffect, useRef } from 'react';
import { Search, FileCode, X, ArrowRight } from 'lucide-react';
import { ProjectFiles } from '../types';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  files: ProjectFiles | null;
  onSelectFile: (path: string) => void;
}

interface SearchResult {
  path: string;
  line: number;
  content: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({ isOpen, onClose, files, onSelectFile }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
        setQuery('');
        setResults([]);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query || !files) {
      setResults([]);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const newResults: SearchResult[] = [];

    Object.entries(files).forEach(([path, content]) => {
      const fileContent = content as string;
      const lines = fileContent.split('\n');
      lines.forEach((line, index) => {
        if (line.toLowerCase().includes(lowerQuery)) {
          // Limit line length for display
          const truncatedLine = line.trim().length > 60 
            ? line.trim().substring(0, 60) + '...' 
            : line.trim();
            
          newResults.push({
            path,
            line: index + 1,
            content: truncatedLine
          });
        }
      });
    });

    setResults(newResults.slice(0, 50)); // Limit to 50 results
  }, [query, files]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-20 bg-black/20 backdrop-blur-[1px]" onClick={onClose}>
      <div 
        className="w-[600px] bg-white dark:bg-[#2b2d30] rounded-lg shadow-2xl border border-gray-200 dark:border-[#393b40] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 p-3 border-b border-gray-200 dark:border-[#393b40]">
          <Search className="w-5 h-5 text-gray-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Find in files..."
            className="flex-1 bg-transparent border-none outline-none text-sm text-gray-800 dark:text-[#dfe1e5] placeholder-gray-400"
          />
          <div className="flex gap-2">
             <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono text-gray-500 bg-gray-100 dark:bg-[#393b40] rounded border border-gray-200 dark:border-gray-600">Esc</kbd>
          </div>
        </div>

        <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
          {results.length === 0 && query && (
             <div className="p-8 text-center text-xs text-gray-500">No results found</div>
          )}
          
          {results.map((res, idx) => (
            <div 
              key={`${res.path}-${res.line}-${idx}`}
              onClick={() => {
                onSelectFile(res.path);
                onClose();
              }}
              className="group flex flex-col px-4 py-2 hover:bg-[#3574f0] hover:text-white dark:hover:bg-[#214283] cursor-pointer border-b border-gray-100 dark:border-[#323232] last:border-0"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-[#dfe1e5] group-hover:text-white">
                <FileCode className="w-3 h-3 opacity-70" />
                <span>{res.path}</span>
                <span className="opacity-50 font-normal ml-auto text-[10px]">{res.line}</span>
              </div>
              <div className="text-[11px] font-mono text-gray-500 dark:text-[#8c8c8c] group-hover:text-blue-100 pl-5 mt-0.5 truncate">
                {res.content}
              </div>
            </div>
          ))}
        </div>
        
        <div className="bg-gray-50 dark:bg-[#1e1f22] px-3 py-1.5 text-[10px] text-gray-400 flex justify-between">
           <span>{results.length} matches</span>
        </div>
      </div>
    </div>
  );
};