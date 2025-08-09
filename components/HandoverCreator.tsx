import React, { useState, useCallback, useEffect } from 'react';
import { UnsavedHandoverNote, HandoverNote, UserProfile } from '../types';
import { processHandoverNote } from '../services/geminiService';
import InputForm from './InputForm';
import OutputDisplay from './OutputDisplay';
import { saveNewHandoverNote } from '../services/sheetService';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';

interface HandoverCreatorProps {
  onNoteSaved: () => void;
  isSignedIn: boolean;
  createCalendarEvent: (note: UnsavedHandoverNote | HandoverNote, dateTime: string) => Promise<any>;
  spreadsheetId: string;
  currentUser: UserProfile | null;
}

const HandoverCreator: React.FC<HandoverCreatorProps> = ({ onNoteSaved, isSignedIn, createCalendarEvent, spreadsheetId, currentUser }) => {
  const [rawText, setRawText] = useState<string>('田中さんの件で、明日の訪問時に血圧測定を追加してください。もし都合が悪ければ、来週の月曜日の午前10時でも大丈夫だそうです。息子さんから電話でお聞きしました。');
  const [staffName, setStaffName] = useState<string>('');
  const [processedNote, setProcessedNote] = useState<UnsavedHandoverNote | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    if (currentUser) {
      setStaffName(currentUser.name);
    }
  }, [currentUser]);

  const handleTranscript = useCallback((transcript: string) => {
    setRawText(prev => `${prev}${prev.length > 0 ? ' ' : ''}${transcript}`);
  }, []);
  
  const { isListening, start, stop, isSupported } = useSpeechRecognition({ onTranscript: handleTranscript });

  const handleProcess = useCallback(async () => {
    if (!rawText.trim() || !staffName.trim()) {
      setError('入力者名と申し送り内容の両方を入力してください。');
      return;
    }

    setIsLoading(true);
    setError(null);
    setProcessedNote(null);

    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const result = await processHandoverNote(rawText, today, staffName);
      setProcessedNote(result);
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(`エラーが発生しました: ${e.message}`);
      } else {
        setError('不明なエラーが発生しました。');
      }
    } finally {
      setIsLoading(false);
    }
  }, [rawText, staffName]);

  const handleSave = useCallback(async () => {
    if (!processedNote) return;
    setIsSaving(true);
    setError(null);
    try {
      await saveNewHandoverNote(spreadsheetId, processedNote);
      alert('申し送りを保存しました。一覧画面に移動します。');
      onNoteSaved();
    } catch (e) {
       if (e instanceof Error) {
        setError(`保存に失敗しました: ${e.message}`);
      } else {
        setError('不明なエラーにより保存に失敗しました。');
      }
    } finally {
        setIsSaving(false);
    }
  }, [processedNote, onNoteSaved, spreadsheetId]);
  
  const handleUpdate = useCallback((updatedNote: UnsavedHandoverNote) => {
      setProcessedNote(updatedNote);
  }, []);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
        <InputForm
          rawText={rawText}
          setRawText={setRawText}
          staffName={staffName}
          setStaffName={setStaffName}
          onProcess={handleProcess}
          isLoading={isLoading}
          isListening={isListening}
          onMicClick={isListening ? stop : start}
          isMicSupported={isSupported}
        />
        <OutputDisplay
          note={processedNote}
          isLoading={isLoading}
          isSaving={isSaving}
          error={error}
          onUpdate={handleUpdate}
          onSave={handleSave}
          isSignedIn={isSignedIn}
          createCalendarEvent={createCalendarEvent}
        />
      </div>
    </div>
  );
};

export default HandoverCreator;