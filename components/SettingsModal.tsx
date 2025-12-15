import React, { useState, useEffect } from 'react';
import { X, Moon, Sun, Monitor, Save } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTheme: 'light' | 'dark';
  onThemeChange: (theme: 'light' | 'dark') => void;
  defaultPackageName: string;
  onSavePackageName: (name: string) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentTheme,
  onThemeChange,
  defaultPackageName,
  onSavePackageName
}) => {
  const [pkgName, setPkgName] = useState(defaultPackageName);

  // Sync internal state when prop changes
  useEffect(() => {
    setPkgName(defaultPackageName);
  }, [defaultPackageName]);

  const handleSave = () => {
    onSavePackageName(pkgName);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="w-[500px] bg-white dark:bg-[#2b2d30] rounded-lg shadow-2xl border border-gray-200 dark:border-[#393b40] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#393b40] bg-gray-50 dark:bg-[#1e1f22]">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-[#dfe1e5]">Settings</h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-[#8c8c8c] dark:hover:text-[#dfe1e5]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          
          {/* Appearance Section */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 dark:text-[#8c8c8c] uppercase mb-3 tracking-wider">Appearance</h3>
            <div className="flex gap-3">
              <button
                onClick={() => onThemeChange('light')}
                className={`flex-1 flex flex-col items-center justify-center p-3 rounded border transition-all ${
                  currentTheme === 'light' 
                    ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-[#3574f0]/20 dark:border-[#3574f0] dark:text-[#3574f0]' 
                    : 'bg-white border-gray-200 dark:bg-[#1e1f22] dark:border-[#393b40] text-gray-600 dark:text-[#8c8c8c] hover:bg-gray-50 dark:hover:bg-[#2b2d30]'
                }`}
              >
                <Sun className="w-6 h-6 mb-2" />
                <span className="text-xs font-medium">Light</span>
              </button>
              
              <button
                onClick={() => onThemeChange('dark')}
                className={`flex-1 flex flex-col items-center justify-center p-3 rounded border transition-all ${
                  currentTheme === 'dark' 
                    ? 'bg-blue-50 border-blue-500 text-blue-700 dark:bg-[#3574f0]/20 dark:border-[#3574f0] dark:text-white' 
                    : 'bg-white border-gray-200 dark:bg-[#1e1f22] dark:border-[#393b40] text-gray-600 dark:text-[#8c8c8c] hover:bg-gray-50 dark:hover:bg-[#2b2d30]'
                }`}
              >
                <Moon className="w-6 h-6 mb-2" />
                <span className="text-xs font-medium">Dark</span>
              </button>
            </div>
          </div>

          {/* Preferences Section */}
          <div>
            <h3 className="text-xs font-bold text-gray-500 dark:text-[#8c8c8c] uppercase mb-3 tracking-wider">Editor Preferences</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-[#dfe1e5] mb-1">
                  Default Package Name
                </label>
                <input 
                  type="text" 
                  value={pkgName}
                  onChange={(e) => setPkgName(e.target.value)}
                  placeholder="com.example.myapp"
                  className="w-full bg-white dark:bg-[#1e1f22] border border-gray-300 dark:border-[#393b40] rounded px-3 py-2 text-sm text-gray-900 dark:text-[#dfe1e5] focus:ring-1 focus:ring-[#3574f0] focus:border-[#3574f0] outline-none font-mono"
                />
                <p className="text-[10px] text-gray-500 dark:text-[#8c8c8c] mt-1">
                  This package name will be pre-filled when creating a new project.
                </p>
              </div>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-[#393b40] bg-gray-50 dark:bg-[#1e1f22] flex justify-end gap-2">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-gray-700 dark:text-[#dfe1e5] hover:bg-gray-200 dark:hover:bg-[#393b40] rounded transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 text-xs font-medium text-white bg-[#3574f0] hover:bg-[#3065d0] rounded flex items-center gap-2 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            Apply & Save
          </button>
        </div>
      </div>
    </div>
  );
};