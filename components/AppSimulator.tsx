import React from 'react';
import { X, Play, Loader2, Smartphone } from 'lucide-react';
import { XmlPreview } from './XmlPreview';
import { DeviceProfile } from '../types';

interface AppSimulatorProps {
  isOpen: boolean;
  onClose: () => void;
  xmlContent: string | null;
  appName: string;
  device: DeviceProfile;
  onLogEvent?: (message: string) => void;
}

export const AppSimulator: React.FC<AppSimulatorProps> = ({ 
  isOpen, 
  onClose, 
  xmlContent, 
  appName, 
  device,
  onLogEvent 
}) => {
  if (!isOpen) return null;

  const handleInteraction = (action: string, id?: string) => {
     if (onLogEvent) {
         onLogEvent(`I/ViewRootImpl: ViewPostIme key 0 (SOURCE_TOUCHSCREEN) ${action} on ${id || 'View'}`);
         if (action === 'CLICK') {
             onLogEvent(`D/OnClickListener: View ${id || 'unknown'} clicked.`);
         }
     }
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-gray-900/95 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Simulator Toolbar */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#1e1f22] border-b border-[#393b40] shadow-md shrink-0">
        <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-green-600 rounded flex items-center justify-center shadow-lg shadow-green-900/50">
                <Play className="w-4 h-4 text-white fill-current" />
            </div>
            <div>
                <h3 className="text-sm font-semibold text-gray-200">Running on {device.name}</h3>
                <p className="text-[10px] text-green-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                    Process attached: {appName.toLowerCase().replace(/\s/g, '')}
                </p>
            </div>
        </div>
        
        <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-full text-gray-400 hover:text-white transition-colors"
            title="Stop Simulation"
        >
            <X className="w-5 h-5" />
        </button>
      </div>

      {/* Simulator Viewport */}
      <div className="flex-1 overflow-hidden relative flex items-center justify-center p-4 md:p-8 bg-[#0f1114]">
         {xmlContent ? (
             <div className="transform scale-[0.6] sm:scale-[0.75] md:scale-100 transition-transform origin-center h-full w-full flex items-center justify-center">
                <XmlPreview 
                    xmlContent={xmlContent} 
                    width={device.width} 
                    height={device.height} 
                    onInteract={handleInteraction}
                />
             </div>
         ) : (
             <div className="flex flex-col items-center text-gray-500">
                 <Smartphone className="w-12 h-12 mb-3 opacity-20" />
                 <p>No layout file found to render.</p>
                 <p className="text-xs mt-1">Make sure 'activity_main.xml' exists.</p>
             </div>
         )}
         
         {/* Loading Overlay Animation (Fake Boot) */}
         <div className="absolute inset-0 bg-black flex items-center justify-center pointer-events-none animate-[fadeOut_1s_ease-in-out_1s_forwards]">
            <div className="flex flex-col items-center">
                 <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                 <span className="text-gray-400 font-mono text-xs">Building & Launching...</span>
            </div>
         </div>
      </div>
      
      <style>{`
        @keyframes fadeOut {
            0% { opacity: 1; }
            80% { opacity: 1; }
            100% { opacity: 0; }
        }
      `}</style>
    </div>
  );
};