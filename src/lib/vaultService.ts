import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "firebase/firestore";
import { db } from "./firebase";
import { FamilyVault, Transaction, VaultMember, ExpenseCategory } from "../types";

const LOCAL_VAULT_KEY = "family_hisaab_current_vault_id";
const LOCAL_USER_KEY = "family_hisaab_current_user_profile";
const LOCAL_AUTH_PIN_KEY = "family_hisaab_authenticated_pin";
const LOCAL_AUTH_VAULT_KEY = "family_hisaab_authenticated_vault_id";

export interface UserProfile {
  name: string;
  location: string;
  role: 'manager' | 'contributor';
}

export const DEFAULT_USER: UserProfile = {
  name: "Ramesh Kumar",
  location: "Gaon (Managing Household)",
  role: "manager"
};

export const DEFAULT_VAULT: FamilyVault = {
  id: "sharma-family-vault-default",
  name: "Sharma Family Joint Ledger",
  joinCode: "884920",
  managerName: "Ramesh Kumar (Gaon)",
  createdAt: Date.now() - 30 * 24 * 60 * 60 * 1000,
  createdBy: "Ramesh Kumar"
};

// Authentication session helpers
export function getAuthenticatedVaultId(): string | null {
  try {
    return localStorage.getItem(LOCAL_AUTH_VAULT_KEY);
  } catch (e) {
    console.error(e);
    return null;
  }
}

export function getAuthenticatedVaultPin(): string | null {
  try {
    return localStorage.getItem(LOCAL_AUTH_PIN_KEY);
  } catch (e) {
    console.error(e);
    return null;
  }
}

export function saveAuthenticatedSession(pin: string, vaultId: string): void {
  try {
    localStorage.setItem(LOCAL_AUTH_PIN_KEY, pin);
    localStorage.setItem(LOCAL_AUTH_VAULT_KEY, vaultId);
    localStorage.setItem(LOCAL_VAULT_KEY, vaultId);
  } catch (e) {
    console.error(e);
  }
}

export function clearAuthenticatedSession(): void {
  try {
    localStorage.removeItem(LOCAL_AUTH_PIN_KEY);
    localStorage.removeItem(LOCAL_AUTH_VAULT_KEY);
  } catch (e) {
    console.error(e);
  }
}

export const INITIAL_MEMBERS: VaultMember[] = [
  { id: "mem-1", vaultId: DEFAULT_VAULT.id, name: "Ramesh Kumar", role: "manager", location: "Gaon (Local Manager)" },
  { id: "mem-2", vaultId: DEFAULT_VAULT.id, name: "Suresh Sharma", role: "contributor", location: "Mumbai (City Brother)" },
  { id: "mem-3", vaultId: DEFAULT_VAULT.id, name: "Amit Sharma", role: "contributor", location: "Delhi (City Brother)" },
  { id: "mem-4", vaultId: DEFAULT_VAULT.id, name: "Rahul Sharma", role: "contributor", location: "Bangalore (City Brother)" },
  { id: "mem-5", vaultId: DEFAULT_VAULT.id, name: "Pankaj Sharma", role: "contributor", location: "Dubai (NRI Brother)" },
];

