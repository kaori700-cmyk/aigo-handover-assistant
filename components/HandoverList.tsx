import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { getHandoverNotes, updateHandoverNote, getStaffList } from '../services/sheetService';
import { HandoverNote, Confirmation, UnsavedHandoverNote, StaffMember, UserProfile } from '../types';
import HandoverDetailModal from './HandoverDetailModal';
import { NoteIcon, ClockIcon, StampIcon, ProcessedIcon, UsersIcon, InfoIcon } from './icons';

type SortOrder = 'date-desc' | 'date-asc' | 'date-asc-processed-last' | 'urgency';

interface HandoverListProps {
  isSignedIn: boolean;
  createCalendarEvent: (note: UnsavedHandoverNote | HandoverNote, dateTime: string) => Promise<any>;
  spreadsheetId: string;
  currentUser: UserProfile | null;
}

const HandoverList: React.FC<HandoverListProps> = ({ isSignedIn, createCalendarEvent, spreadsheetId, currentUser }) => {
  const [notes, setNotes] = useState<HandoverNote[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedNote, setSelectedNote] = useState<HandoverNote | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>('date-desc');
  const [isSubmitting, setIsSubmitting] = useState(false);


  const loadData = useCallback(async () => {
    if (!spreadsheetId) return;
    setIsLoading(true);
    setError(null);
    try {
      const [fetchedNotes, fetchedStaff] = await Promise.all([
        getHandoverNotes(spreadsheetId),
        getStaffList(spreadsheetId)
      ]);
      setNotes(fetchedNotes);
      setStaffList(fetchedStaff);
    } catch (e) {
      setError(e instanceof Error ? e.message : '不明なエラーが発生しました。');
    } finally {
      setIsLoading(false);
    }
  }, [spreadsheetId]);

  useEffect(() => {
    if (isSignedIn) {
        loadData();
    }
  }, [isSignedIn, loadData]);
  
  const handleConfirmInline = async (noteId: string) => {
    if (!currentUser) {
        alert("ログイン情報が見つかりません。");
        return;
    }

    const userInStaffList = staffList.find(staff => staff.email === currentUser.email);
    if (!userInStaffList) {
        alert("あなたのメールアドレスがスタッフ一覧に登録されていません。管理者に連絡して登録してもらってください。");
        return;
    }
    
    setIsSubmitting(true);
    const noteToUpdate = notes.find(n => n.id === noteId);
    if (noteToUpdate) {
      const newConfirmation: Confirmation = {
        confirmedBy: userInStaffList.name,
        confirmedAt: new Date().toISOString(),
      };
      
      // Avoid duplicate confirmations by the same person
      if (noteToUpdate.confirmations.some(c => c.confirmedBy === userInStaffList.name)) {
        alert("すでにあなたはこの申し送りを押印（確認）済みです。");
        setIsSubmitting(false);
        return;
      }

      const updatedNote: HandoverNote = {
        ...noteToUpdate,
        confirmations: [...noteToUpdate.confirmations, newConfirmation],
      };
      
      try {
        await updateHandoverNote(spreadsheetId, updatedNote);
        const updatedNotes = notes.map(n => n.id === noteId ? updatedNote : n);
        setNotes(updatedNotes);
      } catch (e) {
        alert("更新に失敗しました: " + (e instanceof Error ? e.message : String(e)));
      }
    }
    setIsSubmitting(false);
  };

  const sortedNotes = useMemo(() => {
    const urgencyMap = { '高': 3, '中': 2, '低': 1 };
    const tempNotes = [...notes]; 

    switch (sortOrder) {
      case 'date-asc':
        return tempNotes.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      case 'date-asc-processed-last':
        return tempNotes.sort((a, b) => {
          const aIsProcessed = !!a.processedAt;
          const bIsProcessed = !!b.processedAt;
          if (aIsProcessed !== bIsProcessed) {
            return aIsProcessed ? 1 : -1;
          }
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        });

      case 'urgency':
        return tempNotes.sort((a, b) => {
          const urgencyA = urgencyMap[a.urgency];
          const urgencyB = urgencyMap[b.urgency];
          if (urgencyA !== urgencyB) {
            return urgencyB - urgencyA;
          }
          const aIsProcessed = !!a.processedAt;
          const bIsProcessed = !!b.processedAt;
          if (aIsProcessed !== bIsProcessed) {
            return aIsProcessed ? 1 : -1;
          }
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

      case 'date-desc':
      default:
        return tempNotes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }, [notes, sortOrder]);

  const handleUpdateNoteInList = (updatedNote: HandoverNote) => {
    const updatedNotes = notes.map(n => n.id === updatedNote.id ? updatedNote : n);
    setNotes(updatedNotes);
    if (selectedNote && selectedNote.id === updatedNote.id) {
        setSelectedNote(updatedNote);
    }
  };


  const handleCloseModal = () => {
    setSelectedNote(null);
  };

  const getStatus = (note: HandoverNote): { text: string; icon: React.ReactNode; color: string } => {
    if (note.processedAt) {
      return { text: '処理済', icon: <ProcessedIcon />, color: 'text-green-600' };
    }
    if (note.confirmations.length > 0) {
      return { text: '確認済', icon: <StampIcon />, color: 'text-blue-600' };
    }
    return { text: '要確認', icon: <ClockIcon />, color: 'text-yellow-600' };
  };

  const getUrgencyClass = (urgency: '高' | '中' | '低') => {
    switch (urgency) {
      case '高': return 'bg-red-100 text-red-800';
      case '中': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('ja-JP', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };
  
  if (isLoading) {
    return (
        <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
            <p className="ml-4 text-slate-600">スプレッドシートからデータを読み込んでいます...</p>
        </div>
    );
  }

  if (error) {
     return (
        <div className="text-center p-10 bg-red-50 border border-red-200 rounded-lg max-w-2xl mx-auto mt-10">
            <h2 className="text-xl font-semibold text-red-800">データ取得エラー</h2>
            <p className="mt-2 text-red-700">{error}</p>
            <button onClick={loadData} className="mt-4 px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700">再試行</button>
        </div>
      )
  }
  
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-6 gap-4">
            <h2 className="text-2xl font-bold text-slate-700">申し送り一覧</h2>
            {notes.length > 0 && (
              <div className="flex items-center space-x-2 self-end sm:self-center">
                  <label htmlFor="sort-order" className="text-sm font-medium text-slate-600 shrink-0">並び順:</label>
                  <select
                    id="sort-order"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                    className="bg-white border border-slate-300 rounded-md shadow-sm pl-3 pr-8 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-teal-500 focus:border-teal-500"
                  >
                    <option value="date-desc">新着順</option>
                    <option value="date-asc">日付昇順</option>
                    <option value="date-asc-processed-last">日付昇順 (処理済みを後)</option>
                    <option value="urgency">緊急度順 (未処理を上)</option>
                  </select>
              </div>
            )}
        </div>
        {sortedNotes.length === 0 ? (
            <div className="text-center py-16 px-6 bg-white rounded-lg shadow-md">
                <NoteIcon />
                <p className="mt-4 text-lg text-slate-500">保存された申し送りはありません。</p>
                <p className="text-sm text-slate-400">「新規作成」画面から最初の申し送りを作成しましょう。</p>
            </div>
        ) : (
            <div className="space-y-4">
                {sortedNotes.map(note => {
                    const status = getStatus(note);
                    const isProcessed = !!note.processedAt;
                    const hasUserConfirmed = currentUser && note.confirmations.some(c => staffList.find(s => s.name === c.confirmedBy)?.email === currentUser.email);

                    return (
                        <div key={note.id} className="bg-white p-4 rounded-lg shadow-md transition-all duration-200 flex flex-col space-y-3">
                            <div
                                onClick={() => setSelectedNote(note)}
                                className="cursor-pointer group"
                                aria-label={`${note.userName}様の申し送り詳細を開く`}
                            >
                                <div className="flex flex-col sm:flex-row justify-between sm:items-start">
                                    <div className="flex-grow">
                                        <div className="flex items-center space-x-3 mb-2">
                                            <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${getUrgencyClass(note.urgency)}`}>{note.urgency}</span>
                                            <h3 className="text-lg font-bold text-slate-800 group-hover:text-teal-600">{note.userName} 様</h3>
                                        </div>
                                        <p className="text-slate-600 truncate">{note.content}</p>
                                    </div>
                                    <div className="flex-shrink-0 mt-3 sm:mt-0 sm:ml-4 text-right">
                                        <span className="text-xs text-slate-500">{formatDate(note.createdAt)}</span>
                                        <div className={`mt-2 flex items-center justify-end text-sm font-semibold ${status.color}`}>
                                          {status.icon}
                                          <span className="ml-1.5">{status.text}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="pt-3 border-t border-slate-100 space-y-2">
                               {note.confirmations.length > 0 && !isProcessed && (
                                  <div className="flex items-center text-xs text-slate-600">
                                      <UsersIcon />
                                      <span>確認者: {note.confirmations.map(c => c.confirmedBy).join(', ')}</span>
                                  </div>
                                )}
                                {isProcessed && (
                                    <>
                                     <div className="flex items-center text-xs text-slate-600">
                                          <UsersIcon />
                                          <span>確認者: {note.confirmations.map(c => c.confirmedBy).join(', ') || 'N/A'}</span>
                                      </div>
                                      <div className="flex items-start text-xs text-slate-600">
                                          <InfoIcon />
                                          <span>処理者: {note.processedBy} ({note.processingDetails?.substring(0, 50) + (note.processingDetails && note.processingDetails.length > 50 ? '...' : '')})</span>
                                      </div>
                                    </>
                                )}
                                {!isProcessed && !hasUserConfirmed && (
                                    <div className="text-right">
                                        <button onClick={() => handleConfirmInline(note.id)} disabled={isSubmitting} className="inline-flex items-center px-3 py-1 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:bg-slate-400">
                                            <StampIcon />
                                            {isSubmitting ? '押印中...' : '押印する'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        )}
        {selectedNote && (
            <HandoverDetailModal
                note={selectedNote}
                onClose={handleCloseModal}
                onUpdate={handleUpdateNoteInList}
                isSignedIn={isSignedIn}
                createCalendarEvent={createCalendarEvent}
                spreadsheetId={spreadsheetId}
                currentUser={currentUser}
                staffList={staffList}
            />
        )}
    </div>
  );
};

export default HandoverList;