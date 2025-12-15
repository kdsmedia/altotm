import React, { useState, useEffect, useRef } from 'react';
import { 
  FilePlus, FolderOpen, Save, Download, Settings, LogOut, 
  Undo, Redo, Search, CheckSquare, Play, RefreshCcw, 
  Terminal, Smartphone, Hammer, Bug
} from 'lucide-react';

interface MenuBarProps {
  onNewProject: () => void;
  onImportFile: () => void;
  onExportZip: () => void;
  onOpenSettings: () => void;
  onRunApp: () => void;
  onBuildProject: () => void; // Used for "Rebuild"
  onLint: () => void;
  onFind: () => void;
  onToggleTerminal: () => void;
  // New Handlers
  onUndo: () => void;
  onRedo: () => void;
  onReformat: () => void;
  onMakeProject: () => void;
  onCleanProject: () => void;
  onDebugApp: () => void;
  onDeviceManager: () => void;
  onAbout: () => void;
  orientation?: 'horizontal' | 'vertical';
}

export const MenuBar: React.FC<MenuBarProps> = ({
  onNewProject,
  onImportFile,
  onExportZip,
  onOpenSettings,
  onRunApp,
  onBuildProject,
  onLint,
  onFind,
  onToggleTerminal,
  onUndo,
  onRedo,
  onReformat,
  onMakeProject,
  onCleanProject,
  onDebugApp,
  onDeviceManager,
  onAbout,
  orientation = 'horizontal'
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setActiveMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Using Emojis to simulate 3D Icons as requested
  const menus = [
    {
      label: 'File',
      items: [
        { label: 'New Project...', icon: <span className="text-lg">✨</span>, action: onNewProject, shortcut: 'Ctrl+N' },
        { label: 'Open File...', icon: <span className="text-lg">📂</span>, action: onImportFile, shortcut: 'Ctrl+O' },
        { type: 'separator' },
        { label: 'Settings...', icon: <span className="text-lg">⚙️</span>, action: onOpenSettings, shortcut: 'Ctrl+Alt+S' },
        { label: 'Export to Zip', icon: <span className="text-lg">📦</span>, action: onExportZip },
        { type: 'separator' },
        { label: 'Close Project', icon: <span className="text-lg">🚪</span>, action: onNewProject },
      ]
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', icon: <span className="text-lg">↩️</span>, action: onUndo, shortcut: 'Ctrl+Z' },
        { label: 'Redo', icon: <span className="text-lg">↪️</span>, action: onRedo, shortcut: 'Ctrl+Shift+Z' },
        { type: 'separator' },
        { label: 'Find in Files', icon: <span className="text-lg">🔍</span>, action: onFind, shortcut: 'Ctrl+Shift+F' },
      ]
    },
    {
      label: 'View',
      items: [
        { label: 'Tool Windows', icon: <span className="text-lg">🪟</span>, action: () => {} },
        { label: 'Appearance', icon: <span className="text-lg">🎨</span>, action: onOpenSettings },
      ]
    },
    {
      label: 'Code',
      items: [
        { label: 'Inspect Code...', icon: <span className="text-lg">🧐</span>, action: onLint },
        { label: 'Reformat Code', icon: <span className="text-lg">📝</span>, action: onReformat, shortcut: 'Ctrl+Alt+L' },
      ]
    },
    {
      label: 'Build',
      items: [
        { label: 'Make Project', icon: <span className="text-lg">🔨</span>, action: onMakeProject, shortcut: 'Ctrl+F9' },
        { label: 'Rebuild Project', icon: <span className="text-lg">🏗️</span>, action: onBuildProject },
        { label: 'Clean Project', icon: <span className="text-lg">🧹</span>, action: onCleanProject },
      ]
    },
    {
      label: 'Run',
      items: [
        { label: "Run 'app'", icon: <span className="text-lg">▶️</span>, action: onRunApp, shortcut: 'Shift+F10' },
        { label: "Debug 'app'", icon: <span className="text-lg">🐞</span>, action: onDebugApp, shortcut: 'Shift+F9' },
      ]
    },
    {
      label: 'Tools',
      items: [
        { label: 'Cloud Terminal', icon: <span className="text-lg">☁️</span>, action: onToggleTerminal },
        { label: 'Device Manager', icon: <span className="text-lg">📱</span>, action: onDeviceManager },
      ]
    },
    {
      label: 'Help',
      items: [
        { label: 'About ALTO™', icon: <span className="text-lg">ℹ️</span>, action: onAbout },
      ]
    }
  ];

  const handleMenuClick = (menuLabel: string) => {
    setActiveMenu(activeMenu === menuLabel ? null : menuLabel);
  };

  const handleItemClick = (action: () => void) => {
    action();
    setActiveMenu(null);
  };

  return (
    <div className={`flex ${orientation === 'vertical' ? 'flex-col items-stretch w-full' : 'items-center h-full'}`} ref={menuRef}>
      {menus.map((menu) => (
        <div key={menu.label} className={`relative ${orientation === 'vertical' ? 'w-full' : 'h-full'}`}>
          <button
            className={`
                text-[11px] font-medium transition-colors 
                ${orientation === 'vertical' 
                    ? 'w-full text-left px-4 py-3 border-b border-gray-100 dark:border-[#393b40]' 
                    : 'px-3 h-full'}
                ${activeMenu === menu.label 
                    ? 'bg-[#3574f0] text-white' 
                    : 'text-gray-700 dark:text-[#dfe1e5] hover:bg-gray-200 dark:hover:bg-[#393b40]'}
            `}
            onClick={() => handleMenuClick(menu.label)}
            onMouseEnter={() => {
                if (orientation === 'horizontal' && activeMenu) setActiveMenu(menu.label);
            }}
          >
            {menu.label}
          </button>

          {activeMenu === menu.label && (
            <div className={`
                bg-white dark:bg-[#2b2d30] border border-gray-200 dark:border-[#393b40] shadow-xl z-[60]
                ${orientation === 'vertical' 
                    ? 'relative w-full border-t-0 border-x-0 rounded-none' 
                    : 'absolute top-full left-0 min-w-[220px] py-1 rounded-b-md'}
            `}>
              {menu.items.map((item, idx) => {
                if ('type' in item && item.type === 'separator') {
                   return <div key={idx} className="h-[1px] bg-gray-200 dark:bg-[#393b40] my-1" />;
                }
                const menuItem = item as { label: string; icon?: React.ReactNode; action: () => void; shortcut?: string };
                return (
                  <button
                    key={idx}
                    onClick={() => handleItemClick(menuItem.action)}
                    className="w-full text-left px-4 py-2 text-xs text-gray-700 dark:text-[#dfe1e5] hover:bg-[#3574f0] hover:text-white flex items-center gap-3 group"
                  >
                    <span className="w-6 flex items-center justify-center group-hover:scale-110 transition-transform">
                        {menuItem.icon}
                    </span>
                    <span className="flex-1 font-medium">{menuItem.label}</span>
                    {menuItem.shortcut && (
                        <span className="text-[10px] text-gray-400 group-hover:text-blue-100 ml-4 opacity-70">{menuItem.shortcut}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};