import React, { useState, useEffect } from 'react';
import { UnsavedHandoverNote, HandoverNote } from '../types';
import { CopyIcon, CheckIcon, OutputIcon, EditIcon, SaveIcon, SaveToListIcon, CalendarIcon, CalendarCheckIcon } from './icons';

type CalendarStatus = 'idle' | 'loading' | 'success' | 'error';

interface OutputDisplayProps {
  note: UnsavedHandoverNote | null;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  onUpdate: (updatedNote: UnsavedHandoverNote) => void;
  onSave: () => void;
  isSignedIn: boolean;
  createCalendarEvent: (note: UnsavedHandoverNote | HandoverNote, dateTime: string) => Promise<any>;
}

const OutputDisplay: React.FC<OutputDisplayProps> = ({ note, isLoading, isSaving, error, onUpdate, onSave, isSignedIn, createCalendarEvent }) => {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editableNote, setEditableNote] = useState<UnsavedHandoverNote | null>(null);
  const [calendarStatus, setCalendarStatus] = useState<Record<number, CalendarStatus>>({});


  useEffect(() => {
    setEditableNote(note);
    if (note) {
        setIsEditing(false);
        setCalendarStatus({});
    }
  }, [note]);

  const formatNoteForCopy = (noteToFormat: UnsavedHandoverNote | null): string => {
    if (!noteToFormat) return '';
    const desiredDateTimeText = Array.isArray(noteToFormat.desiredDateTime) && noteToFormat.desiredDateTime.length > 0
        ? noteToFormat.desiredDateTime.join(', ')
        : '指定なし';
    return `【利用者名】： ${noteToFormat.userName}\n【申し送り内容】： ${noteToFormat.content}\n【受付状況】： ${noteToFormat.receptionStatus}\n【申し送り元】： ${noteToFormat.source} (${noteToFormat.sourceDetails})\n【緊急度】： ${noteToFormat.urgency}\n【追加業務の有無】： ${noteToFormat.additionalTask}\n【希望日時】： ${desiredDateTimeText}\n【受付者】： ${noteToFormat.staffName}\n【その他特記事項】： ${noteToFormat.notes}`;
  };
  
  const handleCopy = () => {
    const noteToCopy = isEditing ? editableNote : note;
    if (!noteToCopy) return;
    const textToCopy = formatNoteForCopy(noteToCopy);
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
  };

  useEffect(() => {
    if (copied) {
      const timer = setTimeout(() => setCopied(false), 2000);
      return () => clearTimeout(timer);
    }
  }, [copied]);
  
  const handleEditToggle = () => {
    if (isEditing && editableNote) {
      onUpdate(editableNote);
    }
    setIsEditing(!isEditing);
    setCopied(false);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    if (!editableNote) return;
    const { name, value } = e.target;
     setEditableNote({
      ...editableNote,
      [name]: name === 'desiredDateTime' ? value.split('\n').map(s => s.trim()).filter(Boolean) : value,
    });
  };

  const getUrgencyClass = (urgency: '高' | '中' | '低') => {
    switch (urgency) {
      case '高': return 'bg-red-100 text-red-800 border-red-300';
      case '中': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case '低': return 'bg-blue-100 text-blue-800 border-blue-300';
      default: return 'bg-slate-100 text-slate-800 border-slate-300';
    }
  };
  
  const handleAddToCalendar = async (index: number, dateTime: string) => {
    if (!note) return;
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

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-slate-500">
          <svg className="animate-spin h-10 w-10 text-teal-500 mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <p className="text-lg">AIが内容を整理しています...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-red-600 bg-red-50 p-6 rounded-lg">
           <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="font-semibold">エラー</p>
          <p className="text-center text-sm">{error}</p>
        </div>
      );
    }
    
    if (!note || !editableNote) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-500">
                <OutputIcon />
                <p className="mt-4 text-lg">整理された申し送り内容がここに表示されます。</p>
            </div>
        );
    }
    
    return (
        <div className="flex flex-col h-full">
            <div className="flex-grow overflow-y-auto pr-2">
                {isEditing ? renderEditView() : renderReadView()}
            </div>
            {!isEditing && (
                 <div className="mt-4 pt-4 border-t border-slate-200">
                    <button
                        onClick={onSave}
                        disabled={isSaving}
                        className="w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-green-600 hover:bg-green-700 disabled:bg-slate-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 transition-colors duration-200"
                    >
                      {isSaving ? (
                        <>
                          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          保存中...
                        </>
                      ) : (
                        <>
                          <SaveToListIcon />
                          申し送り一覧へ保存する
                        </>
                      )}
                    </button>
                </div>
            )}
        </div>
    );
  };
  
  const renderEditView = () => {
    if (!editableNote) return null;
    return (
      <div className="space-y-4">
          <div className="flex justify-between items-center">
               <input
                  type="text"
                  name="userName"
                  value={editableNote.userName}
                  onChange={handleChange}
                  className="text-2xl font-bold text-teal-700 bg-transparent border-b-2 border-teal-500 focus:outline-none w-2/3"
                  aria-label="利用者名"
              />
               <div className="flex space-x-2">
                   <button
                      onClick={handleEditToggle}
                      className="flex items-center px-3 py-1.5 border border-transparent rounded-md text-sm font-medium text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-200"
                    >
                        <SaveIcon />
                        保存
                    </button>
               </div>
          </div>
          <div className="border-t border-slate-200 pt-4 space-y-3 text-base">
              <EditableDataItem label="申し送り内容">
                  <textarea name="content" value={editableNote.content} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500" rows={3}></textarea>
              </EditableDataItem>
              <EditableDataItem label="受付状況">
                  <select name="receptionStatus" value={editableNote.receptionStatus} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white">
                      <option value="電話">電話</option><option value="ケア中">ケア中</option><option value="担当者会議">担当者会議</option><option value="事務所来訪">事務所来訪</option><option value="その他">その他</option>
                  </select>
              </EditableDataItem>
               <EditableDataItem label="申し送り元">
                  <select name="source" value={editableNote.source} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white">
                      <option value="家族">家族</option><option value="本人">本人</option><option value="ケアマネ">ケアマネ</option><option value="医療機関">医療機関</option><option value="その他">その他</option>
                  </select>
              </EditableDataItem>
              <EditableDataItem label="申し送り元詳細">
                   <input type="text" name="sourceDetails" value={editableNote.sourceDetails} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500" />
              </EditableDataItem>
              <EditableDataItem label="緊急度">
                  <select name="urgency" value={editableNote.urgency} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white">
                      <option value="高">高</option><option value="中">中</option><option value="低">低</option>
                  </select>
              </EditableDataItem>
              <EditableDataItem label="追加業務の有無">
                   <select name="additionalTask" value={editableNote.additionalTask} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500 bg-white">
                      <option value="あり">あり</option><option value="なし">なし</option>
                  </select>
              </EditableDataItem>
              <EditableDataItem label="希望日時">
                   <textarea name="desiredDateTime" value={editableNote.desiredDateTime.join('\n')} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500" rows={3} placeholder="複数の日時を改行して入力"></textarea>
              </EditableDataItem>
               <EditableDataItem label="受付者">
                   <input type="text" name="staffName" value={editableNote.staffName} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500" />
              </EditableDataItem>
              <EditableDataItem label="その他特記事項">
                   <textarea name="notes" value={editableNote.notes} onChange={handleChange} className="w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:border-teal-500" rows={2}></textarea>
              </EditableDataItem>
          </div>
      </div>
    );
  };
  
  const renderReadView = () => {
    if (!note) return null;
    return (
        <div className="space-y-4">
            <div className="flex justify-between items-start">
                <div>
                    <h3 className="text-2xl font-bold text-teal-700">{note.userName} 様</h3>
                    <p className="text-slate-500">申し送り事項</p>
                </div>
                <div className="flex items-center space-x-2">
                    <button
                        onClick={handleEditToggle}
                        className="flex items-center px-3 py-1.5 border border-slate-300 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-200"
                    >
                        <EditIcon />
                        編集
                    </button>
                    <button
                        onClick={handleCopy}
                        className="flex items-center px-3 py-1.5 border border-slate-300 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-all duration-200"
                    >
                        {copied ? <CheckIcon /> : <CopyIcon />}
                        {copied ? 'コピーしました' : 'コピー'}
                    </button>
                </div>
            </div>
            <div className="border-t border-slate-200 pt-4 space-y-3 text-base">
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
                        )
                      )}
                    </ul>
                  ) : (
                    <span>指定なし</span>
                  )}
                </DataItem>
                <DataItem label="受付者" value={note.staffName} />
                <DataItem label="その他特記事項" value={note.notes} multiline={true} />
            </div>
        </div>
    );
  }
  
  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200 h-full flex flex-col">
       <h2 className="text-xl font-semibold mb-4 text-slate-700">2. 整理された申し送り内容</h2>
       <div className="bg-slate-50 p-6 rounded-lg flex-grow border border-slate-200 flex flex-col">
          {renderContent()}
       </div>
    </div>
  );
};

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
            case 'loading':
                return <>作成中...</>;
            case 'success':
                return <><CalendarCheckIcon />カレンダーに作成済</>;
            case 'error':
                return <>再試行</>;
            case 'idle':
            default:
                return <><CalendarIcon />カレンダーに追加</>;
        }
    };
    
    const getButtonClass = () => {
         switch (status) {
            case 'success': return 'bg-green-600 text-white cursor-default';
            case 'error': return 'bg-red-600 text-white hover:bg-red-700';
            case 'loading': return 'bg-slate-500 text-white cursor-wait';
            case 'idle':
            default:
                return isSignedIn 
                    ? 'bg-teal-600 text-white hover:bg-teal-700'
                    : 'bg-slate-400 text-white cursor-not-allowed';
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

export default OutputDisplay;