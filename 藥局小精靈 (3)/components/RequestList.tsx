import React, { useState, useEffect } from 'react';
import { DrugRequest, RequestStatus } from '../types';
import { getRequests, updateRequest, subscribeToChanges } from '../services/storageService';
import { Search, Calendar, MessageSquare, Check, X, Edit, Activity, Loader2 } from 'lucide-react';

export const RequestList: React.FC = () => {
  const [requests, setRequests] = useState<DrugRequest[]>([]);
  const [filterDate, setFilterDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Interaction State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [targetStatus, setTargetStatus] = useState<RequestStatus>(RequestStatus.COMPLETED);

  // Load data on mount and subscribe to changes
  useEffect(() => {
    loadData();

    // Subscribe to real-time updates
    const unsubscribe = subscribeToChanges(() => {
      loadData(false); // Reload without showing full loading spinner if possible
    });

    return () => unsubscribe();
  }, []);

  const loadData = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    const data = await getRequests();
    setRequests(data);
    if (showLoading) setIsLoading(false);
  };

  const startEditing = (req: DrugRequest) => {
    setEditingId(req.id);
    setReplyText(req.reply || '');
    setTargetStatus(req.status === RequestStatus.PENDING ? RequestStatus.PROCESSING : req.status);
  };

  const handleUpdate = async (id: string) => {
    const request = requests.find(r => r.id === id);
    if (request) {
      const updated = {
        ...request,
        status: targetStatus,
        reply: replyText
      };
      await updateRequest(updated);
      setEditingId(null);
      setReplyText('');
      // loadData is handled by subscription
    }
  };

  // Filter Logic
  const filteredRequests = requests.filter(req => {
    const reqDate = new Date(req.timestamp).toISOString().split('T')[0];
    return reqDate === filterDate;
  });

  const getStatusColor = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.PENDING: return 'bg-amber-100 text-amber-800 border-amber-200';
      case RequestStatus.PROCESSING: return 'bg-blue-100 text-blue-800 border-blue-200';
      case RequestStatus.COMPLETED: return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case RequestStatus.CANCELLED: return 'bg-slate-200 text-slate-600 border-slate-300';
      default: return 'bg-slate-100 text-slate-800';
    }
  };

  const getStatusLabel = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.PENDING: return '待處理';
      case RequestStatus.PROCESSING: return '處理中';
      case RequestStatus.COMPLETED: return '已完成';
      case RequestStatus.CANCELLED: return '已取消';
      default: return status;
    }
  };

  const getBorderColor = (status: RequestStatus) => {
    switch (status) {
      case RequestStatus.PENDING: return 'border-amber-400';
      case RequestStatus.PROCESSING: return 'border-blue-500';
      case RequestStatus.COMPLETED: return 'border-emerald-500';
      case RequestStatus.CANCELLED: return 'border-slate-300';
      default: return 'border-slate-300';
    }
  };

  return (
    <div className="max-w-4xl mx-auto mt-8 px-4 pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Search className="w-6 h-6 text-emerald-600" />
          領藥清單看板
        </h2>
        
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg shadow-sm border border-slate-200">
          <Calendar className="w-5 h-5 text-slate-500" />
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="outline-none text-slate-700 bg-transparent"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center py-20 text-slate-500 gap-2">
           <Loader2 className="w-6 h-6 animate-spin" /> 載入中...
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center text-slate-500">
          <p className="text-lg">本日 ({filterDate}) 尚無領藥申請。</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((req) => (
            <div key={req.id} className={`bg-white rounded-lg shadow-md border-l-4 overflow-hidden ${getBorderColor(req.status)} transition-all duration-300`}>
              <div className="p-4 sm:p-6">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-lg font-bold text-slate-800">{req.drugInfo}</h3>
                    <div className="text-sm text-slate-500 mt-1">
                      {new Date(req.timestamp).toLocaleTimeString('zh-TW', {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(req.status)}`}>
                    {getStatusLabel(req.status)}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div className="bg-slate-50 p-3 rounded">
                    <span className="text-slate-500 block mb-1">需求數量</span>
                    <span className="font-medium text-slate-800">{req.quantity}</span>
                  </div>
                  <div className="bg-slate-50 p-3 rounded">
                    <span className="text-slate-500 block mb-1">領藥原因</span>
                    <span className="font-medium text-slate-800">
                      {req.reason} {req.specificReason && `(${req.specificReason})`}
                    </span>
                  </div>
                </div>

                {/* Display Reply if exists and not editing */}
                {req.reply && editingId !== req.id && (
                  <div className="mt-4 bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div className="flex items-start gap-2">
                      <MessageSquare className="w-5 h-5 text-slate-500 mt-0.5" />
                      <div>
                        <span className="font-bold text-slate-700 block mb-1">回覆 / 註記：</span>
                        <p className="text-slate-800">{req.reply}</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                {editingId !== req.id && (
                  <div className="mt-4 flex justify-end">
                    <button
                      onClick={() => startEditing(req)}
                      className="flex items-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm px-4 py-2 rounded shadow transition-colors"
                    >
                      <Edit className="w-4 h-4" />
                      {req.status === RequestStatus.PENDING ? '處理' : '編輯狀態/回覆'}
                    </button>
                  </div>
                )}

                {/* Edit Mode */}
                {editingId === req.id && (
                  <div className="mt-4 border-t pt-4 animate-in fade-in bg-slate-50 -mx-4 -mb-4 sm:-mx-6 sm:-mb-6 p-4 sm:p-6">
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                        <Activity className="w-4 h-4" /> 更新狀態
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {[RequestStatus.PENDING, RequestStatus.PROCESSING, RequestStatus.COMPLETED, RequestStatus.CANCELLED].map((status) => (
                          <button
                            key={status}
                            onClick={() => setTargetStatus(status)}
                            className={`px-3 py-1.5 rounded-full text-sm border transition-all ${
                              targetStatus === status
                                ? 'ring-2 ring-offset-1 ring-slate-400 font-bold ' + getStatusColor(status)
                                : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                            }`}
                          >
                            {getStatusLabel(status)}
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="block text-sm font-medium text-slate-700 mb-2">處理回覆 / 備註:</label>
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="請輸入內容..."
                      className="w-full px-3 py-2 border rounded-md focus:ring-2 focus:ring-emerald-500 outline-none min-h-[80px] bg-white"
                    />
                    
                    <div className="flex justify-end gap-2 mt-4">
                      <button
                        onClick={() => { setEditingId(null); setReplyText(''); }}
                        className="flex items-center gap-1 px-3 py-2 text-slate-600 hover:bg-slate-200 rounded text-sm bg-white border"
                      >
                        <X className="w-4 h-4" /> 取消
                      </button>
                      <button
                        onClick={() => handleUpdate(req.id)}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded text-sm font-medium shadow-sm"
                      >
                        <Check className="w-4 h-4" /> 確認更新
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};