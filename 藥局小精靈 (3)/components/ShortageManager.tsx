import React, { useState, useEffect } from 'react';
import { ShortageItem } from '../types';
import { getShortages, addShortage, removeShortage, subscribeToChanges } from '../services/storageService';
import { AlertTriangle, Trash2, PlusCircle, AlertOctagon, Loader2 } from 'lucide-react';

export const ShortageManager: React.FC = () => {
  const [shortages, setShortages] = useState<ShortageItem[]>([]);
  const [newItem, setNewItem] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    loadData();
    
    // Allow shortages list to sync if updated from another tab/device
    const unsubscribe = subscribeToChanges(() => {
      loadData(false);
    });
    return () => unsubscribe();
  }, []);

  const loadData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    const data = await getShortages();
    setShortages(data);
    if (showLoading) setIsLoading(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;

    setIsProcessing(true);
    const item: ShortageItem = {
      id: Date.now().toString(),
      drugInfo: newItem.toUpperCase().trim(),
      addedAt: Date.now(),
    };

    await addShortage(item);
    setNewItem('');
    setIsProcessing(false);
    // Sync handled by socket subscription
  };

  const handleRemove = async (id: string) => {
    if (window.confirm('確定要從缺貨清單中移除此藥品嗎?')) {
      await removeShortage(id);
      // Sync handled by socket subscription
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto mt-20 flex justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin" /> 載入中...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mt-8 px-4 pb-20">
      <div className="bg-white rounded-lg shadow-xl overflow-hidden border-t-4 border-red-500">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-red-100 p-3 rounded-full">
              <AlertOctagon className="w-8 h-8 text-red-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-800">廠商缺貨管理</h2>
              <p className="text-slate-500">在此清單中的藥品，將<span className="font-bold text-red-600">無法</span>填寫領藥申請。</p>
            </div>
          </div>

          {/* Add Form */}
          <form onSubmit={handleAdd} className="flex flex-col sm:flex-row gap-3 mb-8 bg-slate-50 p-4 rounded-lg">
            <div className="flex-1">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">新增缺貨藥品 (自動大寫)</label>
              <input
                type="text"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value.toUpperCase())}
                disabled={isProcessing}
                placeholder="例如: 005ENG01/ENGERIX-B/B肝疫苗"
                className="w-full px-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-red-500 focus:border-red-500 outline-none"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={isProcessing}
                className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-bold py-2 px-6 rounded-md flex items-center justify-center gap-2 transition-colors"
              >
                {isProcessing ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlusCircle className="w-5 h-5" />}
                加入清單
              </button>
            </div>
          </form>

          {/* List */}
          <h3 className="font-bold text-slate-700 mb-4 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            目前缺貨列表 ({shortages.length})
          </h3>

          {shortages.length === 0 ? (
            <div className="text-center py-10 bg-slate-50 rounded-lg border border-dashed border-slate-300 text-slate-400">
              目前沒有設定任何缺貨藥品。
            </div>
          ) : (
            <div className="grid gap-3">
              {shortages.map((item) => (
                <div key={item.id} className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow group">
                  <div className="flex items-center gap-3">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    <div>
                      <span className="font-bold text-slate-800 block">{item.drugInfo}</span>
                      <span className="text-xs text-slate-400">建立時間: {new Date(item.addedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemove(item.id)}
                    className="text-slate-400 hover:text-red-600 p-2 rounded-full hover:bg-red-50 transition-colors"
                    title="移除缺貨狀態"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};