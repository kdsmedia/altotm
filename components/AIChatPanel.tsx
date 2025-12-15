import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Loader2, Sparkles, FileCode } from 'lucide-react';
import { ChatMessage } from '../types';

interface AIChatPanelProps {
  messages: ChatMessage[];
  onSendMessage: (message: string) => void;
  isProcessing: boolean;
  onFileClick: (path: string) => void;
}

export const AIChatPanel: React.FC<AIChatPanelProps> = ({ 
  messages, 
  onSendMessage, 
  isProcessing,
  onFileClick
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim() && !isProcessing) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#1e293b] border-l border-slate-200 dark:border-slate-700/50 transition-colors duration-300">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-[#0f172a]/50 flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
        <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-200">AI Copilot</h2>
        <span className="text-[10px] bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded ml-auto border border-purple-200 dark:border-purple-500/30">
          Auto-Apply
        </span>
      </div>

      {/* Messages List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="text-center mt-10 p-4 opacity-50">
            <Bot className="w-12 h-12 mx-auto mb-3 text-slate-400 dark:text-slate-500" />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Hai! Saya asisten coding Anda.<br/>
              Minta saya untuk menambah fitur, memperbaiki bug, atau mengubah UI.
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-2">Contoh: "Tambahkan tombol Logout di MainActivity"</p>
          </div>
        )}

        {messages.map((msg) => (
          <div 
            key={msg.id} 
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div className={`flex items-start gap-2 max-w-[90%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-1 ${
                msg.role === 'user' ? 'bg-blue-600' : 'bg-purple-600'
              }`}>
                {msg.role === 'user' ? <User className="w-3 h-3 text-white" /> : <Bot className="w-3 h-3 text-white" />}
              </div>
              
              <div className={`p-3 rounded-lg text-sm shadow-sm ${
                msg.role === 'user' 
                  ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-900 dark:text-blue-100 border border-blue-100 dark:border-blue-600/30 rounded-tr-none' 
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-tl-none'
              }`}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                
                {/* Modified Files List */}
                {msg.modifiedFiles && msg.modifiedFiles.length > 0 && (
                  <div className="mt-3 pt-2 border-t border-slate-200 dark:border-slate-700/50">
                    <p className="text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1">
                      <FileCode className="w-3 h-3" /> Modified Files
                    </p>
                    <div className="space-y-1">
                      {msg.modifiedFiles.map(path => (
                        <button
                          key={path}
                          onClick={() => onFileClick(path)}
                          className="block w-full text-left text-xs font-mono text-purple-600 dark:text-purple-300 hover:text-purple-800 dark:hover:text-purple-200 hover:bg-purple-50 dark:hover:bg-purple-500/10 px-1.5 py-0.5 rounded truncate transition-colors"
                        >
                          • {path.split('/').pop()}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <span className="text-[10px] text-slate-400 dark:text-slate-600 mt-1 px-9">
              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        ))}

        {isProcessing && (
          <div className="flex items-start gap-2">
            <div className="w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center flex-shrink-0 mt-1">
              <Loader2 className="w-3 h-3 text-white animate-spin" />
            </div>
            <div className="bg-white dark:bg-slate-800 p-3 rounded-lg rounded-tl-none border border-slate-200 dark:border-slate-700 shadow-sm">
               <div className="flex space-x-1 items-center h-4">
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0f172a]/30">
        <form onSubmit={handleSubmit} className="relative">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isProcessing}
            placeholder="Ketik perintah perubahan kode..."
            className="w-full bg-slate-100 dark:bg-[#0f172a] border border-slate-300 dark:border-slate-700 rounded-lg pl-4 pr-10 py-2.5 text-sm focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 outline-none transition-all placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-200"
          />
          <button
            type="submit"
            disabled={!input.trim() || isProcessing}
            className="absolute right-1.5 top-1.5 p-1.5 bg-purple-600 hover:bg-purple-500 text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </form>
      </div>
    </div>
  );
};