import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePathname } from 'expo-router';
import { getAccount, useAccount } from '../data/session';
import { guardRedirect, lockedAdminPage } from '../data/permissions';
import { AdminLocked } from './AdminLocked';
import { replace } from '../nav';
import { colors } from '../theme';

/**
 * Root route guard. Signed out goes to /sign-in; signed in, only the routes that role may open
 * (customer app, /pro or /admin), otherwise the role's home. While a redirect is pending the screen is
 * covered so a forbidden page never flashes.
 */
export function RouteGuard() {
  const pathname = usePathname();
  const account = useAccount();
  const redirect = guardRedirect(account, pathname);

  useEffect(() => {
    if (!redirect) return;
    // Defer one tick and re-check: a screen change and an account change often land together (tour, switcher).
    const id = setTimeout(() => {
      // pathname is this render's; the account is read fresh in case it changed in the meantime
      const again = guardRedirect(getAccount(), pathname);
      if (again) replace(again);
    }, 0);
    return () => clearTimeout(id);
  }, [redirect, pathname]);

  const locked = lockedAdminPage(account, pathname);
  if (locked && account) {
    return (
      <View style={[styles.cover, { padding: 24, justifyContent: 'center' }]}>
        <AdminLocked page={locked.page} needs={locked.needs} who={locked.who} home={() => replace(account.home)} />
      </View>
    );
  }
  return redirect ? <View pointerEvents="auto" style={styles.cover} /> : null;
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, zIndex: 900, backgroundColor: colors.cream },
});
