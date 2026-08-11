import { useState, useEffect, FormEvent } from 'react';
import { Transaction, Language } from '../types';
import { useSpeechRecognition, parseVoiceInput } from '../lib/useSpeech';
import { Mic, MicOff, CheckCircle2, Plus, ArrowDownRight, ArrowUpRight, Home, User, Tag } from 'lucide-react';

interface TransactionFormProps {
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'timestamp' | 'syncStatus'>) => void;
  vaultId: string;
  currentUserName: string;
  userLocation: string;
  lang: Language;
}

export default function TransactionForm({
  onAddTransaction,
  vaultId,
  currentUserName,
  userLocation,
  lang,
}: TransactionFormProps) {
  const [type, setType] = useState<'expense' | 'contribution'>('expense');
  const [scope, setScope] = useState<'family' | 'personal'>('family');
  const [amount, setAmount] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [addedBy, setAddedBy] = useState<string>(`${currentUserName} (${userLocation})`);
  const [successToast, setSuccessToast] = useState<boolean>(false);

  // Speech Recognition
  const { isListening, transcript, startListening, stopListening, setTranscript } = useSpeechRecognition();

  useEffect(() => {
    setAddedBy(`${currentUserName} (${userLocation})`);
  }, [currentUserName, userLocation]);

  useEffect(() => {
    if (transcript) {
      setDescription(transcript);
      const parsed = parseVoiceInput(transcript);
      if (parsed.amount && !amount) {
        setAmount(parsed.amount.toString());
      }
    }
  }, [transcript]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) {
      alert(lang === 'hi' ? 'कृपया सही राशि दर्ज करें (e.g. 200)' : 'Please enter a valid amount.');
      return;
    }

    if (!description.trim()) {
      alert(lang === 'hi' ? 'कृपया सामान का नाम / विवरण दर्ज करें' : 'Please enter the item name or description.');
      return;
    }

    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().substring(0, 5);

    onAddTransaction({
      vaultId,
      type,
      scope: type === 'contribution' ? 'family' : scope,
      amount: numAmount,
      category: type === 'contribution' ? 'contribution' : 'general',
      description: description.trim(),
      notes: '',
      addedBy: addedBy.trim() || currentUserName,
      date: dateStr,
      time: timeStr,
    });

    setAmount('');
    setDescription('');
    setTranscript('');
    
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 2500);
  };

  return (
    <div className="space-y-4 max-w-lg mx-auto" id="transaction-form-container">
      {successToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-bounce text-sm font-bold border border-emerald-400">
          <CheckCircle2 size={20} className="text-emerald-200" />
          <span>
            {lang === 'hi'
              ? '✅ हिसाब सफलता से दर्ज हो गया!'
              : '✅ Entry Saved Successfully!'}
          </span>
        </div>
      )}

      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-sm space-y-5">
        {/* Expense vs Contribution Switcher */}
        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl" id="type-toggle">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`cursor-pointer flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-xs transition-all ${
              type === 'expense'
                ? 'bg-rose-600 text-white shadow-md scale-[1.02]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowDownRight size={18} />
            <span>{lang === 'hi' ? '💸 ख़र्च (Expense)' : '💸 Expense'}</span>
          </button>

          <button
            type="button"
            onClick={() => setType('contribution')}
            className={`cursor-pointer flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-xs transition-all ${
              type === 'contribution'
                ? 'bg-emerald-600 text-white shadow-md scale-[1.02]'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpRight size={18} />
            <span>{lang === 'hi' ? '💰 भेजा पैसा (Contribution)' : '💰 Contribution'}</span>
          </button>
        </div>

        {/* Clean Header: Recording User info without extra badges */}
        <div className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 rounded-xl text-slate-700">
          <span className="font-bold text-slate-500">{lang === 'hi' ? 'दर्जकर्ता:' : 'Recording as:'}</span>
          <span className="font-extrabold text-slate-900">{addedBy}</span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* STEP 1: Family vs Personal Scope Toggle (For Expenses) */}
          {type === 'expense' && (
            <div className="space-y-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
                {lang === 'hi' ? 'Step 1: ख़र्च का प्रकार (Expense Type)' : 'Step 1: Expense Type'}
              </label>
              <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1.5 rounded-2xl border border-slate-200">
                <button
                  type="button"
                  onClick={() => setScope('family')}
                  className={`cursor-pointer p-3 rounded-xl text-left transition-all flex items-center gap-2 border ${
                    scope === 'family'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Home size={18} className="shrink-0" />
                  <div>
                    <div className="font-black text-xs">
                      {lang === 'hi' ? '🏠 फैमिली ख़र्च' : '🏠 Family Expense'}
                    </div>
                    <div className={`text-[10px] ${scope === 'family' ? 'text-blue-100' : 'text-slate-500'}`}>
                      {lang === 'hi' ? 'संयुक्त फंड से कटेगा' : 'Joint Family Pool'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setScope('personal')}
                  className={`cursor-pointer p-3 rounded-xl text-left transition-all flex items-center gap-2 border ${
                    scope === 'personal'
                      ? 'bg-purple-700 text-white border-purple-700 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <User size={18} className="shrink-0" />
                  <div>
                    <div className="font-black text-xs">
                      {lang === 'hi' ? '👤 पर्सनल ख़र्च' : '👤 Personal Expense'}
                    </div>
                    <div className={`text-[10px] ${scope === 'personal' ? 'text-purple-100' : 'text-slate-500'}`}>
                      {lang === 'hi' ? 'अलग ट्रैक रहेगा' : 'Self Paid / Private'}
                    </div>
                  </div>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: Clean Direct Amount Field */}
          <div className="space-y-2">
            <label className="block text-xs font-black uppercase tracking-wider text-slate-700">
              {type === 'expense'
                ? (lang === 'hi' ? 'Step 2: राशि (Amount in ₹)' : 'Step 2: Amount (₹)')
                : (lang === 'hi' ? 'Step 1: भेजी राशि (Amount in ₹)' : 'Step 1: Amount (₹)')}
            </label>
            
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-slate-400">
                ₹
              </span>
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full pl-10 pr-16 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-2xl text-3xl font-black text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
              />
              {amount && (
                <button
                  type="button"
                  onClick={() => setAmount('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 bg-slate-200 hover:bg-slate-300 px-2.5 py-1 rounded-lg"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* STEP 3: Mandatory Item Name Input Field + Integrated Voice Button */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Tag size={15} className="text-blue-600" />
                <span>
                  {type === 'expense'
                    ? (lang === 'hi' ? 'Step 3: क्या सामान लिया? (Item Name) *' : 'Step 3: Item / Description *')
                    : (lang === 'hi' ? 'Step 2: विवरण (Details) *' : 'Step 2: Description *')}
                </span>
              </label>
              <span className="text-[10px] font-extrabold text-rose-600 uppercase tracking-wider">
                Mandatory
              </span>
            </div>

            <div className="relative">
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  type === 'expense'
                    ? (lang === 'hi' ? 'जैसे: पनीर व दूध, मां की दवाई, 1kg टमाटर...' : 'e.g. Paneer & Doodh, Tamatar 1kg, Maa ki Dawai')
                    : (lang === 'hi' ? 'जैसे: फोनपे से घर का खर्च भेजा' : 'e.g. Sent via PhonePe for household')
                }
                className="w-full pl-4 pr-12 py-3.5 rounded-2xl border-2 border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
              />

              {/* Mic Icon integrated directly into the input */}
              <button
                type="button"
                onClick={() => (isListening ? stopListening() : startListening('hi-IN'))}
                title="Voice Input"
                className={`cursor-pointer absolute right-2.5 top-1/2 -translate-y-1/2 p-2 rounded-xl text-white transition-all ${
                  isListening
                    ? 'bg-rose-600 animate-pulse shadow-md'
                    : 'bg-blue-600 hover:bg-blue-700 active:scale-95'
                }`}
              >
                {isListening ? <MicOff size={18} /> : <Mic size={18} />}
              </button>
            </div>

            {transcript && (
              <p className="text-xs font-medium text-slate-700 bg-blue-50/80 p-2.5 rounded-xl border border-blue-200 italic flex items-center gap-1.5">
                <Mic size={14} className="text-blue-600 shrink-0" />
                <span>"{transcript}"</span>
              </p>
            )}
          </div>

          {/* Main Action Submit Button */}
          <button
            type="submit"
            className={`w-full cursor-pointer py-4 px-6 rounded-2xl font-black text-sm text-white shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 ${
              type === 'expense'
                ? scope === 'personal'
                  ? 'bg-purple-700 hover:bg-purple-800 shadow-purple-200'
                  : 'bg-rose-600 hover:bg-rose-700 shadow-rose-200'
                : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
            }`}
          >
            <Plus size={20} />
            <span>
              {type === 'expense'
                ? scope === 'personal'
                  ? (lang === 'hi' ? 'पर्सनल ख़र्च सहेजें (Save Personal)' : 'Save Personal Expense')
                  : (lang === 'hi' ? 'फैमिली ख़र्च सहेजें (Save Family)' : 'Save Family Expense')
                : (lang === 'hi' ? 'योगदान दर्ज करें (Save Contribution)' : 'Save Contribution Entry')}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}
