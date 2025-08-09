import React, { useState, useEffect, useCallback } from 'react';
import HandoverCreator from './components/HandoverCreator';
import HandoverList from './components/HandoverList';
import Settings from './components/Settings';
import StaffManagement from './components/StaffManagement';
import { HeaderIcon, ListIcon, CreateIcon, GoogleIcon, SettingsIcon, UsersIcon } from './components/icons';
import { UnsavedHandoverNote, HandoverNote, StaffMember, UserProfile, AppConfig } from './types';
import PreSignInCheck from './components/PreSignInCheck';

export type View = 'creator' | 'list' | 'settings' | 'staff';

const SCOPES = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile";
const DISCOVERY_DOCS = [
  "https://www.googleapis.com/discovery/v1/apis/calendar/v3/rest",
  "https://sheets.googleapis.com/$discovery/rest?version=v4"
];

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

const App: React.FC = () => {
  const [view, setView] = useState<View>('list');
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [gapiStatus, setGapiStatus] = useState<'idle' | 'loading' | 'loaded' | 'error'>('idle');
  const [gapiError, setGapiError] = useState<string | null>(null);
  
  const [config, setConfig] = useState<AppConfig>({ sheetId: null, apiKey: null, clientId: null });
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);

  const [tokenClient, setTokenClient] = useState<any>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  
  const isConfigComplete = !!(config.sheetId && config.apiKey && config.clientId);

  useEffect(() => {
    // Load config from localStorage on startup
    const storedSheetId = localStorage.getItem('spreadsheetId');
    const storedApiKey = localStorage.getItem('apiKey');
    const storedClientId = localStorage.getItem('clientId');
    const initialConfig = {
        sheetId: storedSheetId,
        apiKey: storedApiKey,
        clientId: storedClientId,
    };
    setConfig(initialConfig);
  }, []);

  // Effect for GAPI and GSI initialization
  useEffect(() => {
    if (!isConfigComplete || gapiStatus !== 'idle') return;

    const GOOGLE_API_KEY = config.apiKey;
    const GOOGLE_CLIENT_ID = config.clientId;

    const initClients = () => {
      setGapiStatus('loading');
      setGapiError(null);

      // Callback after gapi.client is loaded
      const gapiLoadCallback = () => {
        // 1. Initialize GAPI client for API calls
        window.gapi.client.init({
          apiKey: GOOGLE_API_KEY!,
          discoveryDocs: DISCOVERY_DOCS,
        })
        .then(() => {
          // 2. Initialize GSI token client for authentication
          try {
            const client = window.google.accounts.oauth2.initTokenClient({
              client_id: GOOGLE_CLIENT_ID!,
              scope: SCOPES,
              callback: (tokenResponse: any) => {
                if (tokenResponse.error) {
                  throw new Error(tokenResponse.error);
                }
                setAccessToken(tokenResponse.access_token);
                window.gapi.client.setToken(tokenResponse);
                setIsSignedIn(true);
                // Fetch user profile
                fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { 'Authorization': `Bearer ${tokenResponse.access_token}` }
                })
                .then(res => res.json())
                .then(profile => {
                  setCurrentUser({
                    name: profile.name,
                    email: profile.email,
                  });
                });
              },
              error_callback: (error: any) => {
                console.error('GSI Error:', error);
                let userMessage = `サインイン中にエラーが発生しました。`;
                if (error.type === 'popup_closed_by_user') {
                  userMessage = 'サインインがキャンセルされました。';
                } else if (error.type === 'popup_failed_to_open') {
                  userMessage = 'ポップアップがブロックされました。ブラウザの設定を確認してください。';
                } else if (error.details?.includes('invalid_client')) {
                  userMessage = 'クライアントIDが無効です。設定を確認してください。';
                } else if (error.details?.includes('redirect_uri_mismatch')) {
                  userMessage = 'URLがGoogle Cloudで承認されていません。管理者に連絡してください。';
                }
                setGapiError(userMessage);
                setGapiStatus('error');
              }
            });
            setTokenClient(() => client);
            setGapiStatus('loaded');
          } catch (err: any) {
            console.error("Error initializing GSI client:", err);
            const userMessage = `Googleサインインクライアントの初期化に失敗しました。アプリケーションの管理者に連絡してください。`;
            setGapiError(userMessage);
            setGapiStatus('error');
          }
        })
        .catch((err: any) => {
          console.error("Error initializing GAPI client:", err);
          const detail = err.result?.error?.message || err.details || err.message || '不明なエラー';
          const userMessage = `Google APIクライアントの初期化に失敗しました。APIキーが正しいか確認してください。\n詳細: ${detail}`;
          setGapiError(userMessage);
          setGapiStatus('error');
        });
      };

      if (window.gapi && window.gapi.load) {
        window.gapi.load('client', gapiLoadCallback);
      } else {
        setTimeout(() => { // Fallback
          if (window.gapi && window.gapi.load) {
            window.gapi.load('client', gapiLoadCallback);
          } else {
            setGapiError("GoogleのAPIスクリプトの読み込みに失敗しました。ページを再読み込みしてください。");
            setGapiStatus('error');
          }
        }, 500);
      }
    };
    
    initClients();
  }, [isConfigComplete, gapiStatus, config.apiKey, config.clientId]);

  const handleSignIn = () => tokenClient?.requestAccessToken({ prompt: '' });

  const handleSignOut = () => {
    if (accessToken) {
        window.google.accounts.oauth2.revoke(accessToken, () => {
            console.log('Token revoked.');
        });
    }
    window.gapi.client.setToken(null);
    setAccessToken(null);
    setIsSignedIn(false);
    setCurrentUser(null);
    setView('list');
  }
  
  const handleSaveSettings = (newConfig: AppConfig) => {
    if(newConfig.sheetId) localStorage.setItem('spreadsheetId', newConfig.sheetId);
    if(newConfig.apiKey) localStorage.setItem('apiKey', newConfig.apiKey);
    if(newConfig.clientId) localStorage.setItem('clientId', newConfig.clientId);
    
    setConfig(newConfig);

    // Reset GAPI state to force re-initialization with new credentials
    setGapiStatus('idle');
    setTokenClient(null);
    setAccessToken(null);
    setIsSignedIn(false);
    setCurrentUser(null);

    alert('設定を保存しました。');
    setView('list');
  };

  const createCalendarEvent = useCallback(async (note: UnsavedHandoverNote | HandoverNote, dateTime: string) => {
    if (!isSignedIn) {
      throw new Error("Googleアカウントにサインインしていません。");
    }
    const event = {
      summary: `【申し送り】${note.userName}様`,
      description: `緊急度: ${note.urgency}\n受付者: ${note.staffName}\n\n[内容]\n${note.content}\n\n[その他特記事項]\n${note.notes}`,
      start: {
        dateTime: new Date(dateTime.replace(' ', 'T')).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      end: {
        dateTime: new Date(new Date(dateTime.replace(' ', 'T')).getTime() + 60 * 60 * 1000).toISOString(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
    };

    try {
      const response = await window.gapi.client.calendar.events.insert({
        'calendarId': 'primary',
        'resource': event,
      });
      return response;
    } catch (err) {
      console.error("Error creating calendar event:", err);
      throw new Error("カレンダーイベントの作成に失敗しました。");
    }
  }, [isSignedIn]);
  
  const renderContent = () => {
    if (!isConfigComplete) {
        if (view === 'settings') {
             return <Settings onSave={handleSaveSettings} initialConfig={config} />
        }
        return <PreSignInCheck onGoToSettings={() => setView('settings')} />;
    }
    
    // Allow access to settings page even if config is complete
    if (view === 'settings') {
        return <Settings onSave={handleSaveSettings} initialConfig={config} />
    }

    if (gapiStatus === 'loading') {
      return (
        <div className="flex justify-center items-center h-[calc(100vh-200px)]">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-teal-600"></div>
           <p className="ml-4 text-slate-600">Googleサービスを初期化しています...</p>
        </div>
      );
    }
    
    if (gapiStatus === 'error') {
        return (
             <div className="text-center p-10 bg-red-50 border border-red-200 rounded-lg max-w-2xl mx-auto mt-10">
                <h2 className="text-xl font-semibold text-red-800">アプリケーション エラー</h2>
                <p className="mt-2 text-red-700 whitespace-pre-wrap">{gapiError || '不明な初期化エラーが発生しました。'}</p>
                 <button onClick={() => setView('settings')} className="mt-6 px-5 py-2.5 bg-red-600 text-white rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500">
                    設定を確認する
                </button>
            </div>
        )
    }

    if (gapiStatus !== 'loaded' || !tokenClient) {
        return (
            <div className="flex justify-center items-center h-[calc(100vh-200px)]">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-teal-600"></div>
              <p className="ml-4 text-slate-600">認証の準備をしています...</p>
            </div>
        );
    }

    if (!isSignedIn) {
      return (
        <div className="text-center p-10 bg-white shadow-lg rounded-lg max-w-lg mx-auto mt-10">
          <h2 className="text-2xl font-bold text-slate-800">ようこそ！</h2>
          <p className="mt-4 text-slate-600">
            申し送り情報をチームで共有するために、Googleアカウントでサインインしてください。
          </p>
          <div className="mt-8">
            <AuthButton isSignedIn={false} onSignIn={handleSignIn} onSignOut={() => {}} isLarge={true} />
          </div>
        </div>
      );
    }
    
    // Config is complete and user is signed in, sheetId must exist.
    const spreadsheetId = config.sheetId!;
    
    switch(view) {
        case 'creator':
            return <HandoverCreator onNoteSaved={() => setView('list')} isSignedIn={isSignedIn} createCalendarEvent={createCalendarEvent} spreadsheetId={spreadsheetId} currentUser={currentUser} />;
        case 'list':
            return <HandoverList isSignedIn={isSignedIn} createCalendarEvent={createCalendarEvent} spreadsheetId={spreadsheetId} currentUser={currentUser} />;
        case 'staff':
            return <StaffManagement spreadsheetId={spreadsheetId} />;
        default:
            return <HandoverList isSignedIn={isSignedIn} createCalendarEvent={createCalendarEvent} spreadsheetId={spreadsheetId} currentUser={currentUser} />;
    }
  }

  return (
    <div className="min-h-screen bg-slate-100 font-sans text-slate-800">
      <header className="bg-white shadow-sm sticky top-0 z-30">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3">
            <div className="flex items-center space-x-3">
              <HeaderIcon />
              <h1 className="text-xl sm:text-2xl font-bold text-slate-700">介護申し送りアシスタント</h1>
            </div>
            <div className="flex items-center space-x-1 sm:space-x-2">
              {isSignedIn && isConfigComplete && (
                <nav className="flex items-center space-x-1 sm:space-x-2" role="navigation" aria-label="メインナビゲーション">
                  <NavButton label="新規作成" icon={<CreateIcon />} isActive={view === 'creator'} onClick={() => setView('creator')} />
                  <NavButton label="一覧" icon={<ListIcon />} isActive={view === 'list'} onClick={() => setView('list')} />
                  <NavButton label="スタッフ管理" icon={<UsersIcon nav={true}/>} isActive={view === 'staff'} onClick={() => setView('staff')} />
                </nav>
              )}
               {/* Settings button is always available */}
               <NavButton label="設定" icon={<SettingsIcon />} isActive={view === 'settings'} onClick={() => setView('settings')} />
              {isConfigComplete && gapiStatus === 'loaded' && tokenClient && isSignedIn && (
                 <AuthButton isSignedIn={isSignedIn} onSignIn={handleSignIn} onSignOut={handleSignOut} />
              )}
            </div>
          </div>
        </div>
      </header>

      <main>
       {renderContent()}
      </main>

      <footer className="text-center py-4 text-slate-500 text-sm space-y-1">
        <p>Powered by Google Gemini API & Google Sheets</p>
        <p>この申し送りアシスタントはAIとの対話を通じて作成されました</p>
      </footer>
    </div>
  );
};

interface NavButtonProps {
  label: string;
  icon: React.ReactNode;
  isActive: boolean;
  onClick: () => void;
}

const NavButton: React.FC<NavButtonProps> = ({ label, icon, isActive, onClick }) => (
  <button
    onClick={onClick}
    role="tab"
    aria-selected={isActive}
    className={`flex items-center justify-center px-3 py-2 sm:px-4 rounded-md text-sm font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 ${
      isActive
        ? 'bg-teal-600 text-white shadow'
        : 'text-slate-600 hover:bg-slate-200'
    }`}
  >
    {icon}
    <span className="ml-2 hidden sm:inline">{label}</span>
  </button>
);

interface AuthButtonProps {
    isSignedIn: boolean;
    onSignIn: () => void;
    onSignOut: () => void;
    isLarge?: boolean;
}

const AuthButton: React.FC<AuthButtonProps> = ({ isSignedIn, onSignIn, onSignOut, isLarge = false }) => {
    const baseClasses = "flex items-center justify-center rounded-md font-medium transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2";
    const sizeClasses = isLarge ? "px-6 py-3 text-base" : "px-3 py-2 text-sm";
    
    return isSignedIn ? (
        <button onClick={onSignOut} className={`${baseClasses} ${sizeClasses} text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-300 focus:ring-slate-500 shrink-0`}>
            <span className="hidden sm:inline">サインアウト</span>
        </button>
    ) : (
        <button onClick={onSignIn} className={`${baseClasses} ${sizeClasses} text-white bg-blue-600 hover:bg-blue-700 focus:ring-blue-500`}>
            <GoogleIcon />
            <span className={isLarge ? "ml-3" : "ml-2"}>Googleでサインイン</span>
        </button>
    );
};

export default App;