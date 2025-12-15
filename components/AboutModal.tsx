import React from 'react';
import { X, Zap, Heart, Github } from 'lucide-react';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="w-[400px] bg-white dark:bg-[#2b2d30] rounded-xl shadow-2xl border border-gray-200 dark:border-[#393b40] overflow-hidden transform transition-all scale-100" onClick={e => e.stopPropagation()}>
        
        {/* Header Graphic */}
        <div className="h-32 bg-gradient-to-br from-[#3574f0] to-[#214283] flex items-center justify-center relative">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="w-16 h-16 bg-white rounded-2xl shadow-lg flex items-center justify-center transform rotate-12">
            <Zap className="w-10 h-10 text-[#3574f0]" fill="currentColor" />
          </div>
          <button onClick={onClose} className="absolute top-2 right-2 p-1 bg-black/20 hover:bg-black/40 rounded-full text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-center">
          <h2 className="text-xl font-bold text-gray-800 dark:text-white mb-1">ALTO™</h2>
          <p className="text-xs text-[#3574f0] font-mono mb-4">v1.0.0 (Beta)</p>
          
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
            Instant Android Studio project generator powered by Google Gemini. 
            Build full MVVM architectures, layouts, and logic in seconds.
          </p>

          <div className="flex justify-center gap-3 mb-6">
             <div className="px-3 py-1 bg-gray-100 dark:bg-[#1e1f22] rounded text-xs font-mono text-gray-500">React</div>
             <div className="px-3 py-1 bg-gray-100 dark:bg-[#1e1f22] rounded text-xs font-mono text-gray-500">Tailwind</div>
             <div className="px-3 py-1 bg-gray-100 dark:bg-[#1e1f22] rounded text-xs font-mono text-gray-500">Gemini</div>
             <div className="px-3 py-1 bg-gray-100 dark:bg-[#1e1f22] rounded text-xs font-mono text-gray-500">Firebase</div>
          </div>

          <div className="border-t border-gray-200 dark:border-[#393b40] pt-4 flex flex-col items-center gap-2">
            <p className="text-xs text-gray-400 flex items-center gap-1">
              Made with <Heart className="w-3 h-3 text-red-500 fill-current" /> by Developer
            </p>
            <a href="#" className="text-xs text-[#3574f0] hover:underline flex items-center gap-1">
                <Github className="w-3 h-3" /> View Source
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};