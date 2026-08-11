import { useState, FormEvent } from 'react';
import { FamilyVault, Transaction, VaultMember, Language } from '../types';
import {
  createFamilyVault,
  joinVaultByCode,
  saveUserProfile,
  UserProfile,
  INITIAL_MEMBERS,
  addVaultMember,
  updateVaultMember,
  deleteVaultMember
} from '../lib/vaultService';
import {
  Wallet,
  Users,
  Copy,
  Check,
  Plus,
  QrCode,
  ShieldCheck,
  Building,
  ArrowUpRight,
  UserCheck,
  X,
  Edit2,
  Trash2,
  UserPlus,
  Lock
} from 'lucide-react';

interface VaultContributionsProps {
  vault: FamilyVault | null;
  transactions: Transaction[];
  members: VaultMember[];
  currentProfile: UserProfile;
  onProfileChange: (p: UserProfile) => void;
  onAddTransaction: (tx: Omit<Transaction, 'id' | 'timestamp' | 'syncStatus'>) => void;
  onVaultSwitched: () => void;
  onLockVault?: () => void;
  lang: Language;
}

export default function VaultContributions({
  vault,
  transactions,
  members,
  currentProfile,
  onProfileChange,
  onAddTransaction,
  onVaultSwitched,
  onLockVault,
  lang,
}: VaultContributionsProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showContributionModal, setShowContributionModal] = useState(false);

  // Manage Members Modal state
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [editingMember, setEditingMember] = useState<VaultMember | null>(null);
  const [memberFormName, setMemberFormName] = useState('');
  const [memberFormLocation, setMemberFormLocation] = useState('');
  const [memberFormRole, setMemberFormRole] = useState<'manager' | 'contributor'>('contributor');

  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [joinLocation, setJoinLocation] = useState('');
  const [joinError, setJoinError] = useState('');

  const [newVaultName, setNewVaultName] = useState('');
  const [newManagerName, setNewManagerName] = useState('');

  const [contribAmount, setContribAmount] = useState('');
  const [contribSender, setContribSender] = useState(currentProfile.name);
  const [contribNotes, setContribNotes] = useState('');

  const memberList = members.length > 0 ? members : INITIAL_MEMBERS;

  const totalContributions = transactions
    .filter((t) => t.type === 'contribution')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalFamilyExpenses = transactions
    .filter((t) => t.type === 'expense' && t.scope !== 'personal')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalPersonalExpenses = transactions
    .filter((t) => t.type === 'expense' && t.scope === 'personal')
    .reduce((sum, t) => sum + t.amount, 0);

  const remainingBalance = totalContributions - totalFamilyExpenses;

  const contributorStats = transactions
    .filter((t) => t.type === 'contribution')
    .reduce((acc, t) => {
      const sender = t.addedBy || 'City Brother';
      acc[sender] = (acc[sender] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

  const handleCopyCode = () => {
    if (vault?.joinCode) {
      navigator.clipboard.writeText(vault.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleJoinVault = async (e: FormEvent) => {
    e.preventDefault();
    setJoinError('');
    if (!joinCode.trim()) {
      setJoinError('Please enter a 6-digit Join Code.');
      return;
    }

    const res = await joinVaultByCode(joinCode, joinName || 'Family Member', joinLocation || 'City');
    if (res) {
      setShowJoinModal(false);
      onVaultSwitched();
    } else {
      setJoinError(lang === 'hi' ? 'अमान्य ६-अंकों का कोड! कृपया अपने परिवार से सही कोड पूछें।' : 'Invalid 6-digit Join Code. Please check with your family.');
    }
  };

  const handleCreateVault = async (e: FormEvent) => {
    e.preventDefault();
    if (!newVaultName.trim()) {
      alert('Please enter a vault name.');
      return;
    }
    await createFamilyVault(newVaultName, newManagerName || 'Managing Brother');
    setShowJoinModal(false);
    onVaultSwitched();
  };

  const handleSaveContribution = (e: FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(contribAmount);
    if (!amt || amt <= 0) {
      alert('Please enter a valid contribution amount.');
      return;
    }

    const now = new Date();
    onAddTransaction({
      vaultId: vault?.id || 'default',
      type: 'contribution',
      amount: amt,
      category: 'contribution',
      description: lang === 'hi' ? 'शहर से भेजा गया पैसा (Fund Transfer)' : 'Fund Transfer sent by Brother',
      notes: contribNotes.trim(),
      addedBy: contribSender.trim() || currentProfile.name,
      date: now.toISOString().split('T')[0],
      time: now.toTimeString().substring(0, 5),
    });

    setContribAmount('');
    setContribNotes('');
    setShowContributionModal(false);
  };

  // Member management handlers
  const handleOpenAddMember = () => {
    setEditingMember(null);
    setMemberFormName('');
    setMemberFormLocation('');
    setMemberFormRole('contributor');
    setShowMemberModal(true);
  };

  const handleOpenEditMember = (m: VaultMember) => {
    setEditingMember(m);
    setMemberFormName(m.name);
    setMemberFormLocation(m.location);
    setMemberFormRole(m.role);
    setShowMemberModal(true);
  };

  const handleSaveMember = async (e: FormEvent) => {
    e.preventDefault();
    if (!memberFormName.trim()) {
      alert(lang === 'hi' ? 'कृपया भाई/सदस्य का नाम दर्ज करें' : 'Please enter member name.');
      return;
    }

    const vId = vault?.id || 'sharma-family-vault-default';

    if (editingMember) {
      await updateVaultMember(editingMember.id, {
        name: memberFormName.trim(),
        location: memberFormLocation.trim() || 'City Brother',
        role: memberFormRole
      });
    } else {
      await addVaultMember(
        vId,
        memberFormName.trim(),
        memberFormLocation.trim() || 'City Brother',
        memberFormRole
      );
    }

    setShowMemberModal(false);
  };

  const handleDeleteMember = async (memberId: string, memberName: string) => {
    if (confirm(lang === 'hi'
      ? `क्या आप वाकई "${memberName}" को फैमिली वॉल्ट से हटाना चाहते हैं?`
      : `Are you sure you want to remove "${memberName}" from the Family Vault?`)) {
      await deleteVaultMember(memberId);
    }
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto" id="vault-contributions-container">
      {/* Top Vault Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white shadow-md relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex items-start justify-between relative z-10">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-400/30">
              <ShieldCheck size={12} /> {lang === 'hi' ? 'फैमिली वॉल्ट (Joint Ledger)' : 'Joint Family Vault'}
            </span>
            <h2 className="text-xl font-black tracking-tight mt-1.5 text-white">
              {vault?.name || 'Sharma Family Joint Ledger'}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Manager: <span className="text-blue-300 font-bold">{vault?.managerName || 'Ramesh Kumar (Gaon)'}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onLockVault && (
              <button
                onClick={onLockVault}
                className="cursor-pointer bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/30 p-2.5 rounded-2xl transition-all flex items-center gap-1.5 text-xs font-bold"
                title={lang === 'hi' ? 'वॉल्ट लॉक करें (Lock Vault)' : 'Lock Vault / Logout'}
              >
                <Lock size={15} className="text-rose-400" />
                <span>{lang === 'hi' ? 'लॉक करें' : 'Lock'}</span>
              </button>
            )}

            <button
              onClick={() => setShowJoinModal(true)}
              className="cursor-pointer bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-2xl transition-all border border-white/10 flex items-center gap-1.5 text-xs font-bold"
            >
              <Users size={16} />
              <span>Switch / Join</span>
            </button>
          </div>
        </div>

        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2 relative z-10">
          <div>
            <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">
              {lang === 'hi' ? '६-अंकों का ज्वाइन कोड (Join Code)' : '6-Digit Join Code'}
            </p>
            <p className="text-xl font-black font-mono tracking-wider text-blue-400 mt-0.5">
              {vault?.joinCode || '884920'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyCode}
              className="cursor-pointer bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition-all active:scale-95 shadow-sm"
            >
              {copiedCode ? <Check size={14} /> : <Copy size={14} />}
              <span>{copiedCode ? 'Copied!' : 'Copy Code'}</span>
            </button>

            <button
              onClick={() => setShowQr(!showQr)}
              className="cursor-pointer bg-white/10 hover:bg-white/20 text-white p-2 rounded-xl transition-all border border-white/10"
              title="Show QR Code"
            >
              <QrCode size={16} />
            </button>
          </div>
        </div>

        {showQr && (
          <div className="mt-3 p-4 bg-white rounded-2xl text-slate-900 text-center space-y-2 animate-fadeIn">
            <p className="text-xs font-bold text-slate-700">Scan to Join Family Vault</p>
            <div className="bg-slate-100 p-4 rounded-xl inline-block border border-slate-200">
              <div className="w-32 h-32 bg-slate-900 mx-auto rounded-lg flex items-center justify-center text-white text-3xl font-black font-mono">
                {vault?.joinCode || '884920'}
              </div>
            </div>
            <p className="text-[10px] text-slate-500">
              Share code <strong className="text-blue-600">{vault?.joinCode || '884920'}</strong> with brothers
            </p>
          </div>
        )}
      </div>

      {/* Cash Balance Breakdown */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Wallet size={20} className="text-blue-600" />
            <h3 className="text-sm font-black text-slate-900">
              {lang === 'hi' ? 'बैलेंस व हिसाब विवरण' : 'Joint Family Cash Balance'}
            </h3>
          </div>
          <button
            onClick={() => setShowContributionModal(true)}
            className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl font-extrabold text-xs flex items-center gap-1 transition-all active:scale-95 shadow-sm"
          >
            <Plus size={14} />
            <span>{lang === 'hi' ? '+ पैसा भेजें (Add Fund)' : '+ Log Contribution'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 space-y-0.5">
            <p className="text-[10px] font-black uppercase text-emerald-700 tracking-wider">
              {lang === 'hi' ? 'प्राप्त फंड' : 'Funds Sent'}
            </p>
            <p className="text-lg font-black text-emerald-950">
              ₹{totalContributions.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-emerald-700 font-semibold">City Contributions</p>
          </div>

          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-3 space-y-0.5">
            <p className="text-[10px] font-black uppercase text-rose-700 tracking-wider">
              {lang === 'hi' ? 'फैमिली ख़र्च' : 'Family Expenses'}
            </p>
            <p className="text-lg font-black text-rose-950">
              ₹{totalFamilyExpenses.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-rose-700 font-semibold">Joint Pool Deducted</p>
          </div>

          <div className="rounded-2xl bg-purple-50 border border-purple-200 p-3 space-y-0.5">
            <p className="text-[10px] font-black uppercase text-purple-700 tracking-wider">
              {lang === 'hi' ? 'पर्सनल ख़र्च' : 'Personal Expenses'}
            </p>
            <p className="text-lg font-black text-purple-950">
              ₹{totalPersonalExpenses.toLocaleString('en-IN')}
            </p>
            <p className="text-[10px] text-purple-700 font-semibold">Self Paid / Private</p>
          </div>

          <div className={`rounded-2xl border p-3 space-y-0.5 ${
            remainingBalance >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-amber-50 border-amber-200'
          }`}>
            <p className={`text-[10px] font-black uppercase tracking-wider ${
              remainingBalance >= 0 ? 'text-blue-700' : 'text-amber-800'
            }`}>
              {lang === 'hi' ? 'शेष नगद' : 'Cash Balance'}
            </p>
            <p className={`text-lg font-black ${
              remainingBalance >= 0 ? 'text-blue-950' : 'text-amber-950'
            }`}>
              ₹{remainingBalance.toLocaleString('en-IN')}
            </p>
            <p className={`text-[10px] font-semibold ${
              remainingBalance >= 0 ? 'text-blue-700' : 'text-amber-800'
            }`}>
              In Hand (Gaon)
            </p>
          </div>
        </div>
      </div>

      {/* MANAGE MEMBERS / EDIT BROTHERS SECTION */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-sm space-y-4" id="manage-members-section">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Users size={18} className="text-blue-600" />
              <span>{lang === 'hi' ? 'भाइयों की सूची का प्रबंधन (Manage Members)' : 'Manage Members / Edit Brothers'}</span>
            </h3>
            <p className="text-[11px] text-slate-500 font-medium">
              {lang === 'hi' ? 'भाई जोड़ें, नाम या स्थान बदलें' : 'Add brothers, update profiles or locations'}
            </p>
          </div>

          <button
            onClick={handleOpenAddMember}
            className="cursor-pointer bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-xl font-extrabold text-xs flex items-center gap-1.5 transition-all shadow-sm active:scale-95 shrink-0"
          >
            <UserPlus size={15} />
            <span>{lang === 'hi' ? '+ भाई जोड़ें' : '+ Add Brother'}</span>
          </button>
        </div>

        {/* Members Cards List */}
        <div className="space-y-2.5">
          {memberList.map((m) => {
            const isCurrent = currentProfile.name === m.name;
            return (
              <div
                key={m.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-blue-50/70 border-blue-300 ring-1 ring-blue-400/30'
                    : 'bg-slate-50/90 border-slate-200/80 hover:bg-slate-100/80'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 shadow-xs ${
                    m.role === 'manager'
                      ? 'bg-blue-600 text-white'
                      : 'bg-emerald-600 text-white'
                  }`}>
                    {m.name.charAt(0)}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-xs font-black text-slate-900 tracking-tight">{m.name}</p>
                      {isCurrent && (
                        <span className="text-[9px] font-extrabold bg-blue-600 text-white px-2 py-0.2 rounded-full">
                          Active Profile
                        </span>
                      )}
                      <span className={`text-[9px] font-extrabold px-2 py-0.2 rounded-full border ${
                        m.role === 'manager'
                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                          : 'bg-emerald-100 text-emerald-800 border-emerald-200'
                      }`}>
                        {m.role === 'manager' ? (lang === 'hi' ? 'प्रबंधक (Gaon)' : 'Manager') : (lang === 'hi' ? 'शहर का भाई' : 'Contributor')}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                      📍 {m.location}
                    </p>
                  </div>
                </div>

                {/* Member Action Controls */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => {
                        const p: UserProfile = {
                          name: m.name,
                          location: m.location,
                          role: m.role,
                        };
                        saveUserProfile(p);
                        onProfileChange(p);
                      }}
                      className="cursor-pointer bg-white hover:bg-blue-50 text-blue-700 border border-slate-200 hover:border-blue-300 px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all"
                    >
                      {lang === 'hi' ? 'चुनें' : 'Select'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenEditMember(m)}
                    className="cursor-pointer p-1.5 rounded-xl bg-white hover:bg-slate-200 text-slate-700 border border-slate-200 transition-all"
                    title={lang === 'hi' ? 'एडिट करें (Edit)' : 'Edit Member'}
                  >
                    <Edit2 size={14} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteMember(m.id, m.name)}
                    className="cursor-pointer p-1.5 rounded-xl bg-white hover:bg-rose-100 text-rose-600 border border-slate-200 hover:border-rose-300 transition-all"
                    title={lang === 'hi' ? 'हटाएं (Delete)' : 'Delete Member'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Contribution Breakdown by Brother */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h4 className="text-xs font-black text-slate-800 flex items-center gap-2">
            <Building size={16} className="text-indigo-600" />
            <span>{lang === 'hi' ? 'भाइयों द्वारा भेजा गया योगदान (Contributor Breakdown)' : 'Contribution Breakdown by Brother'}</span>
          </h4>
          <span className="text-[10px] text-slate-500 font-semibold">
            {Object.keys(contributorStats).length} contributors
          </span>
        </div>

        {Object.keys(contributorStats).length === 0 ? (
          <p className="text-xs text-slate-500 italic p-3 text-center">
            No city contributions recorded yet. Tap "+ Log Contribution" above.
          </p>
        ) : (
          <div className="space-y-2">
            {Object.entries(contributorStats).map(([sender, amount]) => (
              <div
                key={sender}
                className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-200/80 hover:bg-slate-100 transition-all"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-800 font-black text-xs flex items-center justify-center">
                    {sender.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-900">{sender}</p>
                    <p className="text-[10px] text-slate-500">City Contributor</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-sm font-black text-emerald-700">₹{amount.toLocaleString('en-IN')}</p>
                  <p className="text-[9px] text-slate-400 font-bold">Verified Fund</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Active Profile Selection */}
      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-black text-slate-800 flex items-center gap-2">
            <UserCheck size={16} className="text-blue-600" />
            <span>{lang === 'hi' ? 'आपकी प्रोफ़ाइल पहचान (Current Profile)' : 'Your Active Profile'}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {memberList.map((m) => {
            const isCurrent = currentProfile.name === m.name;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  const p: UserProfile = {
                    name: m.name,
                    location: m.location,
                    role: m.role,
                  };
                  saveUserProfile(p);
                  onProfileChange(p);
                }}
                className={`cursor-pointer p-3 rounded-2xl border text-left transition-all flex items-center justify-between ${
                  isCurrent
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-slate-50 border-slate-200/80 text-slate-800 hover:bg-slate-100'
                }`}
              >
                <div>
                  <p className="text-xs font-black">{m.name}</p>
                  <p className={`text-[10px] ${isCurrent ? 'text-blue-100' : 'text-slate-500'}`}>
                    {m.location}
                  </p>
                </div>
                {isCurrent && <Check size={16} className="text-white shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* MODAL: ADD / EDIT BROHER PROFILE */}
      {showMemberModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Users size={18} className="text-blue-600" />
                <span>
                  {editingMember
                    ? (lang === 'hi' ? 'भाई की प्रोफ़ाइल बदलें (Edit Profile)' : 'Edit Brother Profile')
                    : (lang === 'hi' ? 'नया भाई/सदस्य जोड़ें (Add Brother)' : 'Add New Brother')}
                </span>
              </h3>
              <button
                onClick={() => setShowMemberModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveMember} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'भाई/सदस्य का नाम *' : 'Brother / Member Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={memberFormName}
                  onChange={(e) => setMemberFormName(e.target.value)}
                  placeholder={lang === 'hi' ? 'जैसे: विकास शर्मा' : 'e.g. Vikas Sharma'}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'स्थान व विवरण (Location / Details) *' : 'Location & Role Details *'}
                </label>
                <input
                  type="text"
                  required
                  value={memberFormLocation}
                  onChange={(e) => setMemberFormLocation(e.target.value)}
                  placeholder={lang === 'hi' ? 'जैसे: पुणे (City Brother) या गाँव (Manager)' : 'e.g. Pune (City Brother) or Gaon (Local Manager)'}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {lang === 'hi' ? 'रोल / जिम्मेदारी' : 'Vault Role'}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMemberFormRole('contributor')}
                    className={`cursor-pointer p-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                      memberFormRole === 'contributor'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {lang === 'hi' ? 'शहर का भाई (Contributor)' : 'City Contributor'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setMemberFormRole('manager')}
                    className={`cursor-pointer p-2.5 rounded-xl text-xs font-extrabold border transition-all ${
                      memberFormRole === 'manager'
                        ? 'bg-blue-600 text-white border-blue-600'
                        : 'bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    {lang === 'hi' ? 'गाँव प्रबंधक (Manager)' : 'Gaon Manager'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-black text-xs py-3.5 rounded-2xl transition-all shadow-md active:scale-95 mt-2"
              >
                {editingMember
                  ? (lang === 'hi' ? 'प्रोफ़ाइल सहेजें (Update)' : 'Update Brother Profile')
                  : (lang === 'hi' ? 'भाई जोड़ें (Save)' : 'Save Brother Profile')}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Switch / Join Vault Modal */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Users size={18} className="text-blue-600" />
                <span>Join or Create Family Vault</span>
              </h3>
              <button
                onClick={() => setShowJoinModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleJoinVault} className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <h4 className="text-xs font-black text-slate-800">
                1. Join Existing Vault with 6-Digit Code
              </h4>
              <input
                type="text"
                maxLength={6}
                placeholder={lang === 'hi' ? '६-अंकों का कोड दर्ज करें' : 'Enter 6-digit Join Code'}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-mono text-center text-lg font-black tracking-widest focus:ring-2 focus:ring-blue-500 outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={joinName}
                  onChange={(e) => setJoinName(e.target.value)}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
                <input
                  type="text"
                  placeholder="City / Role"
                  value={joinLocation}
                  onChange={(e) => setJoinLocation(e.target.value)}
                  className="p-2 rounded-xl border border-slate-200 bg-white text-xs"
                />
              </div>

              {joinError && <p className="text-[11px] font-bold text-rose-600">{joinError}</p>}

              <button
                type="submit"
                className="w-full cursor-pointer bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs py-2.5 rounded-xl transition-all shadow-sm"
              >
                Join Vault
              </button>
            </form>

            <div className="relative text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-white px-2">
                OR
              </span>
            </div>

            <form onSubmit={handleCreateVault} className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
              <h4 className="text-xs font-black text-slate-800">
                2. Create New Family Vault
              </h4>
              <input
                type="text"
                placeholder="Vault Name (e.g. Verma Family Ledger)"
                value={newVaultName}
                onChange={(e) => setNewVaultName(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              <input
                type="text"
                placeholder="Manager Name (e.g. Ramesh Kumar)"
                value={newManagerName}
                onChange={(e) => setNewManagerName(e.target.value)}
                className="w-full p-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
              <button
                type="submit"
                className="w-full cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs py-2.5 rounded-xl transition-all shadow-sm"
              >
                Create New Vault
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Log Contribution Modal */}
      {showContributionModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <ArrowUpRight size={18} className="text-emerald-600" />
                <span>Log Contribution / Send Funds</span>
              </h3>
              <button
                onClick={() => setShowContributionModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveContribution} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Amount Sent (₹)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  placeholder="10000"
                  value={contribAmount}
                  onChange={(e) => setContribAmount(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xl font-black text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Sender Name / Brother
                </label>
                <input
                  type="text"
                  required
                  value={contribSender}
                  onChange={(e) => setContribSender(e.target.value)}
                  placeholder="e.g. Suresh Sharma (Mumbai)"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes (e.g. Sent via PhonePe)
                </label>
                <input
                  type="text"
                  value={contribNotes}
                  onChange={(e) => setContribNotes(e.target.value)}
                  placeholder="UPI transaction note"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3.5 rounded-2xl transition-all shadow-md active:scale-95"
              >
                Save Contribution Entry
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
