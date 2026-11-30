import { Account, AccountId, Permission, accountById } from './accounts';
import { can } from './permissions';
import { createStore } from './createStore';

/**
 * Demo session: who is signed in, and who was last. Persisted to localStorage on the web (guarded:
 * private windows or blocked storage just fall back to memory) and kept in memory elsewhere.
 * No passwords, tokens or network calls: signing in simply picks a demo account.
 */
type SessionState = {
  accountId: AccountId | null;
  lastAccountId: AccountId | null;
  /** set while the "Switching to ..." transition is showing; never persisted */
  switchingTo: AccountId | null;
};

const KEY = 'pawkeep.demo.session.v1';

type Storage = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
const storage = (): Storage | null => {
  try {
    const s = (globalThis as { localStorage?: Storage }).localStorage;
    return s ?? null;
  } catch {
    return null;
  }
};

function load(): Pick<SessionState, 'accountId' | 'lastAccountId'> {
  try {
    const raw = storage()?.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as { accountId?: string | null; lastAccountId?: string | null };
      return { accountId: accountById(p.accountId)?.id ?? null, lastAccountId: accountById(p.lastAccountId)?.id ?? null };
    }
  } catch {
    /* ignore corrupt or blocked storage */
  }
  return { accountId: null, lastAccountId: null };
}

export const sessionStore = createStore<SessionState>({ ...load(), switchingTo: null });

function persist() {
  const { accountId, lastAccountId } = sessionStore.get();
  try {
    const s = storage();
    if (!s) return;
    if (accountId === null && lastAccountId === null) s.removeItem(KEY);
    else s.setItem(KEY, JSON.stringify({ accountId, lastAccountId }));
  } catch {
    /* storage blocked: stay in memory */
  }
}

export const getAccount = (): Account | null => accountById(sessionStore.get().accountId);
export const useAccount = (): Account | null => accountById(sessionStore.use().accountId);
export const useSession = () => sessionStore.use();

export function signIn(accountId: AccountId) {
  if (!accountById(accountId)) return;
  sessionStore.set({ accountId, lastAccountId: accountId, switchingTo: null });
  persist();
}

/** Signs out; lastAccountId stays so the sign-in page can offer "Welcome back". */
export function signOut() {
  sessionStore.set({ accountId: null, switchingTo: null });
  persist();
}

/** Moves straight to another demo account (no password, no transition: see accountActions for the UI flow). */
export function switchAccount(accountId: AccountId) {
  signIn(accountId);
}

export function setSwitching(accountId: AccountId | null) {
  sessionStore.set({ switchingTo: accountId });
}

/** Forgets everyone, including "welcome back". Used by resetDemo. */
export function resetSession() {
  sessionStore.set({ accountId: null, lastAccountId: null, switchingTo: null });
  persist();
}

/** The household whose data customer screens show (Rivera unless a Lee account is signed in). */
export const currentHouseholdId = () => getAccount()?.householdId ?? 'rivera';
export const useHouseholdId = () => useAccount()?.householdId ?? 'rivera';

export const lastOf = () => sessionStore.get().lastAccountId;

/** True when the signed-in account has a permission (for disabling controls). */
export const useCan = (action: Permission) => can(useAccount(), action);
