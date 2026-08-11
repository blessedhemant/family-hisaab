export type ExpenseCategory =
  | 'doodh'
  | 'sabzi'
  | 'kirana'
  | 'dawai'
  | 'dhobi'
  | 'utility'
  | 'other';

export interface CategoryInfo {
  id: ExpenseCategory;
  labelEn: string;
  labelHi: string;
  icon: string;
  color: string;
  bgColor: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'doodh', labelEn: 'Doodh / Milk', labelHi: 'दूध', icon: '🥛', color: 'text-blue-600', bgColor: 'bg-blue-50 border-blue-200' },
  { id: 'sabzi', labelEn: 'Sabzi / Veggies', labelHi: 'सब्जी', icon: '🥦', color: 'text-emerald-600', bgColor: 'bg-emerald-50 border-emerald-200' },
  { id: 'kirana', labelEn: 'Kirana / Grocery', labelHi: 'किराना', icon: '🛒', color: 'text-amber-600', bgColor: 'bg-amber-50 border-amber-200' },
  { id: 'dawai', labelEn: 'Dawai / Medicine', labelHi: 'दवाई', icon: '💊', color: 'text-rose-600', bgColor: 'bg-rose-50 border-rose-200' },
  { id: 'dhobi', labelEn: 'Dhobi / Maid / Nai', labelHi: 'धोबी / सफाई / नाई', icon: '🧺', color: 'text-purple-600', bgColor: 'bg-purple-50 border-purple-200' },
  { id: 'utility', labelEn: 'Utility / Electricity', labelHi: 'बिजली / बिल', icon: '💡', color: 'text-indigo-600', bgColor: 'bg-indigo-50 border-indigo-200' },
  { id: 'other', labelEn: 'Other Expense', labelHi: 'अन्य खर्च', icon: '📦', color: 'text-slate-600', bgColor: 'bg-slate-50 border-slate-200' },
];

export interface Transaction {
  id: string;
  vaultId: string;
  type: 'expense' | 'contribution';
  scope?: 'family' | 'personal'; // 'family' (Joint Pool) or 'personal' (Self Paid)
  amount: number;
  category?: ExpenseCategory | 'contribution' | string;
  categoryLabelEn?: string;
  categoryLabelHi?: string;
  description: string;
  notes?: string;
  addedBy: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  timestamp: number;
  syncStatus?: 'synced' | 'pending';
}

export interface FamilyVault {
  id: string;
  name: string;
  joinCode: string;
  managerName: string;
  createdAt: number;
  createdBy: string;
}

export interface VaultMember {
  id: string;
  vaultId: string;
  name: string;
  role: 'manager' | 'contributor';
  location: string; // e.g. "Gaon", "Mumbai", "Delhi"
}

export type Language = 'en' | 'hi';
