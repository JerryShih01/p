export enum RequestStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED'
}

export enum RequestReason {
  LOW_ONLINE = '線上快沒了',
  LOW_UD = '備UD不夠',
  DISCHARGE_TOMORROW = '明天出院帶藥需要',
  OUT_NOW = '現在就缺了',
  OTHER = '其他'
}

export interface DrugRequest {
  id: string;
  drugInfo: string; // 院內碼/商品名
  quantity: string;
  reason: RequestReason;
  specificReason?: string; // If reason is OTHER
  timestamp: number;
  status: RequestStatus;
  reply?: string;
}

export interface ShortageItem {
  id: string;
  drugInfo: string; // 院內碼/商品名
  addedAt: number;
}