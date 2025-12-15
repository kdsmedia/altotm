import React from 'react';
import { X, Smartphone, Tablet, Monitor } from 'lucide-react';
import { DeviceProfile } from '../types';

interface DeviceManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedDevice: DeviceProfile;
  onSelectDevice: (device: DeviceProfile) => void;
}

export const DEVICES: DeviceProfile[] = [
  { id: 'pixel_6_pro', name: 'Pixel 6 Pro', width: 360, height: 780, density: '560dpi' },
  { id: 'pixel_5', name: 'Pixel 5', width: 360, height: 740, density: '440dpi' },
  { id: 'nexus_5', name: 'Nexus 5', width: 320, height: 568, density: 'xxhdpi' },
  { id: 'pixel_c', name: 'Pixel C Tablet', width: 600, height: 900, density: 'xhdpi' },
  { id: 'automotive', name: 'Automotive (1024p)', width: 800, height: 480, density: 'mdpi' },
];

export const DeviceManagerModal: React.FC<DeviceManagerModalProps> = ({ 
  isOpen, 
  onClose, 
  selectedDevice, 
  onSelectDevice 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200" onClick={onClose}>
      <div className="w-[600px] bg-white dark:bg-[#2b2d30] rounded-lg shadow-2xl border border-gray-200 dark:border-[#393b40] overflow-hidden flex flex-col max-h-[80vh]" onClick={e => e.stopPropagation()}>
        
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-[#393b40] bg-gray-50 dark:bg-[#1e1f22]">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-[#dfe1e5]">Device Manager</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 dark:text-[#8c8c8c]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-0">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-100 dark:bg-[#1e1f22] text-gray-500 dark:text-[#8c8c8c] uppercase font-semibold">
              <tr>
                <th className="px-4 py-2 w-10">Type</th>
                <th className="px-4 py-2">Device Name</th>
                <th className="px-4 py-2">Resolution (dp)</th>
                <th className="px-4 py-2">Density</th>
                <th className="px-4 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#393b40]">
              {DEVICES.map(device => (
                <tr key={device.id} className={`hover:bg-blue-50 dark:hover:bg-[#3574f0]/10 transition-colors ${selectedDevice.id === device.id ? 'bg-blue-50 dark:bg-[#3574f0]/20' : ''}`}>
                  <td className="px-4 py-3 text-gray-500">
                    {device.width > 600 ? <Tablet className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-800 dark:text-[#dfe1e5]">{device.name}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{device.width} x {device.height}</td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-500">{device.density}</td>
                  <td className="px-4 py-3">
                    {selectedDevice.id === device.id ? (
                      <span className="text-green-600 dark:text-green-400 font-bold text-[10px] uppercase">Active</span>
                    ) : (
                      <button 
                        onClick={() => onSelectDevice(device)}
                        className="px-2 py-1 bg-[#3574f0] text-white rounded hover:bg-[#3065d0] transition-colors"
                      >
                        Select
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-[#393b40] bg-gray-50 dark:bg-[#1e1f22] flex justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-gray-200 dark:bg-[#393b40] text-gray-700 dark:text-[#dfe1e5] rounded text-xs font-medium hover:bg-gray-300 dark:hover:bg-[#4e5157]">Close</button>
        </div>
      </div>
    </div>
  );
};