export const SAMPLE_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-sample-1",
    vaultId: DEFAULT_VAULT.id,
    type: "contribution",
    amount: 15000,
    category: "contribution",
    description: "Monthly Funds sent via PhonePe / UPI",
    addedBy: "Suresh Sharma (Mumbai)",
    date: new Date().toISOString().split("T")[0],
    time: "09:30",
    timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000,
    syncStatus: "synced"
  },
  {
    id: "tx-sample-2",
    vaultId: DEFAULT_VAULT.id,
    type: "contribution",
    amount: 12000,
    category: "contribution",
    description: "Monthly contribution for house bills",
    addedBy: "Amit Sharma (Delhi)",
    date: new Date().toISOString().split("T")[0],
    time: "10:15",
    timestamp: Date.now() - 2 * 24 * 60 * 60 * 1000,
    syncStatus: "synced"
  },
  {
    id: "tx-sample-3",
    vaultId: DEFAULT_VAULT.id,
    type: "expense",
    amount: 850,
    category: "doodh",
    description: "Full cream milk (Amul) for 5 days",
    notes: "5 Litres fresh milk daily",
    addedBy: "Ramesh Kumar (Gaon)",
    date: new Date().toISOString().split("T")[0],
    time: "07:30",
    timestamp: Date.now() - 1 * 24 * 60 * 60 * 1000,
    syncStatus: "synced"
  },
  {
    id: "tx-sample-4",
    vaultId: DEFAULT_VAULT.id,
    type: "expense",
    amount: 1420,
    category: "kirana",
    description: "Atta (10kg), Mustard Oil, Rice & Dal",
    notes: "Weekly ration from local mandi shop",
    addedBy: "Ramesh Kumar (Gaon)",
    date: new Date().toISOString().split("T")[0],
    time: "11:45",
    timestamp: Date.now() - 12 * 60 * 60 * 1000,
    syncStatus: "synced"
  },
  {
    id: "tx-sample-5",
    vaultId: DEFAULT_VAULT.id,
    type: "expense",
    amount: 450,
    category: "sabzi",
    description: "Fresh vegetables from Sunday Mandi",
    notes: "Aloo, Pyaz, Tamatar & Bhindi",
    addedBy: "Ramesh Kumar (Gaon)",
    date: new Date().toISOString().split("T")[0],
    time: "16:20",
    timestamp: Date.now() - 4 * 60 * 60 * 1000,
    syncStatus: "synced"
  },
  {
    id: "tx-sample-6",
    vaultId: DEFAULT_VAULT.id,
    type: "expense",
    amount: 680,
    category: "dawai",
    description: "BP & Diabetes medicines for Mataji",
    notes: "Monthly prescription refill",
    addedBy: "Ramesh Kumar (Gaon)",
    date: new Date().toISOString().split("T")[0],
    time: "18:00",
    timestamp: Date.now() - 2 * 60 * 60 * 1000,
    syncStatus: "synced"
  }
];

// Helper: Get Saved User Profile
export function getSavedUserProfile(): UserProfile {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return DEFAULT_USER;
}

// Helper: Save User Profile
export function saveUserProfile(profile: UserProfile): void {
  try {
    localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error(e);
  }
}

// Helper: Get Active Vault ID
export function getSavedVaultId(): string {
  try {
    const saved = localStorage.getItem(LOCAL_VAULT_KEY);
    if (saved) return saved;
  } catch (e) {
    console.error(e);
  }
  return DEFAULT_VAULT.id;
}

export function saveVaultId(id: string): void {
  try {
    localStorage.setItem(LOCAL_VAULT_KEY, id);
  } catch (e) {
    console.error(e);
  }
}

// Ensure Default Vault exists in Firestore
export async function initializeDefaultVault(): Promise<void> {
  try {
    const vaultRef = doc(db, "vaults", DEFAULT_VAULT.id);
    const snap = await getDoc(vaultRef);
    if (!snap.exists()) {
      await setDoc(vaultRef, DEFAULT_VAULT);
      
      // Save sample members
      for (const m of INITIAL_MEMBERS) {
        await setDoc(doc(db, "members", m.id), m);
      }

      // Save sample transactions
      for (const tx of SAMPLE_TRANSACTIONS) {
        await setDoc(doc(db, "transactions", tx.id), tx);
      }
    }
  } catch (err) {
    console.warn("Firestore offline or initializing locally:", err);
  }
}

