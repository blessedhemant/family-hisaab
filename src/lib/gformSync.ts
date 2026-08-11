import { Transaction } from '../types';
import { HisaabDB } from './db';

export interface GFormConfig {
  webAppUrl: string; // Google Apps Script Web App URL
  formUrl: string; // Google Form response URL
  formActionUrl: string; // Alias
  entryDate: string; // e.g. entry.1234567
  entryType: string; // e.g. entry.2345678 (Contribution / Expense)
  entryCategory: string; // e.g. entry.3456789 (Description / Category)
  entryAmount: string; // e.g. entry.4567890 (Amount)
  entryNotes: string; // e.g. entry.5678901 (Notes)
  trusteeSheetUrl: string; // Live Google Sheet URL for family
}

export const GOOGLE_APPS_SCRIPT_CODE = `// ==========================================
// FAMILY HISAAB - GOOGLE APPS SCRIPT (Code.gs)
// Automatically syncs transactions to Google Sheet
// ==========================================

function doPost(e) {
  try {
    var contents = e.postData.contents;
    var data = JSON.parse(contents);
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return ContentService.createTextOutput(JSON.stringify({ result: "error", message: "No active spreadsheet found" }))
        .setMimeType(ContentService.MimeType.JSON);
    }
    var sheet = ss.getActiveSheet();
    
    // Auto Create Headers if sheet is empty
    if (sheet.getLastRow() === 0) {
      sheet.appendRow([
        "Timestamp",
        "Member Name",
        "Location",
        "Category",
        "Item Description",
        "Amount (₹)",
        "Vault Balance",
        "Vault Code"
      ]);
      var headerRange = sheet.getRange(1, 1, 1, 8);
      headerRange.setFontWeight("bold");
      headerRange.setBackground("#1e293b"); // Slate 800
      headerRange.setFontColor("#ffffff");
      headerRange.setHorizontalAlignment("center");
    }

    var timestamp = data.timestamp 
      ? Utilities.formatDate(new Date(data.timestamp), "GMT+05:30", "dd/MM/yyyy HH:mm:ss")
      : Utilities.formatDate(new Date(), "GMT+05:30", "dd/MM/yyyy HH:mm:ss");
      
    var memberName = data.memberName || data.member || "Family Member";
    var location = data.location || "Local";
    var category = data.category || (data.type === 'contribution' ? 'Vault Contribution' : 'Expense');
    var description = data.description || "";
    var amount = data.type === 'expense' ? -Math.abs(Number(data.amount) || 0) : Math.abs(Number(data.amount) || 0);
    var vaultBalance = data.vaultBalance || "";
    var vaultCode = data.vaultCode || data.vaultId || "";

    sheet.appendRow([
      timestamp,
      memberName,
      location,
      category,
      description,
      amount,
      vaultBalance,
      vaultCode
    ]);

    return ContentService.createTextOutput(JSON.stringify({ result: "success" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ result: "error", message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput("Family Hisaab Web App Real-Time Sync is Active!");
}
`;

export const getGFormConfig = (): GFormConfig => {
  const url = localStorage.getItem('hisaab_gform_url') || '';
  return {
    webAppUrl: localStorage.getItem('hisaab_webapp_url') || '',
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

  localStorage.setItem('hisaab_webapp_url', (config.webAppUrl || '').trim());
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
  return Boolean(config.webAppUrl || (config.formUrl && (config.entryAmount || config.entryCategory)));
};

export const formatEntryKey = (key: string) => {
  const trimmed = key.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('entry.') ? trimmed : `entry.${trimmed}`;
};

export const submitTransactionToWebApp = async (tx: Transaction): Promise<boolean> => {
  const config = getGFormConfig();
  if (!config.webAppUrl) return false;

  try {
    const payload = {
      timestamp: tx.timestamp || Date.now(),
      date: tx.date,
      time: tx.time,
      memberName: tx.addedBy || 'Family Member',
      location: tx.scope === 'personal' ? 'Personal' : 'Gaon/City',
      category: tx.categoryLabelEn || tx.category || (tx.type === 'contribution' ? 'Vault Contribution' : 'Expense'),
      description: tx.description,
      amount: tx.amount,
      type: tx.type,
      vaultCode: tx.vaultId || '',
    };

    await fetch(config.webAppUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    return true;
  } catch (err) {
    console.error('Failed to post transaction to Google Web App URL:', err);
    return false;
  }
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
    let success = false;
    if (getGFormConfig().webAppUrl) {
      success = await submitTransactionToWebApp(tx);
    }
    if (!success && getGFormConfig().formUrl) {
      success = await submitTransactionToGForm(tx);
    }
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

