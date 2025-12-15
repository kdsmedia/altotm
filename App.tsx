import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Folder, Download, Zap, Loader2, Code2, Smartphone, FilePlus, RefreshCcw, Sparkles, UploadCloud, X, Globe, Cpu, Link as LinkIcon, FileText, FolderPlus, Upload, Eye, CheckCircle, ArrowLeft, PanelsTopLeft, LayoutTemplate, TerminalSquare, Sun, Moon, Hammer, Play, Bug, StopCircle, Search, Menu, GitBranch, Settings, RotateCcw, MonitorSmartphone, AlertTriangle, List, Terminal, CheckSquare, Save, Database, Box } from 'lucide-react';
import { generateAndroidProject, modifyAndroidProject, generateProjectPreview } from './services/gemini';
import { downloadProjectAsZip } from './utils/zip';
import { GeneratorConfig, GenerationState, ChatMessage, AppMode, WebviewSource, DeviceProfile } from './types';
import { CodeViewer, CodeViewerHandle } from './components/CodeViewer'; // Import Handle
import { FileTree } from './components/FileTree';
import { AIChatPanel } from './components/AIChatPanel';
import { SettingsModal } from './components/SettingsModal';
import { ToastContainer, ToastMessage } from './components/Toast';
import { SearchModal } from './components/SearchModal';
import { BottomPanel, BottomTab } from './components/BottomPanel';
import { AppSimulator } from './components/AppSimulator';
import { MenuBar } from './components/MenuBar';
import { AboutModal } from './components/AboutModal'; 
import { DeviceManagerModal, DEVICES } from './components/DeviceManagerModal'; // New Import
import { analyzeProject, AnalysisProblem } from './services/analysis';
import { initFirebase, saveFileToFirebase, subscribeToFiles, sendCommandToFirebase, subscribeToTerminal, clearTerminal, TerminalLog, deleteFileFromFirebase, clearProjectFiles } from './services/firebase';
import { formatCode } from './utils/formatting'; 

const DEFAULT_CONFIG: GeneratorConfig = {
  appName: "MyAwesomeApp",
  packageName: "com.example.awesomeapp",
  description: "Aplikasi penghitung BMI sederhana dengan UI modern, input berat dan tinggi badan, serta tombol hitung. Tampilkan hasil di layar.",
  mode: 'native',
  webviewSource: 'url',
  webviewUrl: "https://www.google.com",
  useFirebase: false
};

