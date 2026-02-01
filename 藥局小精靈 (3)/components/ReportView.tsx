import React, { useState, useEffect } from 'react';
import { DrugRequest, RequestStatus, RequestReason } from '../types';
import { getRequests, subscribeToChanges } from '../services/storageService';
import { FileDown, Filter, PieChart, Activity, Loader2 } from 'lucide-react';

export const ReportView: React.FC = () => {
  const [requests, setRequests] = useState<DrugRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Filter States
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [statusFilter, setStatusFilter] = useState<RequestStatus | 'ALL'>('ALL');
  const [reasonFilter, setReasonFilter] = useState<RequestReason | 'ALL'>('ALL');

  useEffect(() => {
    loadData();
    
    // Subscribe to real-time updates for the dashboard stats
    const unsubscribe = subscribeToChanges(() => {
      loadData(false);
    });

    return () => unsubscribe();
  }, []);

  const loadData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    const data = await getRequests();
    setRequests(data);
    if (showLoading) setIsLoading(false);
  };

  // Filter Logic
  const filteredData = requests.filter(req => {
    const reqDate = new Date(req.timestamp).toISOString().split('T')[0];
    const isDateInRange = reqDate >= startDate && reqDate <= endDate;
    const isStatusMatch = statusFilter === 'ALL' || req.status === statusFilter;
    const isReasonMatch = reasonFilter === 'ALL' || req.reason === reasonFilter;
    
    return isDateInRange && isStatusMatch && isReasonMatch;
  });

  // Stats Logic
  const stats = {
    total: filteredData.length,
    pending: filteredData.filter(r => r.status === RequestStatus.PENDING).length,
    processing: filteredData.filter(r => r.status === RequestStatus.PROCESSING).length,
    completed: filteredData.filter(r => r.status === RequestStatus.COMPLETED).length,
    cancelled: filteredData.filter(r => r.status === RequestStatus.CANCELLED).length,
  };

  const handleDownloadExcel = () => {
    // CSV Header
    const headers = ['日期', '時間', '院內碼/商品名', '需求數量', '領藥原因', '詳細原因', '狀態', '藥局回覆'];
    
    // CSV Rows
    const rows = filteredData.map(req => {
      const dateObj = new Date(req.timestamp);
      return [
        dateObj.toLocaleDateString('zh-TW'),
        dateObj.toLocaleTimeString('zh-TW'),
        `"${req.drugInfo}"`, // Quote to handle commas in name
        `"${req.quantity}"`,
        req.reason,
        req.specificReason || '',
        getStatusText(req.status),
        `"${req.reply || ''}"`
      ].join(',');
    });

    // Combine with BOM for Excel Chinese support
    const csvContent = '\uFEFF' + headers.join(',') + '\n' + rows.join('\n');
    
    // Trigger Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `藥局領藥報表_${startDate}_${endDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getStatusText = (s: RequestStatus) => {
    switch (s) {
      case RequestStatus.PENDING: return '待處理';
      case RequestStatus.PROCESSING: return '處理中';
      case RequestStatus.COMPLETED: return '已完成';
      case RequestStatus.CANCELLED: return '已取消';
      default: return s;
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto mt-20 flex justify-center text-slate-500 gap-2">
        <Loader2 className="w-6 h-6 animate-spin" /> 資料載入中...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto mt-8 px-4 pb-20">
      <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2 mb-6">
        <PieChart className="w-6 h-6 text-emerald-600" />
        報表與數據中心
      </h2>

      {/* Filters */}
      <div className="bg-white p-6 rounded-lg shadow-md mb-8">
        <div className="flex items-center gap-2 mb-4 text-slate-700 font-bold border-b pb-2">
          <Filter className="w-5 h-5" /> 篩選條件
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">開始日期</label>
            <input 
              type="date" 
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full border rounded px-3 py-2 text-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">結束日期</label>
            <input 
              type="date" 
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full border rounded px-3 py-2 text-slate-700"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">處理狀態</label>
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as RequestStatus | 'ALL')}
              className="w-full border rounded px-3 py-2 text-slate-700 bg-white"
            >
              <option value="ALL">全部狀態</option>
              <option value={RequestStatus.PENDING}>待處理</option>
              <option value={RequestStatus.PROCESSING}>處理中</option>
              <option value={RequestStatus.COMPLETED}>已完成</option>
              <option value={RequestStatus.CANCELLED}>已取消</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">申請原因</label>
            <select 
              value={reasonFilter}
              onChange={(e) => setReasonFilter(e.target.value as RequestReason | 'ALL')}
              className="w-full border rounded px-3 py-2 text-slate-700 bg-white"
            >
              <option value="ALL">全部原因</option>
              {Object.values(RequestReason).map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Dashboard Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow border-t-4 border-slate-500 transition-all duration-300">
          <div className="text-slate-500 text-sm font-medium">總申請件數</div>
          <div className="text-3xl font-bold text-slate-800 mt-1">{stats.total}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-t-4 border-amber-400 transition-all duration-300">
          <div className="text-amber-600 text-sm font-medium">待處理</div>
          <div className="text-3xl font-bold text-amber-600 mt-1">{stats.pending}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-t-4 border-blue-500 transition-all duration-300">
          <div className="text-blue-600 text-sm font-medium">處理中</div>
          <div className="text-3xl font-bold text-blue-600 mt-1">{stats.processing}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-t-4 border-emerald-500 transition-all duration-300">
          <div className="text-emerald-600 text-sm font-medium">已完成</div>
          <div className="text-3xl font-bold text-emerald-600 mt-1">{stats.completed}</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow border-t-4 border-slate-300 transition-all duration-300">
          <div className="text-slate-400 text-sm font-medium">已取消</div>
          <div className="text-3xl font-bold text-slate-500 mt-1">{stats.cancelled}</div>
        </div>
      </div>

      {/* Download Section */}
      <div className="flex justify-end mb-6">
        <button
          onClick={handleDownloadExcel}
          disabled={filteredData.length === 0}
          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg shadow flex items-center gap-2 font-bold transition-colors"
        >
          <FileDown className="w-5 h-5" />
          下載 EXCEL 報表
        </button>
      </div>

      {/* Preview Table (Optional) */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
         <div className="px-6 py-4 border-b flex items-center gap-2">
            <Activity className="w-5 h-5 text-slate-500" />
            <h3 className="font-bold text-slate-700">資料預覽</h3>
         </div>
         <div className="overflow-x-auto">
           <table className="w-full text-sm text-left text-slate-600">
             <thead className="text-xs text-slate-700 uppercase bg-slate-50 border-b">
               <tr>
                 <th className="px-6 py-3">日期</th>
                 <th className="px-6 py-3">藥品</th>
                 <th className="px-6 py-3">數量</th>
                 <th className="px-6 py-3">原因</th>
                 <th className="px-6 py-3">狀態</th>
               </tr>
             </thead>
             <tbody>
               {filteredData.length > 0 ? filteredData.slice(0, 5).map((req) => (
                 <tr key={req.id} className="bg-white border-b hover:bg-slate-50">
                   <td className="px-6 py-4 whitespace-nowrap">{new Date(req.timestamp).toLocaleDateString()}</td>
                   <td className="px-6 py-4 font-medium text-slate-900">{req.drugInfo}</td>
                   <td className="px-6 py-4">{req.quantity}</td>
                   <td className="px-6 py-4">{req.reason}</td>
                   <td className="px-6 py-4">{getStatusText(req.status)}</td>
                 </tr>
               )) : (
                 <tr>
                   <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                     無符合條件的資料
                   </td>
                 </tr>
               )}
               {filteredData.length > 5 && (
                 <tr>
                    <td colSpan={5} className="px-6 py-3 text-center text-xs text-slate-400 bg-slate-50">
                      ... 還有 {filteredData.length - 5} 筆資料 (請下載報表查看完整內容) ...
                    </td>
                 </tr>
               )}
             </tbody>
           </table>
         </div>
      </div>
    </div>
  );
};