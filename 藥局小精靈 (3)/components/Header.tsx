import React, { useEffect, useState } from 'react';
import { Pill, AlertTriangle, ClipboardList, FileSpreadsheet, Wifi, WifiOff } from 'lucide-react';
import { subscribeToChanges } from '../services/storageService';

interface HeaderProps {
  currentView: 'form' | 'list' | 'shortage' | 'report';
  setView: (view: 'form' | 'list' | 'shortage' | 'report') => void;
}

export const Header: React.FC<HeaderProps> = ({ currentView, setView }) => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToChanges((connected) => {
      setIsConnected(connected);
    });
    return () => unsubscribe();
  }, []);

  return (
    <nav className="bg-emerald-600 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-2 font-bold text-xl cursor-pointer" onClick={() => setView('form')}>
            <Pill className="w-6 h-6" />
            <span className="hidden sm:inline">藥局小精靈</span>
          </div>
          
          <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar">
            {/* Connection Status Indicator */}
            <div className="mr-2 flex items-center" title={isConnected ? "伺服器已連線 (同步中)" : "伺服器斷線 (無法同步)"}>
              {isConnected ? (
                <Wifi className="w-4 h-4 text-emerald-200" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300 animate-pulse" />
              )}
            </div>

            <button
              onClick={() => setView('form')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap ${
                currentView === 'form' ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-500'
              }`}
            >
              填寫領藥
            </button>
            <button
              onClick={() => setView('list')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 whitespace-nowrap ${
                currentView === 'list' ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-500'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              查看清單
            </button>
            <button
              onClick={() => setView('report')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 whitespace-nowrap ${
                currentView === 'report' ? 'bg-emerald-700 text-white' : 'text-emerald-100 hover:bg-emerald-500'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              報表下載
            </button>
            <button
              onClick={() => setView('shortage')}
              className={`px-3 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 whitespace-nowrap ${
                currentView === 'shortage' ? 'bg-red-600 text-white' : 'text-red-100 hover:bg-red-500'
              }`}
            >
              <AlertTriangle className="w-4 h-4" />
              缺貨管理
            </button>
          </div>
        </div>
      </div>
      
      {!isConnected && (
        <div className="bg-red-500 text-white text-xs py-1 px-4 text-center font-bold">
          ⚠️ 尚未連線到後端伺服器，資料無法同步與儲存。請確認後端已在 Railway 啟動。
        </div>
      )}
    </nav>
  );
};