const App: React.FC = () => {
  const [config, setConfig] = useState<GeneratorConfig>(DEFAULT_CONFIG);
  const [state, setState] = useState<GenerationState>({
    step: 'config',
    isGenerating: false,
    progress: '',
    error: null,
    files: null
  });
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  
  // Simulator State
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationXml, setSimulationXml] = useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = useState<DeviceProfile>(DEVICES[0]); // Default Pixel 6 Pro
  
  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Settings & About State
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isDeviceManagerOpen, setIsDeviceManagerOpen] = useState(false);
  const [defaultPackageName, setDefaultPackageName] = useState("com.example.awesomeapp");

  // Search State
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Bottom Panel State
  const [bottomTab, setBottomTab] = useState<BottomTab>(null);
  const [problems, setProblems] = useState<AnalysisProblem[]>([]);
  const [terminalLogs, setTerminalLogs] = useState<TerminalLog[]>([]);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectUploadRef = useRef<HTMLInputElement>(null);
  const codeViewerRef = useRef<CodeViewerHandle>(null); // Ref for Undo/Redo
  
  // Layout State
  const [isFilesOpen, setIsFilesOpen] = useState(true);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // Mobile Menu Toggle
  
  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isAiProcessing, setIsAiProcessing] = useState(false);

  // Initialize Settings from LocalStorage
  useEffect(() => {
    const savedTheme = localStorage.getItem('app_theme') as 'dark' | 'light';
    if (savedTheme) setTheme(savedTheme);

    const savedPkg = localStorage.getItem('pref_package_name');
    if (savedPkg) {
      setDefaultPackageName(savedPkg);
      if (config.packageName === DEFAULT_CONFIG.packageName) {
        setConfig(prev => ({ ...prev, packageName: savedPkg }));
      }
    }
  }, []);

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('app_theme', theme);
  }, [theme]);

  // INITIALIZE FIREBASE
  useEffect(() => {
    const startFirebase = async () => {
        await initFirebase();
        
        // Listen for Terminal Logs
        const unsubscribeTerminal = subscribeToTerminal((log) => {
            setTerminalLogs(prev => [...prev, log]);
        });

        // Listen for Files (Real-time Sync)
        const unsubscribeFiles = subscribeToFiles((remoteFiles) => {
             setState(prev => {
                 const hasFiles = Object.keys(remoteFiles).length > 0;
                 // If we find files in the cloud, automatically switch to 'complete' view to show them
                 const newStep = hasFiles && prev.step === 'config' ? 'complete' : prev.step;
                 
                 return {
                     ...prev,
                     step: newStep,
                     files: remoteFiles
                 };
             });
        });
        
        return () => {
            unsubscribeTerminal();
            unsubscribeFiles();
        };
    };
    
    startFirebase();
  }, []);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Find: Ctrl+Shift+F
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setIsSearchOpen(true);
      }
      // Esc to close Search
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false);
      }
      // Run App: Shift+F10
      if (e.shiftKey && e.key === 'F10') {
          e.preventDefault();
          handleRunApp();
      }
      // Reformat: Ctrl+Alt+L
      if ((e.ctrlKey || e.metaKey) && e.altKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        handleReformatCode();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSearchOpen, state.files, selectedFile]);

  // Run Analysis when files change
  useEffect(() => {
    if (state.files) {
      const detectedProblems = analyzeProject(state.files);
      setProblems(detectedProblems);
    }
  }, [state.files]);

  useEffect(() => {
    if (state.step === 'config') {
      setIsFilesOpen(true);
      setIsChatOpen(false);
      setBottomTab(null);
    } else if (state.step === 'complete') {
      if (window.innerWidth < 768) {
          setIsFilesOpen(false);
      }
      setIsChatOpen(true);
      const hasErrors = problems.some(p => p.severity === 'error');
      if (hasErrors) setBottomTab('problems');
    }
  }, [state.step]);

  // Toast Helpers
  const addToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleSavePackageName = (name: string) => {
    setDefaultPackageName(name);
    localStorage.setItem('pref_package_name', name);
    if (state.step === 'config') {
      setConfig(prev => ({ ...prev, packageName: name }));
    }
    addToast('Default package name saved', 'success');
  };

  const handleResetProject = () => {
    if (window.confirm("Are you sure you want to reset? This will clear the shared cloud workspace.")) {
      clearProjectFiles(); // Clear Remote
      clearTerminal();     // Clear Terminal
      setState({
        step: 'config',
        isGenerating: false,
        progress: '',
        error: null,
        files: null
      });
      setSelectedFile(null);
      setChatMessages([]);
      setConfig(prev => ({ ...DEFAULT_CONFIG, packageName: defaultPackageName }));
      addToast('Project reset', 'info');
      setIsMobileMenuOpen(false);
    }
  };

  const handleLintProject = () => {
      if (state.files) {
        const detectedProblems = analyzeProject(state.files);
        setProblems(detectedProblems);
        addToast(`Analysis complete. Found ${detectedProblems.length} items.`, 'success');
        if (detectedProblems.length > 0) setBottomTab('problems');
      }
      setIsMobileMenuOpen(false);
  };

  const handleRunApp = async () => {
      if (!state.files) {
          addToast("No project to run", "error");
          return;
      }
      
      setIsMobileMenuOpen(false);
      setBottomTab('terminal');
      addToast("Starting Build Process...", "info");

      // 1. Strict Validation Check (The "Compiler")
      const detectedProblems = analyzeProject(state.files);
      setProblems(detectedProblems);
      
      const errors = detectedProblems.filter(p => p.severity === 'error');
      
      // Simulate Build Output
      const simulateTask = (task: string, ms: number) => new Promise(resolve => {
          setTimeout(() => {
              sendCommandToFirebase(`> Task :app:${task}`);
              resolve(true);
          }, ms);
      });

      await simulateTask("preBuild", 200);
      await simulateTask("compileDebugAidl", 200);
      await simulateTask("compileDebugRenderscript", 100);
      
      // 2. Error Gate
      if (errors.length > 0) {
          setTimeout(() => {
              sendCommandToFirebase("FAILURE: Build failed with an exception.");
              errors.forEach(err => {
                  sendCommandToFirebase(`e: ${err.file}:${err.line}: ${err.message}`);
              });
              addToast("Build Failed - Fix Errors to Preview", "error");
              setBottomTab('problems');
          }, 500);
          return; // Stop. Do not open simulator.
      }

      // 3. Continue Build
      await simulateTask("generateDebugBuildConfig", 300);
      await simulateTask("generateDebugResValues", 300);
      await simulateTask("compileDebugKotlin", 600);
      await simulateTask("processDebugResources", 400);
      await simulateTask("installDebug", 200);

      sendCommandToFirebase("BUILD SUCCESSFUL");
      addToast("Build Successful - Launching Preview", "success");

      // 4. Launch Simulator (Preview)
      // Attempt to find the main activity layout or the currently open layout
      let layoutPath = null;

      // If user is currently editing an XML file, try to preview that one
      if (selectedFile && selectedFile.endsWith('.xml') && state.files[selectedFile].includes('http://schemas.android.com/apk/res/android')) {
          layoutPath = selectedFile;
      } else {
          // Fallback to activity_main
          layoutPath = Object.keys(state.files).find(p => p.endsWith('activity_main.xml'));
      }

      if (layoutPath) {
          setTimeout(() => {
              setSimulationXml(state.files![layoutPath!]);
              setIsSimulating(true);
              sendCommandToFirebase(`Starting Intent { act=android.intent.action.MAIN cat=[android.intent.category.LAUNCHER] cmp=${config.packageName}/.MainActivity }`);
          }, 800);
      } else {
          addToast("Could not find a layout XML to render.", "error");
      }
  };

  // --- REAL HANDLERS ---
  const handleDebugApp = () => {
     handleRunApp(); // Debug also triggers build
  }

  const handleReformatCode = () => {
      if (!state.files || !selectedFile) {
          addToast("Open a file to reformat", "error");
          return;
      }
      const currentContent = state.files[selectedFile];
      const formatted = formatCode(currentContent, selectedFile);
      
      if (formatted !== currentContent) {
          handleUpdateContent(selectedFile, formatted);
          addToast("Code reformatted", "success");
      } else {
          addToast("No changes needed", "info");
      }
      setIsMobileMenuOpen(false);
  };

  const handleMakeProject = () => {
      // "Make Project" just builds without running
      handleRunApp(); 
  }

  const handleCleanProject = () => {
      if (!state.files) return;
      addToast("Cleaning project...", "info");
      setBottomTab('terminal');
      sendCommandToFirebase("./gradlew clean");
      setTimeout(() => {
          sendCommandToFirebase("> Task :clean UP-TO-DATE");
          sendCommandToFirebase("BUILD SUCCESSFUL in 900ms");
          addToast("Project cleaned", "success");
      }, 1500);
      setIsMobileMenuOpen(false);
  }

  const handleDeviceManager = () => {
      setIsDeviceManagerOpen(true);
      setIsMobileMenuOpen(false);
  }

  // Real Undo/Redo via Ref
  const handleUndo = () => {
      if (codeViewerRef.current) codeViewerRef.current.undo();
      setIsMobileMenuOpen(false);
  }
  
  const handleRedo = () => {
      if (codeViewerRef.current) codeViewerRef.current.redo();
      setIsMobileMenuOpen(false);
  }

  // Handle Simulation Events
  const handleSimulatorLog = (msg: string) => {
      sendCommandToFirebase(msg);
  };

  // --- Generation Logic ---
  const handlePreview = async () => {
    if (!validateConfig()) return;
    setState(prev => ({ ...prev, isGenerating: true, progress: 'Planning project structure...', error: null, files: null }));
    setSelectedFile(null);

    try {
        const previewFiles = await generateProjectPreview(config);
        setState({
            step: 'preview',
            isGenerating: false,
            progress: 'Preview ready',
            error: null,
            files: previewFiles
        });
        const firstFile = Object.keys(previewFiles)[0];
        if (firstFile) setSelectedFile(firstFile);
        addToast('Preview generated', 'success');
    } catch (err: any) {
        setState(prev => ({ ...prev, isGenerating: false, error: err.message || "Failed to generate preview." }));
        addToast('Failed to generate preview', 'error');
    }
  };

  const handleGenerateFull = async () => {
    if (!validateConfig()) return;
    setState(prev => ({ ...prev, isGenerating: true, progress: 'Generating full source code...', error: null }));
    try {
      const files = await generateAndroidProject(config);
      setState({
        step: 'complete',
        isGenerating: false,
        progress: 'Selesai!',
        error: null,
        files
      });
      
      // Save initial generation to Firebase (This will trigger onValue and update state again, which is fine)
      Object.entries(files).forEach(([path, content]) => {
          saveFileToFirebase(path, content);
      });

      const mainActivityKey = Object.keys(files).find(k => k.endsWith('MainActivity.kt'));
      if (mainActivityKey) setSelectedFile(mainActivityKey);
      addToast('Project built successfully!', 'success');
    } catch (err: any) {
      setState(prev => ({ ...prev, isGenerating: false, error: err.message || "Gagal menghasilkan proyek." }));
      addToast('Build failed', 'error');
    }
  };

  const handleBackToConfig = () => {
      setState(prev => ({ ...prev, step: 'config', files: null, error: null }));
      setIsFilesOpen(true);
      setIsChatOpen(false);
  };

  const validateConfig = () => {
    if (!config.appName.trim()) {
        addToast('Please enter an Application Name', 'error');
        return false;
    }
    if (!config.packageName.trim()) {
        addToast('Please enter a Package Name', 'error');
        return false;
    }
    if (config.mode === 'native' && !config.description.trim()) {
        addToast('Please describe your app', 'error');
        return false;
    }
    if (config.mode === 'webview') {
        if (config.webviewSource === 'url' && !config.webviewUrl?.trim()) {
            addToast('Please enter a URL', 'error');
            return false;
        }
    }
    return true;
  };

  const handleDownload = () => {
    if (state.files) {
        downloadProjectAsZip(state.files, config.appName);
        addToast('Downloading project ZIP...', 'info');
        setIsMobileMenuOpen(false);
    }
  };

  // --- File/Mode Handlers ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const fileName = file.name;
      const nameWithoutExt = fileName.split('.').slice(0, -1).join('').replace(/[^a-zA-Z0-9]/g, '');
      const safeAppName = nameWithoutExt.charAt(0).toUpperCase() + nameWithoutExt.slice(1) || "MyConvertedApp";
      
      setConfig({
        ...config,
        appName: safeAppName,
        packageName: `com.example.${safeAppName.toLowerCase()}`,
        attachmentName: fileName,
        attachmentContent: content,
        mode: 'webview', 
        webviewSource: 'upload' 
      });
      addToast('File uploaded successfully', 'success');
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const setMode = (mode: AppMode) => setConfig({ ...config, mode });

  // --- File Operations ---
  const handleUpdateContent = (path: string, newContent: string) => {
    if (!state.files) return;
    // Optimistic Update Local State
    setState(prev => ({ ...prev, files: { ...prev.files!, [path]: newContent } }));
    // Sync to Firebase
    saveFileToFirebase(path, newContent);
  };

  const handleRenameFile = (oldPath: string, newPath: string) => {
    if (!state.files) return;
    const content = state.files[oldPath];
    if (content === undefined) return;
    const newFiles = { ...state.files };
    delete newFiles[oldPath];
    newFiles[newPath] = content;
    setState(prev => ({ ...prev, files: newFiles }));
    setSelectedFile(newPath);
    
    // Firebase: Delete old, Save new
    deleteFileFromFirebase(oldPath);
    saveFileToFirebase(newPath, content);
  };

  const handleDeleteFile = (path: string) => {
    if (!state.files) return;
    if (!window.confirm(`Delete ${path}?`)) return;
    const newFiles = { ...state.files };
    delete newFiles[path];
    setState(prev => ({ ...prev, files: newFiles }));
    if (selectedFile === path) setSelectedFile(null);
    addToast('File deleted', 'info');
    
    // Handle delete in Firebase
    deleteFileFromFirebase(path);
  };

  const handleAddFile = () => {
    if (!state.files) return;
    const path = window.prompt("Full path (e.g. app/src/main/res/values/colors.xml):");
    if (path && !state.files[path]) {
        setState(prev => ({ ...prev, files: { ...prev.files!, [path]: "" } }));
        setSelectedFile(path);
        addToast('File created', 'success');
        saveFileToFirebase(path, "");
    }
  };

  const handleProjectFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !state.files) return;
      const reader = new FileReader();
      reader.onload = (event) => {
          const content = event.target?.result as string;
          let defaultPath = `app/src/main/assets/${file.name}`;
          if (file.name.endsWith('.kt')) defaultPath = `app/src/main/java/com/example/${file.name}`;
          if (file.name.endsWith('.xml')) defaultPath = `app/src/main/res/layout/${file.name}`;
          const path = window.prompt("Destination path:", defaultPath);
          if (path) {
              setState(prev => ({ ...prev, files: { ...prev.files!, [path]: content } }));
              setSelectedFile(path);
              addToast('File imported', 'success');
              saveFileToFirebase(path, content);
          }
          if (projectUploadRef.current) projectUploadRef.current.value = '';
      };
      reader.readAsText(file);
  };

  // --- AI Chat Logic ---
  const handleAiMessage = async (text: string) => {
    if (!state.files || state.step !== 'complete') return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text, timestamp: Date.now() };
    setChatMessages(prev => [...prev, userMsg]);
    setIsAiProcessing(true);

    try {
      // Use the new modifyAndroidProject signature which returns { message, updates }
      const response = await modifyAndroidProject(state.files, text);
      const { message, updates } = response;
      const changedPaths = Object.keys(updates);
      
      if (changedPaths.length > 0) {
        setState(prev => ({ ...prev, files: { ...prev.files!, ...updates } }));
        // Sync AI updates to Firebase
        Object.entries(updates).forEach(([path, content]) => {
            saveFileToFirebase(path, content);
        });
        addToast(`AI updated ${changedPaths.length} files`, 'success');
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: message, // Use the actual text response from AI
        timestamp: Date.now(),
        modifiedFiles: changedPaths
      };
      setChatMessages(prev => [...prev, aiMsg]);
      
    } catch (error: any) {
      setChatMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: `Error: ${error.message}`,
        timestamp: Date.now()
      }]);
      addToast('AI processing failed', 'error');
    } finally {
      setIsAiProcessing(false);
    }
  };

  // Actions for MenuBar (Wrappers to handle closing mobile menu)
  const handleOpenSettings = () => {
      setIsSettingsOpen(true);
      setIsMobileMenuOpen(false);
  }
  const handleToggleTerminal = () => {
      setBottomTab(bottomTab === 'terminal' ? null : 'terminal');
      setIsMobileMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#1e1f22] text-gray-900 dark:text-[#dfe1e5] font-sans flex flex-col h-screen overflow-hidden transition-colors duration-300">
      
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      
      <AppSimulator 
        isOpen={isSimulating} 
        onClose={() => setIsSimulating(false)} 
        xmlContent={simulationXml}
        appName={config.appName}
        device={selectedDevice} // Pass Selected Device
        onLogEvent={handleSimulatorLog} // REAL LOGGING
      />
      
      <SearchModal 
        isOpen={isSearchOpen} 
        onClose={() => setIsSearchOpen(false)}
        files={state.files}
        onSelectFile={setSelectedFile}
      />

      <SettingsModal 
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentTheme={theme}
        onThemeChange={setTheme}
        defaultPackageName={defaultPackageName}
        onSavePackageName={handleSavePackageName}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />

      <DeviceManagerModal
        isOpen={isDeviceManagerOpen}
        onClose={() => setIsDeviceManagerOpen(false)}
        selectedDevice={selectedDevice}
        onSelectDevice={setSelectedDevice}
      />

      {/* HEADER - NEW ANDROID STUDIO STYLE */}
      <header className="h-12 md:h-10 bg-[#f3f3f3] dark:bg-[#1e1f22] border-b border-gray-300 dark:border-[#393b40] flex items-center justify-between px-2 select-none z-50 shrink-0">
         
         {/* Left: Branding & Menu Bar */}
         <div className="flex items-center gap-4 h-full">
            <div className="flex items-center gap-2 pl-2">
                 <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-1 mr-1 text-gray-600 dark:text-gray-300">
                     <Menu className="w-5 h-5" />
                 </button>
                 <div className="w-6 h-6 md:w-5 md:h-5 bg-gradient-to-br from-green-500 to-blue-600 rounded flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5 md:w-3 md:h-3 text-white" />
                 </div>
                 <span className="font-bold text-sm hidden sm:block tracking-tight text-gray-700 dark:text-[#dfe1e5]">ALTO™</span>
            </div>
            
            {/* The Real Menu Bar (Desktop Only) */}
            <div className="h-full ml-2 hidden md:block">
                <MenuBar 
                    onNewProject={handleResetProject}
                    onImportFile={() => projectUploadRef.current?.click()}
                    onExportZip={handleDownload}
                    onOpenSettings={handleOpenSettings}
                    onRunApp={handleRunApp}
                    onBuildProject={handleGenerateFull}
                    onLint={handleLintProject}
                    onFind={() => setIsSearchOpen(true)}
                    onToggleTerminal={handleToggleTerminal}
                    
                    onUndo={handleUndo} // Real Handler
                    onRedo={handleRedo} // Real Handler
                    onReformat={handleReformatCode}
                    onMakeProject={handleMakeProject} // Real Simulation
                    onCleanProject={handleCleanProject}
                    onDebugApp={handleDebugApp}
                    onDeviceManager={handleDeviceManager}
                    onAbout={() => setIsAboutOpen(true)}
                />
            </div>
         </div>

         {/* Center: Run Configuration (Desktop Only) */}
         <div className="hidden md:flex items-center gap-2">
             <div className="flex items-center bg-white dark:bg-[#2b2d30] border border-gray-300 dark:border-[#535353] rounded h-7 px-2 gap-2 text-xs cursor-pointer hover:bg-gray-100 dark:hover:bg-[#393b40]" onClick={handleDeviceManager}>
                 <Box className="w-3.5 h-3.5 text-blue-500" />
                 <span className="font-medium text-gray-700 dark:text-[#dfe1e5]">app</span>
                 <span className="text-gray-400">|</span>
                 {selectedDevice.width > 600 ? <MonitorSmartphone className="w-3.5 h-3.5 text-green-500"/> : <Smartphone className="w-3.5 h-3.5 text-green-500" />}
                 <span className="font-medium text-gray-700 dark:text-[#dfe1e5]">{selectedDevice.name}</span>
             </div>

             <button 
                onClick={handleRunApp}
                className="p-1.5 bg-green-600 hover:bg-green-500 rounded text-white shadow-sm transition-all"
                title="Run 'app' (Shift+F10)"
             >
                <Play className="w-3.5 h-3.5 fill-current" />
             </button>

             <button 
                onClick={handleDebugApp}
                className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded text-gray-600 dark:text-[#dfe1e5]"
                title="Debug 'app' (Shift+F9)"
             >
                 <Bug className="w-3.5 h-3.5" />
             </button>

             <button 
                onClick={handleMakeProject}
                className="p-1.5 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded text-gray-600 dark:text-[#dfe1e5]"
                title="Make Project (Ctrl+F9)"
             >
                 <Hammer className="w-3.5 h-3.5" />
             </button>
         </div>

         {/* Right Controls */}
         <div className="flex items-center gap-2">
             {/* Mobile Run Button */}
             <button 
                onClick={handleRunApp}
                className="md:hidden p-2 bg-green-600 hover:bg-green-500 rounded-full text-white shadow-sm transition-all"
                title="Run"
             >
                <Play className="w-4 h-4 fill-current" />
             </button>

            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#4e5157] text-gray-500 dark:text-[#dfe1e5]"
              title="Search"
            >
              <Search className="w-4 h-4" />
            </button>
            
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-1.5 rounded hover:bg-gray-200 dark:hover:bg-[#4e5157] text-gray-500 dark:text-[#dfe1e5] hidden sm:block"
            >
              <Settings className="w-4 h-4" />
            </button>
            
            <div className="p-1 bg-purple-600 rounded-full ml-1">
                <span className="text-[10px] font-bold text-white px-1">AI</span>
            </div>
         </div>
      </header>

      {/* MOBILE MENU DRAWER */}
      {isMobileMenuOpen && (
          <div className="fixed inset-0 z-[60] flex md:hidden">
              {/* Backdrop */}
              <div className="absolute inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)} />
              
              {/* Drawer Content */}
              <div className="relative w-64 h-full bg-white dark:bg-[#1e1f22] border-r border-gray-200 dark:border-[#393b40] shadow-2xl flex flex-col overflow-y-auto animate-in slide-in-from-left duration-200">
                  <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-[#2b2d30]">
                      <span className="font-bold text-gray-800 dark:text-gray-100">Menu</span>
                      <button onClick={() => setIsMobileMenuOpen(false)}><X className="w-5 h-5 text-gray-500" /></button>
                  </div>
                  <div className="py-2">
                    <MenuBar 
                        onNewProject={handleResetProject}
                        onImportFile={() => projectUploadRef.current?.click()}
                        onExportZip={handleDownload}
                        onOpenSettings={handleOpenSettings}
                        onRunApp={handleRunApp}
                        onBuildProject={handleGenerateFull}
                        onLint={handleLintProject}
                        onFind={() => { setIsSearchOpen(true); setIsMobileMenuOpen(false); }}
                        onToggleTerminal={handleToggleTerminal}
                        
                        onUndo={handleUndo}
                        onRedo={handleRedo}
                        onReformat={handleReformatCode}
                        onMakeProject={handleMakeProject}
                        onCleanProject={handleCleanProject}
                        onDebugApp={handleDebugApp}
                        onDeviceManager={handleDeviceManager}
                        onAbout={() => { setIsAboutOpen(true); setIsMobileMenuOpen(false); }}

                        orientation="vertical"
                    />
                  </div>
              </div>
          </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 flex overflow-hidden relative">
        
        {/* Responsive Sidebar (File Tree) */}
        {/* Mobile Backdrop for Sidebar */}
        {isFilesOpen && (
            <div className="md:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setIsFilesOpen(false)} />
        )}

        <div 
           className={`
                bg-gray-50 dark:bg-[#1e1f22] border-r border-gray-200 dark:border-[#393b40] flex flex-col transition-all duration-300 ease-in-out z-40
                fixed top-12 bottom-6 left-0 w-64 md:relative md:top-0 md:bottom-auto md:h-full md:border-r
                ${isFilesOpen ? 'translate-x-0 md:w-72 shadow-xl md:shadow-none' : '-translate-x-full md:translate-x-0 md:w-0 md:opacity-0 md:overflow-hidden'}
           `}
        >
            <div className="h-9 flex items-center px-3 border-b border-gray-200 dark:border-[#393b40] bg-gray-100 dark:bg-[#1e1f22]">
                <span className="text-[11px] font-bold text-gray-500 dark:text-[#8c8c8c] uppercase tracking-wider">Project</span>
                <div className="ml-auto flex items-center gap-1">
                     <button onClick={() => setIsFilesOpen(false)} className="p-0.5 hover:bg-gray-200 dark:hover:bg-[#4e5157] rounded"><X className="w-3 h-3 text-gray-500 dark:text-[#8c8c8c]" /></button>
                </div>
            </div>

            <div className={`flex flex-col h-full overflow-y-auto ${state.step === 'complete' ? 'hidden' : 'flex'}`}>
                {/* CONFIG FORM content */}
                <div className="p-4 space-y-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-500 dark:text-[#8c8c8c] uppercase">Application</label>
                        <input 
                            type="text" placeholder="App Name" value={config.appName}
                            onChange={(e) => setConfig({ ...config, appName: e.target.value })}
                            className="w-full bg-white dark:bg-[#2b2d30] border border-gray-300 dark:border-[#4e5157] rounded px-2 py-1.5 text-xs text-gray-900 dark:text-[#dfe1e5] focus:border-blue-500 outline-none"
                        />
                        <input 
                            type="text" placeholder="com.example.app" value={config.packageName}
                            onChange={(e) => setConfig({ ...config, packageName: e.target.value })}
                            className="w-full bg-white dark:bg-[#2b2d30] border border-gray-300 dark:border-[#4e5157] rounded px-2 py-1.5 text-xs text-gray-900 dark:text-[#dfe1e5] font-mono focus:border-blue-500 outline-none"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-500 dark:text-[#8c8c8c] uppercase">Prompt</label>
                        <div className="flex bg-gray-200 dark:bg-[#2b2d30] rounded p-0.5">
                            <button onClick={() => setMode('native')} className={`flex-1 py-1 text-[10px] font-medium rounded ${config.mode === 'native' ? 'bg-white dark:bg-[#4e5157] shadow-sm text-gray-900 dark:text-[#dfe1e5]' : 'text-gray-500'}`}>Native</button>
                            <button onClick={() => setMode('webview')} className={`flex-1 py-1 text-[10px] font-medium rounded ${config.mode === 'webview' ? 'bg-white dark:bg-[#4e5157] shadow-sm text-gray-900 dark:text-[#dfe1e5]' : 'text-gray-500'}`}>WebView</button>
                        </div>
                        
                        {config.mode === 'native' ? (
                            <div className="space-y-2">
                                <textarea 
                                    value={config.description} onChange={(e) => setConfig({ ...config, description: e.target.value })}
                                    placeholder="Describe your app..."
                                    className="w-full h-32 bg-white dark:bg-[#2b2d30] border border-gray-300 dark:border-[#4e5157] rounded px-2 py-2 text-xs text-gray-900 dark:text-[#dfe1e5] focus:border-blue-500 outline-none resize-none"
                                />
                                <div className="flex items-center gap-2 p-2 bg-white dark:bg-[#2b2d30] border border-gray-200 dark:border-[#393b40] rounded">
                                    <input 
                                        type="checkbox" 
                                        id="useFirebase"
                                        checked={config.useFirebase || false} 
                                        onChange={(e) => setConfig({ ...config, useFirebase: e.target.checked })}
                                        className="w-3 h-3 text-blue-600 rounded focus:ring-blue-500 dark:ring-offset-gray-800"
                                    />
                                    <label htmlFor="useFirebase" className="text-xs text-gray-700 dark:text-[#dfe1e5] flex items-center gap-1.5 cursor-pointer select-none">
                                        <Database className="w-3 h-3 text-orange-500" />
                                        Enable Firebase Realtime Database
                                    </label>
                                </div>
                            </div>
                        ) : (
                             <div className="p-2 border border-gray-300 dark:border-[#4e5157] rounded bg-white dark:bg-[#2b2d30]">
                                <input type="text" placeholder="https://..." value={config.webviewUrl} onChange={(e) => setConfig({ ...config, webviewUrl: e.target.value })} className="w-full bg-transparent border-b border-gray-300 dark:border-[#4e5157] text-xs py-1 outline-none text-gray-900 dark:text-[#dfe1e5]" />
                            </div>
                        )}
                    </div>

                    <button
                        onClick={handlePreview} disabled={state.isGenerating}
                        className="w-full py-2 rounded bg-[#3574f0] hover:bg-[#3065d0] text-white text-xs font-medium disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {state.isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eye className="w-3 h-3" />}
                        {state.isGenerating ? 'Analyzing...' : 'Preview Structure'}
                    </button>
                    {state.error && <div className="text-[10px] text-red-500 p-2 bg-red-50 dark:bg-[#2b2d30] border border-red-200 dark:border-red-900/30 rounded">{state.error}</div>}
                    
                    {state.step === 'preview' && (
                        <div className="pt-2 border-t border-gray-200 dark:border-[#393b40] flex flex-col gap-2">
                             <button onClick={handleGenerateFull} disabled={state.isGenerating} className="w-full py-1.5 rounded bg-green-600 hover:bg-green-500 text-white text-xs font-bold flex items-center justify-center gap-2">
                                {state.isGenerating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Hammer className="w-3 h-3" />} Build Project
                            </button>
                            <button onClick={handleBackToConfig} className="w-full py-1.5 rounded bg-gray-200 dark:bg-[#393b40] text-gray-700 dark:text-[#dfe1e5] text-xs">Back</button>
                        </div>
                    )}
                </div>
                <div className="flex-1 overflow-y-auto border-t border-gray-200 dark:border-[#393b40]">
                     {state.files && <FileTree files={state.files} selectedFile={selectedFile} onSelect={(path) => { setSelectedFile(path); if(window.innerWidth < 768) setIsFilesOpen(false); }} />}
                </div>
            </div>

            {/* FILE TREE (Complete) */}
            <div className={`flex flex-col h-full overflow-hidden bg-white dark:bg-[#1e1f22] ${state.step === 'complete' ? 'flex' : 'hidden'}`}>
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                     {state.files ? (
                        <FileTree files={state.files} selectedFile={selectedFile} onSelect={(path) => { setSelectedFile(path); if(window.innerWidth < 768) setIsFilesOpen(false); }} />
                     ) : (
                        <div className="p-4 text-center text-gray-500 text-xs">No files generated.</div>
                     )}
                </div>
                <input type="file" ref={projectUploadRef} onChange={handleProjectFileUpload} className="hidden" />
            </div>
        </div>

        {/* Editor & Assistant */}
        <div className="flex-1 flex flex-col min-w-0 bg-gray-100 dark:bg-[#2b2d30] relative transition-colors duration-300">
            <div className="flex-1 overflow-hidden relative flex flex-col">
               {!selectedFile && state.step === 'complete' && (
                   <div className="absolute inset-0 flex items-center justify-center text-gray-400 dark:text-[#8c8c8c]">
                       <div className="text-center">
                           <Code2 className="w-12 h-12 md:w-16 md:h-16 mx-auto mb-2 opacity-20" />
                           <p className="text-sm">Select a file to view source</p>
                       </div>
                   </div>
               )}
               
               <CodeViewer 
                  ref={codeViewerRef}
                  filename={selectedFile} 
                  content={selectedFile && state.files ? state.files[selectedFile] : null} 
                  onUpdateContent={handleUpdateContent}
                  onRename={handleRenameFile}
                  onDelete={handleDeleteFile}
                  onShowToast={addToast}
               />
            </div>

            {state.step === 'complete' && isChatOpen && (
               <div className="h-[40%] md:h-72 border-t border-gray-200 dark:border-[#393b40] bg-white dark:bg-[#1e1f22] flex flex-col shadow-inner z-20 absolute bottom-6 md:relative md:bottom-auto w-full">
                   <div className="md:hidden absolute top-0 right-0 p-2 z-10">
                       <button onClick={() => setIsChatOpen(false)} className="bg-gray-200 dark:bg-[#393b40] rounded-full p-1"><X className="w-4 h-4" /></button>
                   </div>
                   <AIChatPanel 
                     messages={chatMessages} 
                     onSendMessage={handleAiMessage} 
                     isProcessing={isAiProcessing}
                     onFileClick={(path) => { setSelectedFile(path); if(window.innerWidth < 768) setIsChatOpen(false); }}
                   />
               </div>
            )}
            
            {/* BOTTOM PANEL Tool Window */}
            {state.step === 'complete' && bottomTab && (
                <div className="absolute inset-x-0 bottom-6 md:relative md:bottom-auto md:h-auto z-30 shadow-2xl md:shadow-none">
                    <BottomPanel 
                        activeTab={bottomTab} 
                        onClose={() => setBottomTab(null)}
                        problems={problems}
                        onFileClick={(path) => { setSelectedFile(path); if(window.innerWidth < 768) setBottomTab(null); }}
                        terminalLogs={terminalLogs}
                        onSendCommand={sendCommandToFirebase}
                        onClearTerminal={clearTerminal}
                    />
                </div>
            )}

            {/* Status Bar */}
            <div className="h-6 bg-gray-200 dark:bg-[#1e1f22] border-t border-gray-300 dark:border-[#393b40] flex items-center px-2 shrink-0 text-[10px] text-gray-500 dark:text-[#8c8c8c] overflow-x-auto no-scrollbar whitespace-nowrap z-50">
                <button 
                  onClick={() => setIsFilesOpen(!isFilesOpen)}
                  className={`px-2 h-full hover:bg-gray-300 dark:hover:bg-[#4e5157] flex items-center gap-1 ${isFilesOpen ? 'text-gray-800 dark:text-[#dfe1e5]' : ''}`}
                >
                    <LayoutTemplate className="w-3 h-3" /> Project
                </button>
                <div className="h-4 w-[1px] bg-gray-300 dark:bg-[#393b40] mx-1"></div>
                
                {/* Tool Window Triggers */}
                <button 
                  onClick={() => setBottomTab(bottomTab === 'todo' ? null : 'todo')}
                  className={`px-2 h-full hover:bg-gray-300 dark:hover:bg-[#4e5157] flex items-center gap-1 ${bottomTab === 'todo' ? 'text-gray-800 dark:text-[#dfe1e5]' : ''}`}
                >
                    <CheckSquare className="w-3 h-3" /> TODO ({problems.filter(p => p.severity === 'todo').length})
                </button>
                <button 
                  onClick={() => setBottomTab(bottomTab === 'problems' ? null : 'problems')}
                  className={`px-2 h-full hover:bg-gray-300 dark:hover:bg-[#4e5157] flex items-center gap-1 ${bottomTab === 'problems' ? 'text-gray-800 dark:text-[#dfe1e5]' : ''}`}
                >
                    <AlertTriangle className="w-3 h-3" /> Problems ({problems.filter(p => p.severity !== 'todo').length})
                </button>
                <button 
                  onClick={() => setBottomTab(bottomTab === 'terminal' ? null : 'terminal')}
                  className={`px-2 h-full hover:bg-gray-300 dark:hover:bg-[#4e5157] flex items-center gap-1 ${bottomTab === 'terminal' ? 'text-gray-800 dark:text-[#dfe1e5]' : ''}`}
                >
                    <Terminal className="w-3 h-3" /> Cloud Terminal
                </button>

                <div className="ml-auto flex items-center gap-3 pl-4">
                    <button 
                        onClick={() => setIsChatOpen(!isChatOpen)}
                        className={`px-2 h-full hover:bg-gray-300 dark:hover:bg-[#4e5157] flex items-center gap-1 ${isChatOpen ? 'text-gray-800 dark:text-[#dfe1e5]' : ''}`}
                    >
                        <TerminalSquare className="w-3 h-3" /> Assistant
                    </button>
                    <span className="flex items-center gap-1"><GitBranch className="w-3 h-3"/> master</span>
                    <span className="hidden sm:inline">UTF-8</span>
                </div>
            </div>
        </div>

      </main>
    </div>
  );
};

export default App;