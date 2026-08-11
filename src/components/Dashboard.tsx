import { useState, useMemo } from 'react';
import { Transaction, Language } from '../types';
import {
  Search,
  Trash2,
  Clock,
  User,
  ArrowDownRight,
  ArrowUpRight,
  Home,
  Tag,
  Filter
} from 'lucide-react';

interface DashboardProps {
  transactions: Transaction[];
  onDeleteTransaction?: (id: string) => void;
  lang: Language;
}

type Period = 'today' | 'week' | 'month' | 'all';
type ScopeFilter = 'all' | 'family' | 'personal' | 'contribution';

export default function Dashboard({ transactions, onDeleteTransaction, lang }: DashboardProps) {
  const [period, setPeriod] = useState<Period>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Filtered transactions logic
  const filteredList = useMemo(() => {
    return transactions.filter((t) => {
      // 1. Period filter
      if (period === 'today' && t.date !== todayStr) {
        return false;
      }
      if (period === 'week') {
        const txDate = new Date(t.date).getTime();
        const now = new Date().getTime();
        const diffDays = (now - txDate) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      }
      if (period === 'month') {
        const txMonth = t.date.substring(0, 7);
        const nowMonth = todayStr.substring(0, 7);
        if (txMonth !== nowMonth) return false;
      }

      // 2. Scope / Type filter
      if (scopeFilter === 'family') {
        if (t.type !== 'expense' || t.scope === 'personal') return false;
      } else if (scopeFilter === 'personal') {
        if (t.type !== 'expense' || t.scope !== 'personal') return false;
      } else if (scopeFilter === 'contribution') {
        if (t.type !== 'contribution') return false;
      }

      // 3. Search filter
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchDesc = t.description.toLowerCase().includes(q);
        const matchNotes = (t.notes || '').toLowerCase().includes(q);
        const matchUser = t.addedBy.toLowerCase().includes(q);
        if (!matchDesc && !matchNotes && !matchUser) return false;
      }

      return true;
    });
  }, [transactions, period, scopeFilter, searchTerm, todayStr]);

  // Family Expenses (Deducted from pool)
  const familyExpenses = useMemo(() => {
    return filteredList
      .filter((t) => t.type === 'expense' && t.scope !== 'personal')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredList]);

  // Personal Expenses (Self paid)
  const personalExpenses = useMemo(() => {
    return filteredList
      .filter((t) => t.type === 'expense' && t.scope === 'personal')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredList]);

  // Total Contributions
  const totalContributions = useMemo(() => {
    return filteredList
      .filter((t) => t.type === 'contribution')
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredList]);

  return (
    <div className="space-y-4 max-w-xl mx-auto" id="dashboard-container">
      {/* Time-Based Period Selector Tabs */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-2 shadow-xs">
        <div className="grid grid-cols-4 gap-1">
          {[
            { id: 'today', labelEn: 'Today', labelHi: 'आज' },
            { id: 'week', labelEn: '7 Days', labelHi: '७ दिन' },
            { id: 'month', labelEn: 'This Month', labelHi: 'इस महीने' },
            { id: 'all', labelEn: 'All Time', labelHi: 'सभी' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setPeriod(item.id as Period)}
              className={`cursor-pointer py-2 rounded-xl text-xs font-extrabold transition-all text-center ${
                period === item.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {lang === 'hi' ? item.labelHi : item.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1">
              <Home size={13} />
              {lang === 'hi' ? 'फैमिली ख़र्च' : 'Family Expenses'}
            </span>
            <ArrowDownRight size={16} />
          </div>
          <p className="text-xl font-black text-rose-950">
            ₹{familyExpenses.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-rose-700 font-semibold">
            Joint Pool Deducted
          </p>
        </div>

        <div className="rounded-2xl border border-purple-200 bg-purple-50/70 p-3.5 space-y-1">
          <div className="flex items-center justify-between text-purple-700">
            <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1">
              <User size={13} />
              {lang === 'hi' ? 'पर्सनल ख़र्च' : 'Personal Expenses'}
            </span>
            <ArrowDownRight size={16} />
          </div>
          <p className="text-xl font-black text-purple-950">
            ₹{personalExpenses.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-purple-700 font-semibold">
            Self Paid / Private
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1 sm:col-span-1 col-span-2">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-[11px] font-black uppercase tracking-wider flex items-center gap-1">
              <ArrowUpRight size={13} />
              {lang === 'hi' ? 'प्राप्त योगदान' : 'Total Funds'}
            </span>
            <ArrowUpRight size={16} />
          </div>
          <p className="text-xl font-black text-emerald-950">
            ₹{totalContributions.toLocaleString('en-IN')}
          </p>
          <p className="text-[10px] text-emerald-700 font-semibold">
            From City Brothers
          </p>
        </div>
      </div>

      {/* Scope / Type Filter Pills */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-2.5 space-y-1.5 shadow-xs">
        <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
          <span className="flex items-center gap-1">
            <Filter size={14} className="text-blue-600" />
            <span>{lang === 'hi' ? 'फिल्टर चुनें:' : 'Filter Entries:'}</span>
          </span>
          <button
            onClick={() => setScopeFilter('all')}
            className="text-[10px] font-extrabold text-blue-600 hover:underline cursor-pointer"
          >
            {lang === 'hi' ? 'रिसेट करें' : 'Reset'}
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {[
            { id: 'all', labelHi: 'सभी प्रविष्टियां', labelEn: 'All Entries' },
            { id: 'family', labelHi: '🏠 केवल फैमिली ख़र्च', labelEn: '🏠 Family Expenses' },
            { id: 'personal', labelHi: '👤 केवल पर्सनल ख़र्च', labelEn: '👤 Personal Expenses' },
            { id: 'contribution', labelHi: '💰 केवल भेजा हुआ पैसा', labelEn: '💰 Contributions' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setScopeFilter(item.id as ScopeFilter)}
              className={`cursor-pointer text-xs font-extrabold px-3 py-1.5 rounded-xl shrink-0 transition-all border ${
                scopeFilter === item.id
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {lang === 'hi' ? item.labelHi : item.labelEn}
            </button>
          ))}
        </div>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={lang === 'hi' ? 'सामान का नाम, भाई का नाम या टिप्पणी खोजें...' : 'Search exact item name, note or member name...'}
          className="w-full pl-10 pr-16 py-2.5 bg-white border border-slate-200 rounded-2xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-xs"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400 hover:text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md"
          >
            Clear
          </button>
        )}
      </div>

      {/* Expense Feed List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500 px-1">
          <span>{lang === 'hi' ? 'हिसाब टाइमलाइन (Real-Time Feed)' : 'Real-Time Transaction Feed'}</span>
          <span>{filteredList.length} items</span>
        </div>

        {filteredList.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 bg-white p-8 text-center space-y-2">
            <p className="text-3xl">🛍️</p>
            <p className="text-xs font-bold text-slate-700">
              {lang === 'hi' ? 'कोई हिसाब नहीं मिला' : 'No matching entries found'}
            </p>
            <p className="text-[11px] text-slate-500">
              {lang === 'hi'
                ? 'नया ख़र्च या भेजा हुआ पैसा दर्ज करने के लिए + फॉर्म का उपयोग करें।'
                : 'Try changing your period, filter, or search term.'}
            </p>
          </div>
        ) : (
          filteredList.map((tx) => {
            const isExpense = tx.type === 'expense';
            const isPersonal = isExpense && tx.scope === 'personal';

            return (
              <div
                key={tx.id}
                className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm hover:shadow-md transition-all space-y-2.5 relative"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    {/* Icon Badge */}
                    <div className={`p-3 rounded-2xl text-xl shrink-0 font-bold ${
                      !isExpense
                        ? 'bg-emerald-100 text-emerald-800'
                        : isPersonal
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {!isExpense ? '💰' : isPersonal ? '👤' : '🏠'}
                    </div>

                    <div className="min-w-0">
                      {/* Highlighted Exact Item Name */}
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="text-sm font-black text-slate-900 tracking-tight leading-snug break-words">
                          {tx.description}
                        </h4>
                      </div>

                      {/* User & Date / Time details */}
                      <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5 mt-1 flex-wrap">
                        <span className="flex items-center gap-1 text-slate-700 font-bold">
                          <User size={12} className="text-blue-600" />
                          {tx.addedBy || 'Family Member'}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Clock size={11} className="text-slate-400" />
                          {tx.date} at {tx.time}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Amount and Type Badge */}
                  <div className="text-right shrink-0">
                    <p className={`text-base font-black ${
                      !isExpense
                        ? 'text-emerald-600'
                        : isPersonal
                        ? 'text-purple-700'
                        : 'text-rose-600'
                    }`}>
                      {!isExpense ? '+' : '-'}₹{tx.amount.toLocaleString('en-IN')}
                    </p>

                    {/* Scope Badge: Family / Personal / Contribution */}
                    <span className={`inline-flex items-center gap-1 text-[9px] font-black px-2.5 py-0.5 rounded-full mt-1 border ${
                      !isExpense
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : isPersonal
                        ? 'bg-purple-50 text-purple-800 border-purple-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}>
                      {!isExpense ? (
                        <>💰 {lang === 'hi' ? 'फंड' : 'Contribution'}</>
                      ) : isPersonal ? (
                        <>👤 {lang === 'hi' ? 'पर्सनल ख़र्च' : 'Personal'}</>
                      ) : (
                        <>🏠 {lang === 'hi' ? 'फैमिली ख़र्च' : 'Family'}</>
                      )}
                    </span>
                  </div>
                </div>

                {/* Notes or remarks */}
                {tx.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 p-2.5 rounded-2xl italic">
                    💬 "{tx.notes}"
                  </p>
                )}

                {/* Delete button */}
                {onDeleteTransaction && (
                  <div className="flex justify-end pt-1.5 border-t border-slate-100">
                    <button
                      onClick={() => onDeleteTransaction(tx.id)}
                      className="cursor-pointer text-[10px] font-bold text-rose-500 hover:text-rose-700 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-all"
                    >
                      <Trash2 size={12} />
                      <span>{lang === 'hi' ? 'हटाएं (Delete)' : 'Delete'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