// Generate random 6-digit join code
export function generateJoinCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Verify 6-digit PIN & authenticate
export async function verifyAndAuthenticatePin(pin: string): Promise<FamilyVault | null> {
  const cleanPin = pin.trim();
  if (!cleanPin || cleanPin.length !== 6) return null;

  try {
    const q = query(collection(db, "vaults"), where("joinCode", "==", cleanPin));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const vaultDoc = snap.docs[0];
      const vault = vaultDoc.data() as FamilyVault;
      saveAuthenticatedSession(cleanPin, vault.id);
      return vault;
    }
  } catch (err) {
    console.error("Error verifying PIN in Firestore:", err);
  }

  // Fallback / default check for 884920 or 517207
  if (cleanPin === DEFAULT_VAULT.joinCode || cleanPin === "517207") {
    await initializeDefaultVault();
    saveAuthenticatedSession(cleanPin, DEFAULT_VAULT.id);
    return DEFAULT_VAULT;
  }

  return null;
}

// Create new Family Vault with a custom or generated 6-digit PIN
export async function createVaultWithCustomPin(name: string, managerName: string, customPin?: string): Promise<FamilyVault> {
  const cleanPin = (customPin && customPin.trim().length === 6) ? customPin.trim() : generateJoinCode();
  const vaultId = "vault-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7);

  const newVault: FamilyVault = {
    id: vaultId,
    name: name.trim() || "Family Joint Ledger",
    joinCode: cleanPin,
    managerName: managerName.trim() || "Managing Brother",
    createdAt: Date.now(),
    createdBy: managerName.trim() || "Managing Brother"
  };

  try {
    await setDoc(doc(db, "vaults", vaultId), newVault);
    
    // Add first member (manager)
    const memId = "mem-" + Date.now();
    await setDoc(doc(db, "members", memId), {
      id: memId,
      vaultId,
      name: managerName.trim() || "Manager",
      role: "manager",
      location: "Gaon (Managing Household)"
    });
  } catch (e) {
    console.warn("Saved new vault offline:", e);
  }

  saveAuthenticatedSession(cleanPin, vaultId);
  return newVault;
}

// Create new Family Vault
export async function createFamilyVault(name: string, managerName: string): Promise<FamilyVault> {
  const vaultId = "vault-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7);
  const joinCode = generateJoinCode();

  const newVault: FamilyVault = {
    id: vaultId,
    name: name.trim() || "Family Joint Ledger",
    joinCode,
    managerName: managerName.trim() || "Managing Brother",
    createdAt: Date.now(),
    createdBy: managerName.trim() || "Managing Brother"
  };

  try {
    await setDoc(doc(db, "vaults", vaultId), newVault);
    
    // Add first member (manager)
    const memId = "mem-" + Date.now();
    await setDoc(doc(db, "members", memId), {
      id: memId,
      vaultId,
      name: managerName,
      role: "manager",
      location: "Gaon (Managing Household)"
    });

  } catch (e) {
    console.warn("Saved vault offline:", e);
  }

  saveVaultId(vaultId);
  return newVault;
}

// Join vault by 6-digit code
export async function joinVaultByCode(code: string, memberName: string, location: string): Promise<FamilyVault | null> {
  const cleanCode = code.trim();
  try {
    const q = query(collection(db, "vaults"), where("joinCode", "==", cleanCode));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const vaultDoc = snap.docs[0];
      const vault = vaultDoc.data() as FamilyVault;

      // Add member to vault
      const memId = "mem-" + Date.now();
      await setDoc(doc(db, "members", memId), {
        id: memId,
        vaultId: vault.id,
        name: memberName || "Family Member",
        role: "contributor",
        location: location || "City"
      });

      saveVaultId(vault.id);
      return vault;
    }
  } catch (err) {
    console.error("Error joining vault by code:", err);
  }

  // Fallback check against default vault
  if (cleanCode === DEFAULT_VAULT.joinCode) {
    saveVaultId(DEFAULT_VAULT.id);
    return DEFAULT_VAULT;
  }

  return null;
}

