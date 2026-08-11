import { useState, useEffect } from 'react';
import { Transaction, FamilyVault, VaultMember, Language } from './types';
import {
  initializeDefaultVault,
  getSavedVaultId,
  getSavedUserProfile,
  subscribeToVault,
  subscribeToTransactions,
  subscribeToMembers,
  saveTransaction,
  UserProfile,
  DEFAULT_VAULT
} from './lib/vaultService';

import TransactionForm from './components/TransactionForm';
import Dashboard from './components/Dashboard';
import VaultContributions from './components/VaultContributions';
import SyncStatus from './components/SyncStatus';

import {
  PlusCircle,
  ListFilter,
  Users,
  CloudCheck,
  Wifi,
  WifiOff,
  Globe,
  Home,
  ShieldCheck,
  UserCheck
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'form' | 'dashboard' | 'vault' | 'sync'>('form');
  const [lang, setLang] = useState<Language>('hi'); // Default Hindi for Gaon accessibility
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);

  // Firestore Real-Time State
  const [vaultId, setVaultId] = useState<string>(getSavedVaultId());
  const [vault, setVault] = useState<FamilyVault | null>(DEFAULT_VAULT);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [members, setMembers] = useState<VaultMember[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile>(getSavedUserProfile());

  // Initialize Default Vault on Mount
  useEffect(() => {
    initializeDefaultVault();

    // Listen to online status
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Subscribe to Realtime Firestore updates whenever vaultId changes
  useEffect(() => {
    const unsubVault = subscribeToVault(vaultId, (v) => {
      if (v) setVault(v);
    });

    const unsubTxs = subscribeToTransactions(vaultId, (list) => {
      setTransactions(list);
    });

    const unsubMembers = subscribeToMembers(vaultId, (memList) => {
      setMembers(memList);
    });

    return () => {
      unsubVault();
      unsubTxs();
      unsubMembers();
    };
  }, [vaultId]);

  // Handle adding new Transaction
  const handleAddTransaction = async (txData: Omit<Transaction, 'id' | 'timestamp' | 'syncStatus'>) => {
    const newTx = await saveTransaction(txData);
    // Optimistic state update in case listener has a tiny delay offline
    setTransactions((prev) => [newTx, ...prev]);
  };

  // Handle Vault Switched
  const handleVaultSwitched = () => {
    const newId = getSavedVaultId();
    setVaultId(newId);
  };

  const pendingCount = transactions.filter((t) => t.syncStatus === 'pending').length;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 pb-24 font-sans selection:bg-blue-500 selection:text-white">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-slate-900 text-white shadow-md border-b border-slate-800">
        <div className="max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
          
          {/* Logo & Vault Badge */}
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-emerald-500 flex items-center justify-center font-black text-white text-lg shadow-sm">
              🏠
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight leading-tight flex items-center gap-1.5">
                <span>Family Hisaab</span>
                <span className="text-[10px] text-emerald-400 font-extrabold bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                  {lang === 'hi' ? 'फैमिली हिसाब' : 'Joint Ledger'}
                </span>
              </h1>
              <p className="text-[10px] text-slate-400 font-medium truncate max-w-[170px]">
                {vault?.name || 'Sharma Family Vault'}
              </p>
            </div>
          </div>

          {/* Right Header Actions */}
          <div className="flex items-center gap-2">
            {/* Language Toggle Button */}
            <button
              onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
              className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2.5 py-1 rounded-xl text-xs font-black flex items-center gap-1 transition-all active:scale-95"
              title="Toggle Language"
            >
              <Globe size={13} className="text-blue-400" />
              <span>{lang === 'hi' ? '🇬🇧 EN' : '🇮🇳 हिन्दी'}</span>
            </button>

            {/* Online / Offline Status Badge */}
            {isOnline ? (
              <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-extrabold px-2.5 py-1 rounded-full flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Live Cloud</span>
              </div>
            ) : (
              <div className="bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[9px] font-extrabold px-2 py-1 rounded-full flex items-center gap-1">
                <WifiOff size={11} />
                <span>Saved Offline</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Tab Content */}
      <main className="max-w-xl mx-auto p-3 sm:p-4 pt-4">
        {activeTab === 'form' && (
          <TransactionForm
            onAddTransaction={handleAddTransaction}
            vaultId={vaultId}
            currentUserName={userProfile.name}
            userLocation={userProfile.location}
            lang={lang}
          />
        )}

        {activeTab === 'dashboard' && (
          <Dashboard
            transactions={transactions}
            onDeleteTransaction={(id) => {
              setTransactions((prev) => prev.filter((t) => t.id !== id));
            }}
            lang={lang}
          />
        )}

        {activeTab === 'vault' && (
          <VaultContributions
            vault={vault}
            transactions={transactions}
            members={members}
            currentProfile={userProfile}
            onProfileChange={(p) => setUserProfile(p)}
            onAddTransaction={handleAddTransaction}
            onVaultSwitched={handleVaultSwitched}
            lang={lang}
          />
        )}

        {activeTab === 'sync' && (
          <SyncStatus
            transactions={transactions}
            vault={vault}
            isOnline={isOnline}
            pendingCount={pendingCount}
            onImportTransactions={(list) => setTransactions(list)}
            lang={lang}
          />
        )}
      </main>

      {/* Floating Bottom Navigation Bar (Mobile-first) */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-2xl">
        <div className="max-w-xl mx-auto grid grid-cols-4 px-2 py-2">
          
          <button
            onClick={() => setActiveTab('form')}
            className={`cursor-pointer flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all ${
              activeTab === 'form'
                ? 'text-blue-600 font-black bg-blue-50/80 scale-[1.03]'
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            <PlusCircle size={20} />
            <span className="text-[10px] mt-0.5">
              {lang === 'hi' ? 'खर्च दर्ज करें' : 'Add Expense'}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`cursor-pointer flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all relative ${
              activeTab === 'dashboard'
                ? 'text-blue-600 font-black bg-blue-50/80 scale-[1.03]'
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            <ListFilter size={20} />
            <span className="text-[10px] mt-0.5">
              {lang === 'hi' ? 'हिसाब टाइमलाइन' : 'Feed & Filter'}
            </span>
            {transactions.length > 0 && (
              <span className="absolute top-1 right-3 text-[9px] font-black bg-slate-900 text-white px-1.5 py-0.2 rounded-full">
                {transactions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('vault')}
            className={`cursor-pointer flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all ${
              activeTab === 'vault'
                ? 'text-blue-600 font-black bg-blue-50/80 scale-[1.03]'
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            <Users size={20} />
            <span className="text-[10px] mt-0.5">
              {lang === 'hi' ? '4 भाई वॉल्ट' : 'Family Vault'}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('sync')}
            className={`cursor-pointer flex flex-col items-center justify-center py-1.5 rounded-2xl transition-all relative ${
              activeTab === 'sync'
                ? 'text-blue-600 font-black bg-blue-50/80 scale-[1.03]'
                : 'text-slate-500 hover:text-slate-800 font-bold'
            }`}
          >
            <CloudCheck size={20} />
            <span className="text-[10px] mt-0.5">
              {lang === 'hi' ? 'बैकअप व सिंक' : 'Backup & Export'}
            </span>
          </button>

        </div>
      </nav>
    </div>
  );
}
