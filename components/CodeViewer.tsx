import React, { useState, useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { Save, Trash2, Edit2, X, Check, FileCode, Copy, Eye, Download, WrapText, Code as CodeIcon } from 'lucide-react';
import { FileIcon } from './FileIcon';
import FileSaver from 'file-saver';
import { XmlPreview } from './XmlPreview';

// Declare Prism global to avoid TS errors since we load it from CDN
declare const Prism: any;

export interface CodeViewerHandle {
  undo: () => void;
  redo: () => void;
}

interface CodeViewerProps {
  filename: string | null;
  content: string | null;
  onUpdateContent: (path: string, newContent: string) => void;
  onRename: (oldPath: string, newPath: string) => void;
  onDelete: (path: string) => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const CodeViewer = forwardRef<CodeViewerHandle, CodeViewerProps>(({ 
  filename, 
  content, 
  onUpdateContent,
  onRename,
  onDelete,
  onShowToast
}, ref) => {
  const [editedContent, setEditedContent] = useState<string>('');
  const [isRenaming, setIsRenaming] = useState(false);
  const [tempFilename, setTempFilename] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [wrapLines, setWrapLines] = useState(false);
  const [viewMode, setViewMode] = useState<'code' | 'design'>('code');

  // History Management
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const isUndoRedoAction = useRef(false);

  const codeRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (content !== null) {
        setEditedContent(content);
        // Reset history when file changes
        setHistory([content]);
        setHistoryIndex(0);
    }
    if (filename !== null) setTempFilename(filename);
    setIsRenaming(false);
    setIsEditing(false);
    setViewMode('code'); 
  }, [filename, content]);

  // Expose Undo/Redo to Parent
  useImperativeHandle(ref, () => ({
    undo: () => {
        if (historyIndex > 0) {
            const prevContent = history[historyIndex - 1];
            isUndoRedoAction.current = true;
            setHistoryIndex(historyIndex - 1);
            setEditedContent(prevContent);
            onUpdateContent(filename!, prevContent);
            onShowToast("Undo", "info");
        }
    },
    redo: () => {
        if (historyIndex < history.length - 1) {
            const nextContent = history[historyIndex + 1];
            isUndoRedoAction.current = true;
            setHistoryIndex(historyIndex + 1);
            setEditedContent(nextContent);
            onUpdateContent(filename!, nextContent);
            onShowToast("Redo", "info");
        }
    }
  }));

  // Apply Prism Highlighting
  useEffect(() => {
    if (!isEditing && viewMode === 'code' && codeRef.current && filename) {
      if (typeof Prism !== 'undefined') {
        Prism.highlightElement(codeRef.current);
      }
    }
  }, [editedContent, isEditing, filename, viewMode]);

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setEditedContent(newText);
    
    // Add to History (Debounce logic could be added here for efficiency, but per-char is fine for small files)
    if (!isUndoRedoAction.current) {
        const newHistory = history.slice(0, historyIndex + 1);
        newHistory.push(newText);
        // Limit history size
        if (newHistory.length > 50) newHistory.shift();
        
        setHistory(newHistory);
        setHistoryIndex(newHistory.length - 1);
    }
    isUndoRedoAction.current = false;
  };

  const saveContent = () => {
    if (filename && editedContent !== content) {
      onUpdateContent(filename, editedContent);
    }
    // Don't close editing mode automatically, feels more like an IDE
  };

  const saveRename = () => {
    if (filename && tempFilename && tempFilename !== filename) {
      onRename(filename, tempFilename);
      onShowToast(`Renamed to ${tempFilename}`, 'success');
    }
    setIsRenaming(false);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(editedContent);
    onShowToast('Copied to clipboard', 'info');
  };

  const handleDownloadFile = () => {
    if (!filename) return;
    const blob = new Blob([editedContent], { type: "text/plain;charset=utf-8" });
    const simpleName = filename.split('/').pop() || "file";
    const saveAs = (FileSaver as any).saveAs || FileSaver;
    saveAs(blob, simpleName);
    onShowToast(`Downloaded ${simpleName}`, 'success');
  };

  const getLanguageClass = (fname: string) => {
    if (fname.endsWith('.kt')) return 'language-kotlin';
    if (fname.endsWith('.xml')) return 'language-markup';
    if (fname.endsWith('.gradle.kts') || fname.endsWith('.gradle')) return 'language-gradle';
    if (fname.endsWith('.json')) return 'language-json';
    if (fname.endsWith('.java')) return 'language-java';
    return 'language-none';
  };

  if (!filename || content === null) return null;

  const pathParts = filename.split('/');
  const simpleName = pathParts.pop();
  const isXml = filename.endsWith('.xml');

  return (
    <div className="flex flex-col h-full bg-white dark:bg-[#2b2d30] transition-colors duration-300 min-w-0">
      
      {/* Editor Tab Header */}
      <div className="flex items-center bg-gray-100 dark:bg-[#1e1f22] border-b border-gray-200 dark:border-[#393b40] pr-2 shrink-0 overflow-x-auto no-scrollbar">
        
        {/* Active Tab */}
        <div className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-[#2b2d30] border-t-2 border-t-blue-500 border-r border-r-gray-200 dark:border-r-[#393b40] min-w-[150px] max-w-[250px] shrink-0">
           <FileIcon filename={simpleName || ''} className="w-4 h-4 shrink-0" />
           {isRenaming ? (
               <input
                type="text"
                value={tempFilename}
                onChange={(e) => setTempFilename(e.target.value)}
                className="bg-gray-100 dark:bg-[#1e1f22] border-none text-xs text-gray-900 dark:text-[#dfe1e5] p-0.5 w-full focus:ring-1 focus:ring-blue-500 outline-none"
                autoFocus
                onBlur={saveRename}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveRename();
                }}
              />
           ) : (
               <span 
                className="text-xs text-gray-700 dark:text-[#dfe1e5] truncate cursor-text flex-1"
                onDoubleClick={() => setIsRenaming(true)}
                title="Double click to rename"
               >
                 {simpleName}
               </span>
           )}
           <button 
             onClick={(e) => { e.stopPropagation(); onDelete(filename); }} 
             className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded text-gray-500"
           >
             <X className="w-3 h-3" />
           </button>
        </div>

        {/* View Mode Toggle for XML */}
        {isXml && (
            <div className="flex bg-gray-200 dark:bg-[#1e1f22] rounded-lg p-0.5 mx-3 border border-gray-300 dark:border-[#393b40] shrink-0">
                <button 
                    onClick={() => setViewMode('code')}
                    className={`flex items-center gap-1.5 px-3 py-1 text-[10px] font-medium rounded-md transition-all ${viewMode === 'code' ? 'bg-white dark:bg-[#2b2d30] shadow text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-[#dfe1e5]'}`}
                >
                    <CodeIcon className="w-3 h-3" /> Code
                </button>
                <button 
                    onClick={() => setViewMode('design')}
                    className={`flex items-center gap-1.5 px-3 py-1 text-[10px] font-medium rounded-md transition-all ${viewMode === 'design' ? 'bg-white dark:bg-[#2b2d30] shadow text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-[#dfe1e5]'}`}
                >
                    <Eye className="w-3 h-3" /> Preview
                </button>
            </div>
        )}

        {/* Breadcrumbs */}
        <div className="px-2 text-[10px] text-gray-400 dark:text-[#8c8c8c] flex-1 truncate font-mono hidden md:block border-l border-gray-200 dark:border-[#393b40] pl-3 ml-2 h-4 leading-4">
            {filename}
        </div>

        {/* Editor Actions */}
        <div className="flex items-center gap-1 ml-auto pl-2">
             <button onClick={() => setWrapLines(!wrapLines)} className={`p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#4e5157] ${wrapLines ? 'text-blue-500' : 'text-gray-500 dark:text-[#8c8c8c]'}`} title="Toggle Word Wrap">
                 <WrapText className="w-3.5 h-3.5" />
             </button>
             <button onClick={handleDownloadFile} className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#4e5157] text-gray-500 dark:text-[#8c8c8c]" title="Download File">
                 <Download className="w-3.5 h-3.5" />
             </button>
             <button onClick={handleCopy} className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#4e5157] text-gray-500 dark:text-[#8c8c8c]" title="Copy Content">
                 <Copy className="w-3.5 h-3.5" />
             </button>
        </div>
      </div>

      {/* Editor Content */}
      <div className="flex-1 relative flex overflow-hidden">
        {viewMode === 'design' && isXml ? (
             <XmlPreview xmlContent={editedContent} />
        ) : (
            <>
                {/* Line Numbers */}
                <div className="w-8 md:w-10 bg-gray-50 dark:bg-[#2b2d30] border-r border-gray-200 dark:border-[#393b40] flex flex-col items-end pt-4 pb-4 pr-1 md:pr-2 select-none overflow-hidden shrink-0">
                     {Array.from({ length: Math.min(editedContent.split('\n').length, 1000) }).map((_, i) => (
                        <div key={i} className="text-[10px] md:text-[12px] font-mono text-gray-400 dark:text-[#606366] leading-[1.5]">
                            {i + 1}
                        </div>
                     ))}
                </div>

                {/* Code Area */}
                <div className="flex-1 relative h-full overflow-auto custom-scrollbar bg-white dark:bg-[#2b2d30]">
                    {isEditing ? (
                        <textarea
                          value={editedContent}
                          onChange={handleContentChange}
                          onBlur={saveContent}
                          autoFocus
                          spellCheck={false}
                          className={`w-full h-full bg-white dark:bg-[#2b2d30] text-gray-800 dark:text-[#a9b7c6] font-mono text-[12px] p-4 resize-none outline-none leading-[1.5] ${wrapLines ? 'whitespace-pre-wrap' : 'whitespace-pre'}`}
                        />
                    ) : (
                        <pre 
                          onClick={() => setIsEditing(true)}
                          className={`m-0 p-4 min-h-full text-[12px] font-mono leading-[1.5] cursor-text ${wrapLines ? 'whitespace-pre-wrap' : 'whitespace-pre'} ${getLanguageClass(filename)}`}
                        >
                            <code ref={codeRef} className={`bg-transparent p-0 border-none shadow-none ${getLanguageClass(filename)}`}>
                                {editedContent}
                            </code>
                        </pre>
                    )}
                </div>
                
                {/* Status Overlay */}
                <div className="absolute top-2 right-4 flex gap-2 pointer-events-none">
                    <span className="text-[10px] text-gray-400 dark:text-[#606366] bg-gray-100 dark:bg-[#1e1f22] px-2 py-1 rounded opacity-70 border border-gray-200 dark:border-[#393b40]">
                        {isEditing ? 'Editing...' : 'Read-only'}
                    </span>
                </div>
            </>
        )}
      </div>
    </div>
  );
});

CodeViewer.displayName = 'CodeViewer';