// Realtime Listener for Active Vault Data
export function subscribeToVault(vaultId: string, callback: (v: FamilyVault | null) => void) {
  const ref = doc(db, "vaults", vaultId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      callback(snap.data() as FamilyVault);
    } else if (vaultId === DEFAULT_VAULT.id) {
      callback(DEFAULT_VAULT);
    } else {
      callback(null);
    }
  }, (err) => {
    console.warn("Vault subscription listener fallback:", err);
    if (vaultId === DEFAULT_VAULT.id) callback(DEFAULT_VAULT);
  });
}

// Realtime Listener for Transactions
export function subscribeToTransactions(vaultId: string, callback: (txs: Transaction[]) => void) {
  const q = query(
    collection(db, "transactions"),
    where("vaultId", "==", vaultId)
  );

  return onSnapshot(q, (snap) => {
    const list: Transaction[] = [];
    snap.forEach((d) => {
      list.push(d.data() as Transaction);
    });
    // Sort descending by timestamp
    list.sort((a, b) => b.timestamp - a.timestamp);
    callback(list);
  }, (err) => {
    console.warn("Transaction listener fallback to offline sample:", err);
    if (vaultId === DEFAULT_VAULT.id) {
      callback(SAMPLE_TRANSACTIONS);
    } else {
      callback([]);
    }
  });
}

// Realtime Listener for Members
export function subscribeToMembers(vaultId: string, callback: (m: VaultMember[]) => void) {
  const q = query(
    collection(db, "members"),
    where("vaultId", "==", vaultId)
  );

  return onSnapshot(q, (snap) => {
    const list: VaultMember[] = [];
    snap.forEach((d) => {
      list.push(d.data() as VaultMember);
    });
    callback(list);
  }, (err) => {
    console.warn("Members listener fallback:", err);
    if (vaultId === DEFAULT_VAULT.id) {
      callback(INITIAL_MEMBERS);
    } else {
      callback([]);
    }
  });
}

import {
  submitTransactionToWebApp,
  submitTransactionToGForm
} from "./gformSync";

// Save Transaction (Expense or Contribution)
export async function saveTransaction(tx: Omit<Transaction, "id" | "timestamp" | "syncStatus">): Promise<Transaction> {
  const txId = "tx-" + Date.now() + "-" + Math.random().toString(36).substring(2, 7);
  const now = new Date();
  const fullTx: Transaction = {
    ...tx,
    id: txId,
    timestamp: Date.now(),
    syncStatus: navigator.onLine ? "synced" : "pending"
  };

  try {
    await setDoc(doc(db, "transactions", txId), fullTx);
  } catch (e) {
    console.warn("Saved transaction to offline cache:", e);
  }

  // Trigger background webhook sync if Web App URL or GForm is configured
  submitTransactionToWebApp(fullTx).catch((err) => console.warn("WebApp sync err:", err));
  submitTransactionToGForm(fullTx).catch((err) => console.warn("GForm sync err:", err));

  return fullTx;
}

// Add a new Vault Member / Brother
export async function addVaultMember(
  vaultId: string,
  name: string,
  location: string,
  role: 'manager' | 'contributor' = 'contributor'
): Promise<VaultMember> {
  const memId = "mem-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6);
  const newMember: VaultMember = {
    id: memId,
    vaultId,
    name: name.trim(),
    role,
    location: location.trim() || "City Brother"
  };

  try {
    await setDoc(doc(db, "members", memId), newMember);
  } catch (e) {
    console.warn("Saved member offline:", e);
  }

  return newMember;
}

// Update existing Vault Member / Brother
export async function updateVaultMember(
  memberId: string,
  updates: Partial<VaultMember>
): Promise<void> {
  try {
    await setDoc(doc(db, "members", memberId), updates, { merge: true });
  } catch (e) {
    console.warn("Updated member offline:", e);
  }
}

// Delete Vault Member / Brother
export async function deleteVaultMember(memberId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "members", memberId));
  } catch (e) {
    console.warn("Deleted member offline:", e);
  }
}

