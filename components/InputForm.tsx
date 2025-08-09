import React from 'react';
import { ProcessIcon, MicrophoneIcon } from './icons';

interface InputFormProps {
  rawText: string;
  setRawText: (text: string) => void;
  staffName: string;
  setStaffName: (name: string) => void;
  onProcess: () => void;
  isLoading: boolean;
  isListening: boolean;
  onMicClick: () => void;
  isMicSupported: boolean;
}

const InputForm: React.FC<InputFormProps> = ({ 
    rawText, setRawText, 
    staffName, setStaffName, 
    onProcess, isLoading,
    isListening, onMicClick, isMicSupported
}) => {
  return (
    <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200 h-full flex flex-col">
      <div className="flex-grow">
        <h2 className="text-xl font-semibold mb-4 text-slate-700">1. 申し送り内容の入力</h2>
        <p className="text-slate-500 mb-4 text-sm">電話や口頭で受けた申し送り内容と入力者名を入力してください。音声入力も利用できます。</p>
        
        <div className="mb-4">
          <label htmlFor="staffName" className="block text-sm font-medium text-slate-700 mb-1">入力者名</label>
          <input
            type="text"
            id="staffName"
            name="staffName"
            value={staffName}
            onChange={(e) => setStaffName(e.target.value)}
            placeholder="例：山田"
            className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-shadow duration-200"
            aria-required="true"
          />
        </div>

        <div>
            <div className="flex justify-between items-center mb-1">
              <label htmlFor="rawText" className="block text-sm font-medium text-slate-700">申し送り内容</label>
              {isMicSupported && (
                 <button 
                    onClick={onMicClick}
                    disabled={isLoading}
                    className={`flex items-center px-3 py-1.5 rounded-md text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 ${
                        isListening 
                        ? 'bg-red-600 text-white animate-pulse' 
                        : 'bg-white text-slate-600 border border-slate-300 hover:bg-slate-100'
                    }`}
                    aria-label={isListening ? '音声入力を停止' : '音声入力を開始'}
                >
                    <MicrophoneIcon />
                    <span className="ml-1.5">{isListening ? '録音中...' : '音声入力'}</span>
                 </button>
              )}
            </div>
            <textarea
                id="rawText"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="例：田中さんの件で、明日の訪問時に血圧測定を追加してください。息子さんから電話でお聞きしました"
                className="w-full p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-shadow duration-200 resize-none text-base"
                rows={10}
                aria-required="true"
                disabled={isLoading}
            />
        </div>
      </div>

      <button
        onClick={onProcess}
        disabled={isLoading || !rawText.trim() || !staffName.trim()}
        className="mt-4 w-full flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-400 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors duration-200"
      >
        {isLoading ? (
          <>
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            処理中...
          </>
        ) : (
          <>
            <ProcessIcon />
            AIで整理する
          </>
        )}
      </button>
    </div>
  );
};

export default InputForm;