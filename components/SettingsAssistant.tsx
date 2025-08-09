import React, { useState, useEffect } from 'react';
import { CloseIcon, CopyIcon, CheckIcon, ExternalLinkIcon } from './icons';

interface SettingsAssistantProps {
    onClose: () => void;
}

const SettingsAssistant: React.FC<SettingsAssistantProps> = ({ onClose }) => {
    const [step, setStep] = useState(1);
    const [originUrl, setOriginUrl] = useState('');
    const [copiedUrl, setCopiedUrl] = useState(false);

    useEffect(() => {
        setOriginUrl(window.location.origin);
    }, []);

    const handleCopyUrl = () => {
        if (!originUrl) return;
        navigator.clipboard.writeText(originUrl);
        setCopiedUrl(true);
        setTimeout(() => setCopiedUrl(false), 2500);
    };

    const totalSteps = 6;

    const renderStepContent = () => {
        switch(step) {
            case 1: return (
                <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">ようこそ！セットアップアシスタントへ</h3>
                    <p className="text-slate-600">
                        このアシスタントは、アプリケーションをGoogleアカウントと連携させるために必要な「APIキー」「クライアントID」「スプレッドシートID」の取得手順を案内します。
                    </p>
                    <p className="mt-4 text-slate-600">
                        いくつかのステップでGoogle Cloudの設定を行いますが、順番に進めれば大丈夫です。準備ができたら「次へ」をクリックしてください。
                    </p>
                     <div className="mt-6 p-4 bg-blue-50 border-l-4 border-blue-400 text-blue-800 rounded-r-lg">
                        <p className="text-sm"><strong>必要なもの:</strong> Googleアカウント（組織の管理者アカウントを推奨）</p>
                    </div>
                </div>
            );
            case 2: return (
                <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">Google Cloud プロジェクトの作成</h3>
                    <p className="text-slate-600 mb-4">
                        APIを管理するために、まずGoogle Cloudで「プロジェクト」を作成します。
                    </p>
                    <ol className="list-decimal list-inside space-y-2 text-slate-700">
                        <li>下のボタンをクリックして、Google Cloudのプロジェクト作成ページを開きます。</li>
                        <li>「新しいプロジェクト」画面で、わかりやすいプロジェクト名（例: 介護申し送りアプリ）を入力します。</li>
                        <li>「作成」ボタンをクリックします。</li>
                    </ol>
                    <p className="text-slate-600 mt-4">
                        作成が完了したら、この画面に戻って「次へ」進んでください。
                    </p>
                    <ExternalLinkButton href="https://console.cloud.google.com/projectcreate" text="Google Cloud プロジェクト作成ページを開く" />
                </div>
            );
            case 3: return (
                <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">必要なAPIの有効化</h3>
                    <p className="text-slate-600 mb-4">
                        次に、このアプリが使用する3つのAPIを有効にします。
                    </p>
                     <ol className="list-decimal list-inside space-y-4 text-slate-700">
                        <li>
                            <strong>Generative Language API:</strong> AI機能（Gemini）に必要です。
                             <ExternalLinkButton href="https://console.cloud.google.com/apis/library/generativelanguage.googleapis.com" text="Generative Language APIを有効にする" />
                        </li>
                         <li>
                            <strong>Google Sheets API:</strong> スプレッドシートへのデータ保存に必要です。
                             <ExternalLinkButton href="https://console.cloud.google.com/apis/library/sheets.googleapis.com" text="Google Sheets APIを有効にする" />
                        </li>
                         <li>
                            <strong>Google Calendar API:</strong> カレンダーへの予定登録に必要です。
                             <ExternalLinkButton href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" text="Google Calendar APIを有効にする" />
                        </li>
                    </ol>
                    <p className="text-slate-600 mt-4">
                        各リンク先で「有効にする」ボタンをクリックしてください。3つすべて完了したら「次へ」進みます。
                    </p>
                </div>
            );
             case 4: return (
                <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">APIキーの作成</h3>
                    <p className="text-slate-600 mb-4">
                        Gemini AIが動作するための「APIキー」を作成します。
                    </p>
                    <ol className="list-decimal list-inside space-y-2 text-slate-700">
                        <li>下のボタンから認証情報ページを開きます。</li>
                        <li>「認証情報を作成」をクリックし、「APIキー」を選択します。</li>
                        <li>キーが作成されたら、表示されたAPIキーをコピーし、安全な場所にメモしておきます。（後で設定画面に貼り付けます）</li>
                        <li>セキュリティ向上のため、キーを編集（鉛筆アイコン）し、「APIの制限」で「キーを制限」を選択、先ほど有効にした3つのAPIのみを許可することを推奨します。</li>
                    </ol>
                    <p className="text-slate-600 mt-4">
                        APIキーをメモしたら「次へ」進んでください。
                    </p>
                    <ExternalLinkButton href="https://console.cloud.google.com/apis/credentials" text="認証情報ページを開く" />
                </div>
            );
            case 5: return (
                <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">OAuthクライアントIDの作成</h3>
                    <p className="text-slate-600 mb-4">
                        ユーザーがGoogleアカウントで安全にサインインするための「クライアントID」を作成します。
                    </p>
                    <ol className="list-decimal list-inside space-y-3 text-slate-700">
                        <li>認証情報ページで「認証情報を作成」→「OAuth 2.0 クライアント ID」を選択します。</li>
                        <li>初めて作成する場合、「OAuth同意画面」の設定を求められます。
                            <ul className="list-disc list-inside pl-4 mt-1 space-y-1 text-slate-600">
                                <li>User Typeで「外部」を選択し、「作成」。</li>
                                <li>アプリ名（例: 介護申し送りアシスタント）、ユーザーサポートメール、デベロッパーの連絡先情報（自分のメールアドレス）を入力して「保存して次へ」。スコープやテストユーザーは設定不要です。</li>
                            </ul>
                        </li>
                        <li>アプリケーションの種類で「ウェブアプリケーション」を選択します。</li>
                        <li>「承認済みのJavaScript生成元」と「承認済みのリダイレクトURI」の両方に、<strong>下のURLをコピーして貼り付け</strong>ます。
                             <div className="flex items-center space-x-2 p-3 my-2 bg-slate-100 rounded-lg">
                              <input type="text" value={originUrl} readOnly className="w-full bg-transparent text-slate-700 font-mono text-sm focus:outline-none" aria-label="Application URL"/>
                              <button onClick={handleCopyUrl} className="flex items-center shrink-0 px-3 py-1.5 border border-slate-300 rounded-md text-sm font-medium text-slate-600 hover:bg-slate-200">
                                  {copiedUrl ? <CheckIcon /> : <CopyIcon />}
                                  <span className="ml-1.5">{copiedUrl ? 'コピー完了' : 'URLをコピー'}</span>
                              </button>
                           </div>
                        </li>
                         <li>「作成」をクリックし、表示された「クライアントID」をコピーしてメモします。</li>
                    </ol>
                    <ExternalLinkButton href="https://console.cloud.google.com/apis/credentials" text="認証情報ページを開く" />
                </div>
            );
            case 6: return (
                 <div>
                    <h3 className="text-xl font-bold text-slate-800 mb-3">スプレッドシートの準備と最終確認</h3>
                    <p className="text-slate-600 mb-4">
                       最後に、データを保存するGoogleスプレッドシートを準備します。
                    </p>
                     <ol className="list-decimal list-inside space-y-3 text-slate-700">
                       <li>
                           <strong>新規作成と共有:</strong>
                           <ul className="list-disc list-inside pl-4 mt-1 space-y-1">
                              <li><a href="https://sheets.new" target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline">Googleスプレッドシートを新規作成</a>します。</li>
                              <li>右上の「共有」ボタンから、このアプリを使うスタッフ全員に「<strong>編集者</strong>」権限で共有します。</li>
                           </ul>
                       </li>
                       <li>
                           <strong>シート名の設定:</strong>
                            <ul className="list-disc list-inside pl-4 mt-1 space-y-1">
                               <li>シート名を「<strong>申し送り一覧</strong>」に変更します。</li>
                               <li>新しいシートを追加し、名前を「<strong>スタッフ一覧</strong>」に変更します。</li>
                           </ul>
                       </li>
                        <li>
                           <strong>IDのコピー:</strong>
                           <p className="pl-4 mt-1">スプレッドシートのURLからID部分をコピーします。<br/>例: `.../d/` <strong className="text-red-600">1aBcDeF...yZ_123</strong> `/edit`</p>
                       </li>
                        <li>
                           <strong>設定画面への入力:</strong>
                           <p className="pl-4 mt-1">
                           このウィンドウを閉じて、設定画面に戻り、メモしておいた3つのID（APIキー、クライアントID、スプレッドシートID）をそれぞれの入力欄に貼り付けて保存してください。
                           </p>
                       </li>
                  </ol>
                </div>
            );
            default: return null;
        }
    };

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-center z-50 p-4" 
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-labelledby="assistant-title"
        >
          <div 
            className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <header className="flex justify-between items-center p-4 border-b border-slate-200 shrink-0">
                <h2 id="assistant-title" className="text-lg font-bold text-slate-700">セットアップアシスタント (ステップ {step}/{totalSteps})</h2>
                <button onClick={onClose} className="p-2 rounded-full text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500">
                    <CloseIcon />
                    <span className="sr-only">閉じる</span>
                </button>
            </header>

            <main className="p-6 md:p-8 overflow-y-auto">
                {renderStepContent()}
            </main>

            <footer className="flex justify-between items-center p-4 border-t border-slate-200 bg-slate-50 rounded-b-2xl shrink-0">
                <button 
                    onClick={() => setStep(s => s - 1)} 
                    disabled={step === 1}
                    className="px-6 py-2 rounded-md text-sm font-medium bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    戻る
                </button>
                {step < totalSteps ? (
                    <button 
                        onClick={() => setStep(s => s + 1)} 
                        className="px-6 py-2 rounded-md text-sm font-medium text-white bg-teal-600 hover:bg-teal-700"
                    >
                        次へ
                    </button>
                ) : (
                    <button 
                        onClick={onClose}
                        className="px-6 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
                    >
                        設定を完了する
                    </button>
                )}
            </footer>
          </div>
        </div>
    );
};

const ExternalLinkButton: React.FC<{href: string, text: string}> = ({ href, text }) => (
    <a 
        href={href} 
        target="_blank" 
        rel="noopener noreferrer"
        className="mt-4 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500"
    >
        {text}
        <ExternalLinkIcon />
    </a>
);

export default SettingsAssistant;