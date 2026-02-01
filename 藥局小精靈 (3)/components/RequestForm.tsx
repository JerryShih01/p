import React, { useState } from 'react';
import { RequestReason, DrugRequest, RequestStatus } from '../types';
import { checkDrugShortage, saveRequest } from '../services/storageService';
import { AlertCircle, CheckCircle2, Send, Loader2 } from 'lucide-react';

export const RequestForm: React.FC = () => {
  const [drugInfo, setDrugInfo] = useState('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<RequestReason | ''>('');
  const [specificReason, setSpecificReason] = useState('');
  
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleDrugInfoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Auto uppercase
    setDrugInfo(e.target.value.toUpperCase());
    setError(null);
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!drugInfo || !quantity || !reason) {
      setError('請填寫所有必填欄位');
      return;
    }

    if (reason === RequestReason.OTHER && !specificReason) {
      setError('請填寫其他原因');
      return;
    }

    setIsSubmitting(true);

    try {
      // Check for shortage (Async)
      const isShortage = await checkDrugShortage(drugInfo);
      if (isShortage) {
        setError(`無法送出！此藥品 (${drugInfo}) 目前廠商缺貨中，請勿申請。`);
        setIsSubmitting(false);
        return;
      }

      const newRequest: DrugRequest = {
        id: Date.now().toString(),
        drugInfo: drugInfo.trim(),
        quantity: quantity.trim(),
        reason: reason as RequestReason,
        specificReason: specificReason.trim(),
        timestamp: Date.now(),
        status: RequestStatus.PENDING,
      };

      await saveRequest(newRequest);
      
      // Reset form
      setDrugInfo('');
      setQuantity('');
      setReason('');
      setSpecificReason('');
      setSuccess(true);

      // Hide success message after 5 seconds
      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError('連線發生錯誤，請稍後再試');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto mt-8 px-4">
      <div className="bg-white rounded-lg shadow-xl overflow-hidden">
        <div className="bg-emerald-600 p-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Send className="w-5 h-5" />
            輸入待領藥清單
          </h2>
          <p className="text-emerald-100 text-sm mt-1">請填寫詳細資訊，小精靈會協助您。</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Drug Info Input */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              院內碼 / 商品名 (自動大寫) <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={drugInfo}
              onChange={handleDrugInfoChange}
              disabled={isSubmitting}
              placeholder="例如: 005ENG01/ENGERIX-B/B肝疫苗"
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all placeholder:text-slate-400 disabled:bg-slate-100"
            />
            <p className="text-xs text-slate-500 mt-1">請依照格式輸入，若為缺貨品項將無法送出。</p>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              需求數量 <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              disabled={isSubmitting}
              placeholder="例如: 5 支, 2 盒"
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all disabled:bg-slate-100"
            />
          </div>

          {/* Reason */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              領藥原因 <span className="text-red-500">*</span>
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value as RequestReason)}
              disabled={isSubmitting}
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all bg-white disabled:bg-slate-100"
            >
              <option value="" disabled>請選擇原因</option>
              {Object.values(RequestReason).map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Specific Reason (Conditional) */}
          {reason === RequestReason.OTHER && (
            <div className="animate-in fade-in slide-in-from-top-2 duration-300">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                請輸入具體原因 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={specificReason}
                onChange={(e) => setSpecificReason(e.target.value)}
                disabled={isSubmitting}
                placeholder="請說明原因..."
                className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none transition-all disabled:bg-slate-100"
              />
            </div>
          )}

          {/* Messages */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-md flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-red-700 font-medium">{error}</p>
            </div>
          )}

          {success && (
            <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 rounded-md flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-emerald-800 font-bold text-lg">辛苦了! 藥局小精靈會盡快協助你</p>
                <p className="text-emerald-600 text-sm mt-1">您的需求已成功送出。</p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold py-3 px-6 rounded-lg transition-colors shadow-md active:transform active:scale-95 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> 處理中...
              </>
            ) : (
              '送出領藥申請'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};