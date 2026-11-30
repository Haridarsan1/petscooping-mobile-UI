import { accountById, AccountId } from './accounts';
import { closeSignOut, closeSwitcher } from './ui';
import { setSwitching, signOut, switchAccount } from './session';
import { router } from 'expo-router';
import { replace } from '../nav';

/** Switch to another demo account behind a short full-screen transition, then land on that role's home. */
export function switchWithTransition(id: AccountId, reduce: boolean) {
  const target = accountById(id);
  if (!target) return;
  closeSwitcher();
  setSwitching(id);
  setTimeout(() => {
    switchAccount(id);
    try {
      router.dismissAll();
    } catch {
      /* nothing to dismiss */
    }
    replace(target.home);
    setTimeout(() => setSwitching(null), reduce ? 150 : 300);
  }, reduce ? 500 : 1000);
}

/** Sign out and return to the sign-in page. */
export function signOutAndGo() {
  closeSignOut();
  closeSwitcher();
  signOut();
  replace('/sign-in');
}
