import { useState, FormEvent } from 'react';
import { FamilyVault, Language } from '../types';
import {
  verifyAndAuthenticatePin,
  createVaultWithCustomPin,
  generateJoinCode
} from '../lib/vaultService';
import {
  Lock,
  KeyRound,
  ShieldCheck,
  CheckCircle2,
  Globe,
  PlusCircle,
  ArrowRight,
  AlertCircle,
  Loader2,
  Users
} from 'lucide-react';

interface PinLockScreenProps {
  onAuthenticated: (vault: FamilyVault) => void;
  lang: Language;
  onToggleLang: () => void;
}

export default function PinLockScreen({
  onAuthenticated,
  lang,
  onToggleLang
}: PinLockScreenProps) {
  const [mode, setMode] = useState<'login' | 'create'>('login');
  const [pin, setPin] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // New Vault form state
  const [newVaultName, setNewVaultName] = useState<string>('');
  const [newManagerName, setNewManagerName] = useState<string>('');
  const [newCustomPin, setNewCustomPin] = useState<string>(generateJoinCode());

  const handleVerifyPin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanPin = pin.trim();
    if (cleanPin.length !== 6 || !/^\d{6}$/.test(cleanPin)) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया सही ६-अंकों का पिन कोड दर्ज करें (उदा: 517207 या 884920)'
          : 'Please enter a valid 6-digit Vault PIN (e.g. 517207 or 884920)'
      );
      return;
    }

    setLoading(true);
    const vault = await verifyAndAuthenticatePin(cleanPin);
    setLoading(false);

    if (vault) {
      onAuthenticated(vault);
    } else {
      setErrorMsg(
        lang === 'hi'
          ? 'अमान्य ६-अंकों का वॉल्ट पिन! कृपया अपने परिवार से सही कोड पूछें या नीचे नया वॉल्ट बनाएं।'
          : 'Invalid 6-Digit Vault PIN! No family ledger found with this PIN. Verify with your family or create a new vault below.'
      );
    }
  };

  const handleCreateVault = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!newVaultName.trim()) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया अपने परिवार का नाम दर्ज करें (उदा: वर्मा फैमिली हिसाब)'
          : 'Please enter a family vault name.'
      );
      return;
    }

    const cleanPin = newCustomPin.trim();
    if (cleanPin.length !== 6 || !/^\d{6}$/.test(cleanPin)) {
      setErrorMsg(
        lang === 'hi'
          ? '६-अंकों का अनूठा पिन कोड दर्ज करें'
          : 'Please enter or generate a 6-digit PIN code.'
      );
      return;
    }

    setLoading(true);
    const vault = await createVaultWithCustomPin(
      newVaultName,
      newManagerName || (lang === 'hi' ? 'प्रबंधक भाई' : 'Managing Brother'),
      cleanPin
    );
    setLoading(false);

    if (vault) {
      onAuthenticated(vault);
    }
  };

  const handleDemoFill = (demoPin: string) => {
    setMode('login');
    setPin(demoPin);
    setErrorMsg('');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-center items-center p-4 selection:bg-blue-500 selection:text-white">
      {/* Top Header / Language Switcher */}
      <div className="w-full max-w-md flex items-center justify-between mb-6 px-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-black text-sm">
            🏠
          </div>
          <span className="font-extrabold text-sm tracking-tight text-slate-200">
            Family Hisaab
          </span>
        </div>

        <button
          onClick={onToggleLang}
          className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all active:scale-95 shadow-xs"
        >
          <Globe size={13} className="text-blue-400" />
          <span>{lang === 'hi' ? '🇬🇧 EN' : '🇮🇳 हिन्दी'}</span>
        </button>
      </div>

      {/* PIN Card */}
      <div className="w-full max-w-md bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-6 relative overflow-hidden backdrop-blur-md">
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Lock Graphic */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center mx-auto shadow-lg border border-blue-400/30 text-white">
            <Lock size={28} />
          </div>

          <h2 className="text-xl font-black text-white tracking-tight pt-2">
            {mode === 'login'
              ? lang === 'hi'
                ? '६-अंकों का फैमिली पिन दर्ज करें'
                : 'Enter 6-Digit Vault PIN'
              : lang === 'hi'
              ? 'नया फैमिली वॉल्ट बनाएं'
              : 'Create New Family Vault'}
          </h2>

          <p className="text-xs text-slate-400 font-medium max-w-xs mx-auto">
            {mode === 'login'
              ? lang === 'hi'
                ? 'अपने परिवार का हिसाब देखने और दर्ज करने के लिए अपना सुरक्षित वॉल्ट पिन डालें'
                : 'Enter your family vault PIN to unlock shared transactions & cash balance'
              : lang === 'hi'
              ? 'अपने परिवार के लिए नया 6-अंकों का पिन सेट करें और तुरंत शुरू करें'
              : 'Set up a new ledger with a custom 6-digit PIN for your family'}
          </p>
        </div>

        {/* Tab Toggle: Unlock vs Create */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900/80 p-1.5 rounded-2xl border border-slate-700/60">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`cursor-pointer py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              mode === 'login'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <KeyRound size={14} />
            <span>{lang === 'hi' ? 'पिन दर्ज करें (Unlock)' : 'Enter PIN'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('create');
              setErrorMsg('');
            }}
            className={`cursor-pointer py-2.5 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
              mode === 'create'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <PlusCircle size={14} />
            <span>{lang === 'hi' ? 'नया बनाएं (Create)' : 'New Vault'}</span>
          </button>
        </div>

        {/* Mode 1: Login / Enter 6-Digit PIN */}
        {mode === 'login' && (
          <form onSubmit={handleVerifyPin} className="space-y-5">
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-300 text-center">
                {lang === 'hi' ? '६-अंकों का वॉल्ट पिन (Vault PIN)' : '6-Digit Vault PIN'}
              </label>

              <div className="relative max-w-xs mx-auto">
                <input
                  type="text"
                  pattern="\d*"
                  maxLength={6}
                  required
                  autoFocus
                  value={pin}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setPin(val);
                  }}
                  placeholder="• • • • • •"
                  className="w-full py-4 text-center text-3xl font-black font-mono tracking-[0.4em] bg-slate-900 border-2 border-slate-700 rounded-2xl text-blue-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/20 outline-none transition-all placeholder:text-slate-600"
                />
              </div>
            </div>

            {/* Demo Quick Fill Buttons */}
            <div className="bg-slate-900/60 p-3 rounded-2xl border border-slate-700/50 space-y-1.5 text-center">
              <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
                {lang === 'hi' ? 'परीक्षण के लिए डेमो पिन (Demo PINs):' : 'Quick Demo Family PINs:'}
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleDemoFill('884920')}
                  className="cursor-pointer bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-xl text-xs font-mono font-bold transition-all active:scale-95"
                >
                  Code: 884920
                </button>
                <button
                  type="button"
                  onClick={() => handleDemoFill('517207')}
                  className="cursor-pointer bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2.5 py-1 rounded-xl text-xs font-mono font-bold transition-all active:scale-95"
                >
                  Code: 517207
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || pin.length !== 6}
              className="w-full cursor-pointer bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-black text-sm py-4 rounded-2xl shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin text-white" />
                  <span>{lang === 'hi' ? 'जाँच हो रही है...' : 'Verifying PIN...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck size={18} />
                  <span>{lang === 'hi' ? 'वॉल्ट खोलें (Unlock Ledger)' : 'Unlock Family Vault'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>
        )}

        {/* Mode 2: Create New Family Vault */}
        {mode === 'create' && (
          <form onSubmit={handleCreateVault} className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-300 mb-1">
                {lang === 'hi' ? '१. परिवार का नाम (Vault Name) *' : '1. Family Ledger Name *'}
              </label>
              <input
                type="text"
                required
                value={newVaultName}
                onChange={(e) => setNewVaultName(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'उदा: शर्मा परिवार संयुक्त हिसाब'
                    : 'e.g. Verma Family Joint Ledger'
                }
                className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-300 mb-1">
                {lang === 'hi' ? '२. गाँव प्रबंधक का नाम (Manager)' : '2. Gaon Manager Name'}
              </label>
              <input
                type="text"
                value={newManagerName}
                onChange={(e) => setNewManagerName(e.target.value)}
                placeholder={
                  lang === 'hi'
                    ? 'उदा: रमेश शर्मा (गाँव)'
                    : 'e.g. Ramesh Kumar (Gaon Manager)'
                }
                className="w-full p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:border-emerald-500 outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-extrabold text-slate-300">
                  {lang === 'hi' ? '३. ६-अंकों का अनूठा वॉल्ट पिन *' : '3. 6-Digit Unique Vault PIN *'}
                </label>
                <button
                  type="button"
                  onClick={() => setNewCustomPin(generateJoinCode())}
                  className="text-[10px] font-bold text-emerald-400 hover:text-emerald-300 underline"
                >
                  Generate Random
                </button>
              </div>

              <input
                type="text"
                maxLength={6}
                required
                value={newCustomPin}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setNewCustomPin(val);
                }}
                className="w-full p-3 text-center text-xl font-mono font-black tracking-widest bg-slate-900 border border-slate-700 text-emerald-400 rounded-xl focus:border-emerald-500 outline-none"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full cursor-pointer bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-sm py-3.5 rounded-2xl shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 size={18} className="animate-spin text-white" />
                  <span>Creating Vault...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  <span>
                    {lang === 'hi' ? 'वॉल्ट बनाएं व लॉगिन करें' : 'Create & Lock Vault'}
                  </span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Security badge note */}
        <div className="pt-2 text-center text-[10px] text-slate-500 flex items-center justify-center gap-1">
          <ShieldCheck size={12} className="text-emerald-400" />
          <span>
            {lang === 'hi'
              ? 'सुरक्षित आइसोलेटेड डेटाबेस • बिना PIN डेटा दिखाई नहीं देगा'
              : 'End-to-End Multi-Tenant Isolation • Data hidden until PIN verified'}
          </span>
        </div>
      </div>
    </div>
  );
}
