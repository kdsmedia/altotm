import React, { useState, useRef, useEffect } from 'react';
import { X, AlertTriangle, CheckCircle2, CheckSquare, Terminal, Send, Trash2 } from 'lucide-react';
import { AnalysisProblem } from '../services/analysis';
import { TerminalLog } from '../services/firebase';

export type BottomTab = 'todo' | 'problems' | 'terminal' | null;

interface BottomPanelProps {
  activeTab: BottomTab;
  onClose: () => void;
  problems: AnalysisProblem[];
  onFileClick: (path: string) => void;
  // Firebase Realtime Terminal Props
  terminalLogs: TerminalLog[];
  onSendCommand: (cmd: string) => void;
  onClearTerminal: () => void;
}

export const BottomPanel: React.FC<BottomPanelProps> = ({ 
  activeTab, 
  onClose, 
  problems, 
  onFileClick,
  terminalLogs,
  onSendCommand,
  onClearTerminal
}) => {
  const [commandInput, setCommandInput] = useState('');
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeTab === 'terminal') {
        terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLogs, activeTab]);

  const handleSubmitCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (commandInput.trim()) {
        onSendCommand(commandInput);
        setCommandInput('');
    }
  };

  if (!activeTab) return null;

  const displayProblems = activeTab === 'problems' 
    ? problems.filter(p => p.severity !== 'todo') 
    : problems.filter(p => p.severity === 'todo');

  return (
    <div className="h-48 flex flex-col border-t border-gray-200 dark:border-[#393b40] bg-white dark:bg-[#1e1f22] transition-all">
      {/* Content Header */}
      <div className="flex items-center justify-between px-3 py-1 bg-gray-50 dark:bg-[#2b2d30] border-b border-gray-200 dark:border-[#393b40]">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-[#dfe1e5] uppercase tracking-wider">
          {activeTab === 'problems' && <><AlertTriangle className="w-3 h-3 text-yellow-500" /> Inspection Results</>}
          {activeTab === 'todo' && <><CheckSquare className="w-3 h-3 text-blue-500" /> TODO List</>}
          {activeTab === 'terminal' && <><Terminal className="w-3 h-3 text-green-500" /> Cloud Terminal (Firebase Realtime)</>}
        </div>
        <div className="flex gap-2">
            {activeTab === 'terminal' && (
                <button onClick={onClearTerminal} className="p-1 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded" title="Clear Terminal">
                    <Trash2 className="w-3 h-3 text-gray-500" />
                </button>
            )}
            <button onClick={onClose} className="p-1 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded">
            <X className="w-3 h-3 text-gray-500" />
            </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto custom-scrollbar font-mono text-xs p-2 bg-white dark:bg-[#1e1f22]">
        
        {/* INSPECTION / TODO PANELS */}
        {(activeTab === 'problems' || activeTab === 'todo') && (
          <div className="space-y-1">
            {displayProblems.length === 0 ? (
               <div className="text-gray-500 flex items-center gap-2 p-2 italic">
                   {activeTab === 'problems' ? 'No problems found.' : 'No TODO items found.'}
               </div>
            ) : (
                displayProblems.map(p => (
                    <div 
                        key={p.id} 
                        className="flex items-start gap-2 p-1.5 hover:bg-gray-100 dark:hover:bg-[#2b2d30] cursor-pointer rounded"
                        onClick={() => onFileClick(p.file)}
                    >
                        {p.severity === 'warning' && <AlertTriangle className="w-3.5 h-3.5 text-yellow-600 dark:text-yellow-500 shrink-0 mt-0.5" />}
                        {p.severity === 'error' && <AlertTriangle className="w-3.5 h-3.5 text-red-600 dark:text-red-500 shrink-0 mt-0.5" />}
                        {p.severity === 'todo' && <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />}
                        
                        <div>
                            <span className="text-gray-800 dark:text-[#dfe1e5]">{p.message}</span>
                            <div className="text-gray-500 dark:text-gray-400 mt-0.5 underline decoration-gray-400/30">
                                {p.file}:{p.line}
                            </div>
                        </div>
                    </div>
                ))
            )}
          </div>
        )}

        {/* TERMINAL PANEL */}
        {activeTab === 'terminal' && (
            <div className="flex flex-col h-full">
                <div className="flex-1 space-y-1 pb-2">
                    <div className="text-gray-400 italic mb-2">Connected to Firebase Realtime Database...</div>
                    {terminalLogs.map((log) => (
                        <div key={log.id} className="break-all">
                            <span className="text-blue-500 opacity-70">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
                            {log.type === 'command' && <span className="text-green-600 dark:text-green-400 font-bold mx-2">$ {log.content}</span>}
                            {log.type === 'output' && <span className="text-gray-600 dark:text-gray-300 mx-2">{log.content}</span>}
                            {log.type === 'info' && <span className="text-yellow-600 mx-2">{log.content}</span>}
                        </div>
                    ))}
                    <div ref={terminalEndRef} />
                </div>
                <form onSubmit={handleSubmitCommand} className="flex items-center gap-2 mt-2 border-t border-gray-100 dark:border-[#323232] pt-2">
                    <span className="text-green-500 font-bold">$</span>
                    <input 
                        type="text" 
                        value={commandInput}
                        onChange={(e) => setCommandInput(e.target.value)}
                        className="flex-1 bg-transparent outline-none text-gray-800 dark:text-[#dfe1e5]"
                        placeholder="Enter command (synced to cloud)..."
                        autoFocus
                    />
                </form>
            </div>
        )}

      </div>
    </div>
  );
};