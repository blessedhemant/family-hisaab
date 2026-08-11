import { Transaction } from '../types';
import { HisaabDB } from './db';

export interface GFormConfig {
  formUrl: string; // Google Form response URL
  formActionUrl: string; // Alias
  entryDate: string; // e.g. entry.1234567
  entryType: string; // e.g. entry.2345678 (Contribution / Expense)
  entryCategory: string; // e.g. entry.3456789 (Description / Category)
  entryAmount: string; // e.g. entry.4567890 (Amount)
  entryNotes: string; // e.g. entry.5678901 (Notes)
  trusteeSheetUrl: string; // Live Google Sheet URL for family
}

export const getGFormConfig = (): GFormConfig => {
  const url = localStorage.getItem('hisaab_gform_url') || '';
  return {
    formUrl: url,
    formActionUrl: url,
    entryDate: localStorage.getItem('hisaab_entry_date') || '',
    entryType: localStorage.getItem('hisaab_entry_type') || '',
    entryCategory: localStorage.getItem('hisaab_entry_category') || '',
    entryAmount: localStorage.getItem('hisaab_entry_amount') || '',
    entryNotes: localStorage.getItem('hisaab_entry_notes') || '',
    trusteeSheetUrl: localStorage.getItem('hisaab_trustee_sheet_url') || '',
  };
};

export const saveGFormConfig = (config: GFormConfig) => {
  let cleanUrl = (config.formActionUrl || config.formUrl).trim();
  if (cleanUrl.endsWith('/viewform')) {
    cleanUrl = cleanUrl.replace(/\/viewform$/, '/formResponse');
  } else if (!cleanUrl.endsWith('/formResponse') && cleanUrl.includes('/forms/d/e/')) {
    cleanUrl = cleanUrl.replace(/\/+$/, '') + '/formResponse';
  }

  localStorage.setItem('hisaab_gform_url', cleanUrl);
  localStorage.setItem('hisaab_entry_date', config.entryDate.trim());
  localStorage.setItem('hisaab_entry_type', config.entryType.trim());
  localStorage.setItem('hisaab_entry_category', config.entryCategory.trim());
  localStorage.setItem('hisaab_entry_amount', config.entryAmount.trim());
  localStorage.setItem('hisaab_entry_notes', config.entryNotes.trim());
  localStorage.setItem('hisaab_trustee_sheet_url', config.trusteeSheetUrl.trim());
};

export const isGFormConfigured = (): boolean => {
  const config = getGFormConfig();
  return Boolean(config.formUrl && (config.entryAmount || config.entryCategory));
};

export const formatEntryKey = (key: string) => {
  const trimmed = key.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('entry.') ? trimmed : `entry.${trimmed}`;
};

export const submitTransactionToGForm = async (tx: Transaction): Promise<boolean> => {
  const config = getGFormConfig();
  if (!config.formUrl) return false;

  const params = new URLSearchParams();

  if (config.entryDate) {
    params.append(formatEntryKey(config.entryDate), `${tx.date} ${tx.time}`);
  }
  if (config.entryType) {
    params.append(formatEntryKey(config.entryType), tx.type === 'contribution' ? 'Contribution' : 'Expense');
  }
  if (config.entryCategory) {
    params.append(formatEntryKey(config.entryCategory), tx.description);
  }
  if (config.entryAmount) {
    params.append(formatEntryKey(config.entryAmount), String(tx.amount));
  }
  if (config.entryNotes) {
    const note = tx.notes || (tx.category ? String(tx.category) : '');
    params.append(formatEntryKey(config.entryNotes), note);
  }

  try {
    await fetch(config.formUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    return true;
  } catch (err) {
    console.error('Failed to post transaction to Google Form:', err);
    return false;
  }
};

export const syncPendingTransactionsToGForm = async (): Promise<{ syncedCount: number; remainingPending: number }> => {
  if (!navigator.onLine || !isGFormConfigured()) {
    const all = await HisaabDB.getAll();
    const pending = all.filter((t) => t.syncStatus === 'pending').length;
    return { syncedCount: 0, remainingPending: pending };
  }

  const all = await HisaabDB.getAll();
  const pendingTxList = all.filter((t) => t.syncStatus === 'pending');

  let syncedCount = 0;
  for (const tx of pendingTxList) {
    const success = await submitTransactionToGForm(tx);
    if (success) {
      tx.syncStatus = 'synced';
      await HisaabDB.save(tx);
      syncedCount++;
    }
  }

  const updatedAll = await HisaabDB.getAll();
  const remainingPending = updatedAll.filter((t) => t.syncStatus === 'pending').length;

  return { syncedCount, remainingPending };
};
