import { useState, ChangeEvent, FormEvent } from 'react';
import { Transaction, FamilyVault, Language } from '../types';
import { exportTransactionsToCSV, printMonthlyAuditSummary } from '../lib/exportUtils';
import {
  getGFormConfig,
  saveGFormConfig
} from '../lib/gformSync';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Upload,
  Wifi,
  WifiOff,
  HelpCircle,
  ExternalLink,
  CheckCircle2,
  FileCode,
  Sparkles,
  Settings
} from 'lucide-react';

interface SyncStatusProps {
  transactions: Transaction[];
  vault: FamilyVault | null;
  isOnline: boolean;
  pendingCount: number;
  onImportTransactions?: (txs: Transaction[]) => void;
  lang: Language;
}

export default function SyncStatus({
  transactions,
  vault,
  isOnline,
  pendingCount,
  onImportTransactions,
  lang,
}: SyncStatusProps) {
  const [gformConfig, setGformConfig] = useState(getGFormConfig());
  const [showFormSettings, setShowFormSettings] = useState(false);
  const [saveNotice, setSaveNotice] = useState(false);

  const activeVault = vault || {
    id: 'sharma-family-vault',
    name: 'Sharma Family Joint Ledger',
    joinCode: '884920',
    managerName: 'Ramesh Kumar (Gaon)',
    createdAt: Date.now(),
    createdBy: 'Ramesh Kumar',
  };

  const handleExportCSV = () => {
    exportTransactionsToCSV(transactions, activeVault.name);
  };

  const handlePrintPdf = () => {
    printMonthlyAuditSummary(transactions, activeVault);
  };

  const handleOpenGoogleSheet = () => {
    if (gformConfig.trusteeSheetUrl) {
      window.open(gformConfig.trusteeSheetUrl, '_blank', 'noopener,noreferrer');
    } else {
      setShowFormSettings(true);
      alert('Please configure your Family Google Sheet URL below.');
    }
  };

  const handleSaveGFormSettings = (e: FormEvent) => {
    e.preventDefault();
    saveGFormConfig(gformConfig);
    setSaveNotice(true);
    setTimeout(() => setSaveNotice(false), 2500);
  };

  const handleJsonExport = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(transactions, null, 2)
    )}`;
    const link = document.createElement('a');
    link.href = jsonString;
    link.download = `Family_Hisaab_Backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const handleJsonImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target?.result as string);
        if (Array.isArray(parsed) && onImportTransactions) {
          onImportTransactions(parsed);
          alert(`Successfully imported ${parsed.length} entries!`);
        } else {
          alert('Invalid backup JSON format.');
        }
      } catch (err) {
        alert('Failed to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-4 max-w-xl mx-auto" id="sync-export-container">
      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi size={20} className="text-emerald-600" />
            ) : (
              <WifiOff size={20} className="text-amber-500" />
            )}
            <div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                {isOnline
                  ? (lang === 'hi' ? 'क्लाउड सिंक चालू है (Firestore Live)' : 'Firestore Cloud Sync Active')
                  : (lang === 'hi' ? 'ऑफ़लाइन मोड (IndexedDB Saved)' : 'Offline Mode (IndexedDB Saved)')}
              </h3>
              <p className="text-[10px] text-slate-500">
                {isOnline
                  ? 'All entries are synced in real-time across all family members.'
                  : 'Your offline entries will sync automatically as soon as internet connects.'}
              </p>
            </div>
          </div>

          <span className={`text-[10px] font-extrabold px-3 py-1 rounded-full border ${
            isOnline
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            {isOnline ? 'Online' : `${pendingCount} Saved Offline`}
          </span>
        </div>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-700 to-slate-900 p-5 text-white shadow-md relative overflow-hidden">
        <div className="flex items-start justify-between relative z-10">
          <div>
            <span className="inline-flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
              <Sparkles size={11} /> Family Budget Tracker
            </span>
            <h3 className="text-base font-black tracking-tight mt-1 flex items-center gap-2">
              <FileSpreadsheet size={20} className="text-emerald-300" />
              Family Live Google Sheet
            </h3>
            <p className="text-[11px] text-emerald-100/90 leading-snug mt-1">
              View live family budget entries and income records updated directly in Google Sheets.
            </p>
          </div>
        </div>

        <div className="mt-4 pt-1 relative z-10">
          <button
            onClick={handleOpenGoogleSheet}
            className="w-full cursor-pointer flex items-center justify-center gap-2 bg-white hover:bg-emerald-50 text-emerald-950 font-extrabold py-3 px-4 rounded-xl text-xs transition-all shadow-md active:scale-[0.99]"
          >
            <FileSpreadsheet size={16} className="text-emerald-600" />
            <span>📊 Open Family Google Sheet</span>
            <ExternalLink size={14} className="text-emerald-700 ml-1" />
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Download size={16} className="text-blue-600" />
          <span>{lang === 'hi' ? 'रिपोर्ट डाउनलोड व एक्सपोर्ट करें' : 'Multi-Format Export & Reports'}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            onClick={handleExportCSV}
            className="cursor-pointer p-4 rounded-2xl border border-slate-200/90 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-left transition-all space-y-1 active:scale-95 group"
          >
            <div className="flex items-center justify-between text-blue-600">
              <FileSpreadsheet size={20} />
              <span className="text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md">
                CSV / Excel
              </span>
            </div>
            <p className="text-xs font-black text-slate-900 group-hover:text-blue-700">
              {lang === 'hi' ? '1-क्लिक एक्ससेल एक्सपोर्ट (.CSV)' : '1-Click Excel / CSV Export'}
            </p>
            <p className="text-[10px] text-slate-500">
              Download clean spreadsheet ready for Excel or Google Sheets.
            </p>
          </button>

          <button
            onClick={handlePrintPdf}
            className="cursor-pointer p-4 rounded-2xl border border-slate-200/90 bg-slate-50 hover:bg-purple-50 hover:border-purple-300 text-left transition-all space-y-1 active:scale-95 group"
          >
            <div className="flex items-center justify-between text-purple-600">
              <Printer size={20} />
              <span className="text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-700 px-2 py-0.5 rounded-md">
                PDF / Print
              </span>
            </div>
            <p className="text-xs font-black text-slate-900 group-hover:text-purple-700">
              {lang === 'hi' ? 'मासिक पीडीएफ ऑडिट रिपोर्ट' : 'Monthly Family Audit (PDF)'}
            </p>
            <p className="text-[10px] text-slate-500">
              Printable summary formatted for family monthly reviews.
            </p>
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <FileCode size={16} className="text-amber-600" />
          <span>{lang === 'hi' ? 'ऑफ़लाइन लोकल फाइल बैकअप' : 'Offline JSON File Backup'}</span>
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={handleJsonExport}
            className="cursor-pointer py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all"
          >
            <Download size={14} />
            <span>Export JSON</span>
          </button>

          <label className="cursor-pointer py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all">
            <Upload size={14} />
            <span>Import JSON</span>
            <input type="file" accept=".json" onChange={handleJsonImport} className="hidden" />
          </label>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200/90 bg-white p-4 shadow-sm space-y-3">
        <button
          onClick={() => setShowFormSettings(!showFormSettings)}
          className="w-full flex items-center justify-between text-xs font-black text-slate-800 cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <Settings size={16} className="text-slate-600" />
            <span>Optional Google Form Background Sync Settings</span>
          </div>
          <span className="text-[10px] font-bold text-blue-600">
            {showFormSettings ? 'Hide Settings' : 'Configure'}
          </span>
        </button>

        {showFormSettings && (
          <form onSubmit={handleSaveGFormSettings} className="space-y-3 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Google Form Action URL:
              </label>
              <input
                type="url"
                value={gformConfig.formActionUrl}
                onChange={(e) => setGformConfig({ ...gformConfig, formActionUrl: e.target.value })}
                placeholder="https://docs.google.com/forms/d/e/.../formResponse"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Family Live Google Sheet URL:
              </label>
              <input
                type="url"
                value={gformConfig.trusteeSheetUrl}
                onChange={(e) => setGformConfig({ ...gformConfig, trusteeSheetUrl: e.target.value })}
                placeholder="https://docs.google.com/spreadsheets/d/.../edit"
                className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:ring-2 focus:ring-blue-500 outline-none"
              />
            </div>

            {saveNotice && (
              <p className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 size={14} /> Saved Settings Successfully!
              </p>
            )}

            <button
              type="submit"
              className="w-full cursor-pointer bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs py-2.5 rounded-xl transition-all"
            >
              Save Google Form Configuration
            </button>
          </form>
        )}
      </div>

      <div className="rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-slate-800 font-bold text-xs border-b border-slate-100 pb-2">
          <HelpCircle size={16} className="text-blue-600" />
          <span>Family Auto-Sync & Backup Guide (हिंदी / English)</span>
        </div>

        <div className="space-y-2 text-xs text-slate-600">
          <p className="font-bold text-slate-800 text-[11px] uppercase tracking-wider text-blue-600">
            🇬🇧 How Family Hisaab Sync Works:
          </p>
          <ul className="space-y-1.5 text-[11px] leading-relaxed">
            <li>• <strong>Offline Firestore Cache:</strong> 100% data entry works without internet connection in gaon.</li>
            <li>• <strong>Automatic Sync:</strong> Real-time background sync updates all brothers as soon as network is restored.</li>
            <li>• <strong>Joint Vault Code:</strong> Share 6-digit Join Code with brothers to link all devices instantly.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
