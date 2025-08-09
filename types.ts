export interface Confirmation {
  confirmedBy: string;
  confirmedAt: string;
}

export interface HandoverNote {
  id: string;
  createdAt: string;
  userName: string;
  content: string;
  receptionStatus: '電話' | 'ケア中' | '担当者会議' | '事務所来訪' | 'その他';
  source: '家族' | '本人' | 'ケアマネ' | '医療機関' | 'その他';
  sourceDetails: string;
  urgency: '高' | '中' | '低';
  additionalTask: 'あり' | 'なし';
  desiredDateTime: string[];
  staffName: string; // 申し送りを受けた職員名
  notes: string;
  
  // Tracking fields
  confirmations: Confirmation[];
  processedAt: string | null;
  processedBy: string | null;
  processingDetails: string | null;
}

export type UnsavedHandoverNote = Omit<HandoverNote, 'id' | 'createdAt' | 'confirmations' | 'processedAt' | 'processedBy' | 'processingDetails'>;

export interface StaffMember {
  name: string;
  email: string;
}

export interface UserProfile {
  name:string;
  email: string;
}

export interface AppConfig {
  sheetId: string | null;
  apiKey: string | null;
  clientId: string | null;
}