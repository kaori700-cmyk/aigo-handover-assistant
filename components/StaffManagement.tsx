import React, { useState, useEffect, useCallback } from 'react';
import { StaffMember } from '../types';
import { getStaffList, addStaffMember } from '../services/sheetService';
import { UsersIcon, SaveIcon } from './icons';

interface StaffManagementProps {
  spreadsheetId: string;
}

const StaffManagement: React.FC<StaffManagementProps> = ({ spreadsheetId }) => {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedStaff = await getStaffList(spreadsheetId);
      setStaffList(fetchedStaff);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'スタッフ情報の取得に失敗しました。');
    } finally {
      setIsLoading(false);
    }
  }, [spreadsheetId]);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);
  
  const handleAddStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newEmail.trim()) {
      alert('氏名とメールアドレスの両方を入力してください。');
      return;
    }
    
    if (staffList.some(staff => staff.email.toLowerCase() === newEmail.trim().toLowerCase())) {
      alert('このメールアドレスは既に使用されています。');
      return;
    }
    
    setIsSubmitting(true);
    setError(null);
    try {
      const newStaffMember = { name: newName.trim(), email: newEmail.trim() };
      await addStaffMember(spreadsheetId, newStaffMember);
      setStaffList(prev => [...prev, newStaffMember]);
      setNewName('');
      setNewEmail('');
    } catch(e) {
      setError(e instanceof Error ? e.message : 'スタッフの追加に失敗しました。');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
        <p className="ml-4 text-slate-600">スタッフ情報を読み込んでいます...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-teal-100 rounded-full">
                <UsersIcon nav={true} />
            </div>
            <h2 className="text-2xl font-bold text-slate-800">スタッフ管理</h2>
        </div>
        
        {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 text-red-800 rounded-r-lg">
                <h3 className="font-bold">エラー</h3>
                <p>{error}</p>
                 <button onClick={loadStaff} className="mt-2 text-sm font-semibold underline">再試行</button>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Add Staff Form */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-700 mb-4">新規スタッフ追加</h3>
            <p className="text-sm text-slate-500 mb-4">
              アプリを利用するスタッフの氏名と、Googleサインインに使用するメールアドレスを登録します。
            </p>
            <form onSubmit={handleAddStaff} className="space-y-4">
              <div>
                <label htmlFor="newName" className="block text-sm font-medium text-slate-700">氏名</label>
                <input
                  type="text"
                  id="newName"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="例：山田 太郎"
                  className="mt-1 w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <div>
                <label htmlFor="newEmail" className="block text-sm font-medium text-slate-700">Googleメールアドレス</label>
                <input
                  type="email"
                  id="newEmail"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="例：yamada@example.com"
                  className="mt-1 w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500"
                  required
                  disabled={isSubmitting}
                />
              </div>
              <button
                type="submit"
                disabled={isSubmitting || !newName || !newEmail}
                className="w-full flex items-center justify-center px-4 py-2 border border-transparent font-medium rounded-md text-white bg-teal-600 hover:bg-teal-700 disabled:bg-slate-400"
              >
                <SaveIcon />
                {isSubmitting ? '追加中...' : 'スタッフを追加'}
              </button>
            </form>
          </div>

          {/* Staff List */}
          <div className="bg-white p-6 rounded-xl shadow-lg border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-700 mb-4">登録済みスタッフ一覧</h3>
            <div className="max-h-96 overflow-y-auto pr-2">
              {staffList.length > 0 ? (
                <ul className="divide-y divide-slate-200">
                  {staffList.map((staff, index) => (
                    <li key={index} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-800">{staff.name}</p>
                        <p className="text-sm text-slate-500">{staff.email}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-slate-500 py-8">登録されているスタッフはいません。</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StaffManagement;