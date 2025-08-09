import React from 'react';
import { SettingsIcon, WarningIcon } from './icons';

interface PreSignInCheckProps {
  onGoToSettings: () => void;
}

const PreSignInCheck: React.FC<PreSignInCheckProps> = ({ onGoToSettings }) => {
  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="max-w-2xl mx-auto text-center p-10 bg-white shadow-xl rounded-2xl border border-slate-200">
        <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-yellow-100 mb-6">
            <WarningIcon />
        </div>
        <h2 className="text-2xl font-bold text-slate-800">初期設定が必要です</h2>
        <p className="mt-4 text-slate-600">
          このアプリケーションをご利用いただくには、最初にGoogleサービスとの連携設定が必要です。
        </p>
        <p className="mt-2 text-sm text-slate-500">
          管理者の方は、下のボタンから設定ページに進み、必要な情報を入力してください。
          管理者でない場合は、担当者に設定を依頼してください。
        </p>
        <div className="mt-8">
          <button
            onClick={onGoToSettings}
            className="inline-flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 transition-colors duration-200"
          >
            <SettingsIcon />
            <span className="ml-3">設定ページへ進む</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PreSignInCheck;