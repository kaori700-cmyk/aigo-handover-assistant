import React, { useState, useEffect, useMemo } from 'react';
import { HandoverNote, Confirmation, UnsavedHandoverNote, StaffMember, UserProfile } from '../types';
import { updateHandoverNote } from '../services/sheetService';
import { StampIcon, SaveIcon, ProcessedIcon, CloseIcon, CalendarIcon, EditIcon, CalendarCheckIcon, UsersIcon } from './icons';

type CalendarStatus = 'idle' | 'loading' | 'success' | 'error';

interface HandoverDetailModalProps {
  note: HandoverNote;
  onClose: () => void;
  onUpdate: (updatedNote: HandoverNote) => void;
  isSignedIn: boolean;
  createCalendarEvent: (note: UnsavedHandoverNote | HandoverNote, dateTime: string) => Promise<any>;
  spreadsheetId: string;
  currentUser: UserProfile | null;
  staffList: StaffMember[];
}

const HandoverDetailModal: React.FC<HandoverDetailModalProps> = ({ note, onClose, onUpdate, isSignedIn, createCalendarEvent, spreadsheetId, currentUser, staffList }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editableNote, setEditableNote] = useState<HandoverNote>(note);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calendarStatus, setCalendarStatus] = useState<Record<number, CalendarStatus>>({});
  const [processorName, setProcessorName] = useState('');
  const [processingDetails, setProcessingDetails] = useState('');
  
  const hasUserConfirmed = useMemo(() => {
    if (!currentUser) return false;
    return note.confirmations.some(c => staffList.find(s => s.name === c.confirmedBy)?.email === currentUser.email);
  }, [note, currentUser, staffList]);

  useEffect(() => {
    setEditableNote(note);
    setIsEditing(false);
    setIsSubmitting(false);
    setCalendarStatus({});
    setProcessorName('');
    setProcessingDetails('');
  }, [note]);
  
  const handleAsyncUpdate = async (updatedNote: HandoverNote) => {
    setIsSubmitting(true);
    try {
        await updateHandoverNote(spreadsheetId, updatedNote);
        onUpdate(updatedNote); // Update parent state
    } catch(e) {
        alert("更新に失敗しました: " + (e instanceof Error ? e.message : String(e)));
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleSaveEdit = () => {
    handleAsyncUpdate(editableNote);
    setIsEditing(false);
  };
  
  const handleCancelEdit = () => {
    setEditableNote(note);
    setIsEditing(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setEditableNote(prev => ({
      ...prev,
      [name]: name === 'desiredDateTime' ? value.split('\n').map(s => s.trim()).filter(Boolean) : value,
    }));
  };

  const handleConfirm = () => {
    if (!currentUser) {
        alert("ログイン情報が見つかりません。");
        return;
    }
    const userInStaffList = staffList.find(staff => staff.email === currentUser.email);
    if (!userInStaffList) {
        alert("あなたのメールアドレスがスタッフ一覧に登録されていません。管理者に連絡して登録してもらってください。");
        return;
    }

    const newConfirmation: Confirmation = {
      confirmedBy: userInStaffList.name,
      confirmedAt: new Date().toISOString(),
    };
    
    if (hasUserConfirmed) {
      alert("すでにあなたはこの申し送りを押印（確認）済みです。");
      return;
    }

    const updatedNote = {
      ...note,
      confirmations: [...note.confirmations, newConfirmation],
    };
    handleAsyncUpdate(updatedNote);
  };

  const handleSaveProcess = (e: React.FormEvent) => {
    e.preventDefault();
    if (processorName.trim() === '' || processingDetails.trim() === '') {
      alert('担当者名と処理内容の両方を入力してください。');
      return;
    }
    const updatedNote = {
      ...note,
      processedAt: new Date().toISOString(),
      processedBy: processorName.trim(),
      processingDetails: processingDetails.trim(),
    };
    handleAsyncUpdate(updatedNote);
  };

  const handleAddToCalendar = async (index: number, dateTime: string) => {
    setCalendarStatus(prev => ({ ...prev, [index]: 'loading' }));
    try {
      await createCalendarEvent(note, dateTime);
      setCalendarStatus(prev => ({ ...prev, [index]: 'success' }));
    } catch (err) {
      console.error(err);
      setCalendarStatus(prev => ({ ...prev, [index]: 'error' }));
      alert("カレンダーへの登録に失敗しました。Googleにサインインしているか確認してください。");
    }
  };
  
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  const getUrgencyClass = (urgency: '高' | '中' | '低') => {
    switch (urgency) {
      case '高': return 'bg-red-100 text-red-800 border-red-300';
      case '中': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-blue-100 text-blue-800 border-blue-300';
    }
  };

  const renderReadView = () => (
    <div className="space-y-6">
        <div className="space-y-3 text-base">
            <DataItem label="申し送り内容" value={note.content} multiline={true} />
            <DataItem label="受付状況" value={note.receptionStatus} />
            <DataItem label="申し送り元" value={`${note.source} (${note.sourceDetails})`} />
            <DataItem label="緊急度">
              <span className={`px-3 py-1 text-sm font-semibold rounded-full border ${getUrgencyClass(note.urgency)}`}>
                {note.urgency}
              </span>
            </DataItem>
            <DataItem label="追加業務の有無" value={note.additionalTask} />
             <DataItem label="希望日時">
              {note.desiredDateTime && note.desiredDateTime.length > 0 ? (
                <ul className="space-y-2">
                  {note.desiredDateTime.map((dateTime, index) => (
                    <CalendarButton 
                      key={index}
                      dateTime={dateTime}
                      status={calendarStatus[index] || 'idle'}
                      isSignedIn={isSignedIn}
                      onClick={() => handleAddToCalendar(index, dateTime)}
                    />
                  ))}
                </ul>
              ) : (<span>指定なし</span>)}
            </DataItem>
            <DataItem label="受付者" value={note.staffName} />
            <DataItem label="その他特記事項" value={note.notes} multiline={true} />
            <DataItem label="作成日時" value={formatDate(note.createdAt)} />
        </div>
        
        <div className="border-t border-slate-200 pt-4">
          <h3 className="font-semibold text-slate-800 flex items-center mb-3"><UsersIcon />確認情報</h3>
          {note.confirmations.length > 0 ? (
            <ul className="space-y-2 mb-4 pl-6">
              {note.confirmations.map((c, i) => (
                <li key={i} className="text-sm text-slate-700">
                  <strong>{c.confirmedBy}</strong> - {formatDate(c.confirmedAt)}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500 mb-4 pl-6">まだ確認されていません。</p>
          )}

          {!note.processedAt && !hasUserConfirmed && (
              <button onClick={handleConfirm} className="inline-flex items-center justify-center px-6 py-2.5 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400" disabled={isSubmitting}>
                  <StampIcon />
                  {isSubmitting ? '押印中...' : '押印する'}
              </button>
          )}
        </div>
        
        {(note.confirmations.length > 0 || note.processedAt) && (
            <div className="border-t border-slate-200 pt-4">
                {!note.processedAt ? (
                    <form onSubmit={handleSaveProcess} className="space-y-4 p-4 bg-slate-50 border rounded-lg">
                        <h3 className="font-semibold text-slate-800">処理内容の記録</h3>
                        <div>
                            <label htmlFor="processorName" className="block text-sm font-medium text-slate-600 mb-1">処理担当者名</label>
                            <input id="processorName" type="text" value={processorName} onChange={e => setProcessorName(e.target.value)} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" required disabled={isSubmitting}/>
                        </div>
                        <div>
                            <label htmlFor="processingDetails" className="block text-sm font-medium text-slate-600 mb-1">処理内容・結果</label>
                            <textarea id="processingDetails" value={processingDetails} onChange={e => setProcessingDetails(e.target.value)} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" rows={3} required disabled={isSubmitting}></textarea>
                        </div>
                        <button type="submit" className="inline-flex items-center justify-center px-6 py-2.5 border border-transparent text-base font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-400" disabled={isSubmitting || !processorName.trim() || !processingDetails.trim()}><SaveIcon />{isSubmitting ? '保存中...' : '処理内容を保存'}</button>
                    </form>
                ) : (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                        <h3 className="font-semibold text-green-800 flex items-center"><ProcessedIcon />処理済み情報</h3>
                        <p className="mt-1 ml-6 text-slate-700"><strong>処理担当者:</strong> {note.processedBy}</p>
                        <p className="mt-1 ml-6 text-slate-700"><strong>処理日時:</strong> {formatDate(note.processedAt)}</p>
                        <p className="mt-1 ml-6 text-slate-700 whitespace-pre-wrap"><strong>処理内容:</strong> {note.processingDetails}</p>
                    </div>
                )}
            </div>
        )}
    </div>
  );
  
  const renderEditView = () => (
    <div className="space-y-4">
      <EditableDataItem label="利用者名">
        <input type="text" name="userName" value={editableNote.userName} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500"/>
      </EditableDataItem>
      <EditableDataItem label="申し送り内容">
        <textarea name="content" value={editableNote.content} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" rows={3}></textarea>
      </EditableDataItem>
      <EditableDataItem label="受付状況">
        <select name="receptionStatus" value={editableNote.receptionStatus} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 bg-white">
          <option value="電話">電話</option><option value="ケア中">ケア中</option><option value="担当者会議">担当者会議</option><option value="事務所来訪">事務所来訪</option><option value="その他">その他</option>
        </select>
      </EditableDataItem>
      <EditableDataItem label="申し送り元">
        <select name="source" value={editableNote.source} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 bg-white">
          <option value="家族">家族</option><option value="本人">本人</option><option value="ケアマネ">ケアマネ</option><option value="医療機関">医療機関</option><option value="その他">その他</option>
        </select>
      </EditableDataItem>
      <EditableDataItem label="申し送り元詳細">
        <input type="text" name="sourceDetails" value={editableNote.sourceDetails} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" />
      </EditableDataItem>
      <EditableDataItem label="緊急度">
        <select name="urgency" value={editableNote.urgency} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 bg-white">
          <option value="高">高</option><option value="中">中</option><option value="低">低</option>
        </select>
      </EditableDataItem>
      <EditableDataItem label="追加業務の有無">
        <select name="additionalTask" value={editableNote.additionalTask} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 bg-white">
          <option value="あり">あり</option><option value="なし">なし</option>
        </select>
      </EditableDataItem>
      <EditableDataItem label="希望日時">
        <textarea name="desiredDateTime" value={editableNote.desiredDateTime.join('\n')} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" rows={3} placeholder="複数の日時を改行して入力"></textarea>
      </EditableDataItem>
      <EditableDataItem label="受付者">
        <input type="text" name="staffName" value={editableNote.staffName} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" />
      </EditableDataItem>
      <EditableDataItem label="その他特記事項">
        <textarea name="notes" value={editableNote.notes} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500" rows={2}></textarea>
      </EditableDataItem>
    </div>
  );

  return (
    <div 
        className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-40 p-4" 
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
    >
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <header className="flex justify-between items-center p-4 border-b border-slate-200">
            <h2 id="modal-title" className="text-xl font-bold text-teal-700">{note.userName} 様の申し送り</h2>
            <div className="flex items-center space-x-2">
                {!note.processedAt && (isEditing ? (
                  <>
                    <button onClick={handleCancelEdit} className="px-3 py-1.5 rounded-md text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200" disabled={isSubmitting}>キャンセル</button>
                    <button onClick={handleSaveEdit} className="flex items-center px-3 py-1.5 border border-transparent rounded-md text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-400" disabled={isSubmitting}><SaveIcon />{isSubmitting ? '保存中...' : '保存'}</button>
                  </>
                ) : (
                  <button onClick={() => setIsEditing(true)} className="flex items-center px-3 py-1.5 border border-slate-300 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100" disabled={isSubmitting}><EditIcon />編集</button>
                ))}
                <button onClick={onClose} className="p-2 rounded-full text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500" disabled={isSubmitting}>
                    <CloseIcon />
                    <span className="sr-only">閉じる</span>
                </button>
            </div>
        </header>

        <main className="p-6 overflow-y-auto">
          {isEditing ? renderEditView() : renderReadView()}
        </main>
      </div>
    </div>
  );
};

const DataItem: React.FC<{ label: string; value?: string; multiline?: boolean; children?: React.ReactNode }> = ({ label, value, multiline = false, children }) => (
  <div className="grid grid-cols-3 gap-4 items-start">
    <dt className="font-medium text-slate-500">{label}</dt>
    <dd className={`col-span-2 text-slate-800 ${multiline ? 'whitespace-pre-wrap' : ''}`}>
      {children || value}
    </dd>
  </div>
);

const EditableDataItem: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (
  <div className="grid grid-cols-3 gap-4 items-center">
    <dt className="font-medium text-slate-500">{label}</dt>
    <dd className="col-span-2 text-slate-800">
      {children}
    </dd>
  </div>
);

interface CalendarButtonProps {
    dateTime: string;
    status: CalendarStatus;
    isSignedIn: boolean;
    onClick: () => void;
}

const CalendarButton: React.FC<CalendarButtonProps> = ({ dateTime, status, isSignedIn, onClick }) => {
    
    const formatDisplayDate = (dateString: string) => {
        if (!dateString) return '日付情報なし';
        try {
            const parsableDateString = dateString.substring(0, 10).replace(/-/g, '/') + dateString.substring(10);
            return new Date(parsableDateString).toLocaleString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', weekday: 'short' });
        } catch(e) { return dateString; }
    };

    const getButtonContent = () => {
        switch (status) {
            case 'loading': return <>作成中...</>;
            case 'success': return <><CalendarCheckIcon />カレンダーに作成済</>;
            case 'error': return <>再試行</>;
            case 'idle': default: return <><CalendarIcon />カレンダーに追加</>;
        }
    };
    
    const getButtonClass = () => {
         switch (status) {
            case 'success': return 'bg-green-600 text-white cursor-default';
            case 'error': return 'bg-red-600 text-white hover:bg-red-700';
            case 'loading': return 'bg-slate-500 text-white cursor-wait';
            case 'idle': default:
                return isSignedIn ? 'bg-teal-600 text-white hover:bg-teal-700' : 'bg-slate-400 text-white cursor-not-allowed';
        }
    }

    return (
        <li className="flex items-center justify-between p-2 bg-slate-100 rounded-md">
            <span className="font-medium text-slate-700">{formatDisplayDate(dateTime)}</span>
            <button
                onClick={onClick}
                disabled={!isSignedIn || status === 'loading' || status === 'success'}
                title={!isSignedIn ? 'Googleにサインインしてください' : ''}
                className={`inline-flex items-center px-3 py-1 text-xs font-semibold rounded-md transition-all duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-offset-1 ${getButtonClass()}`}
            >
                {getButtonContent()}
            </button>
        </li>
    );
};

export default HandoverDetailModal;