import React from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Avatar, RoleBadge } from './Avatar';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { CheckIcon } from './Icons';
import { Text } from './ScaledText';
import { ACCOUNTS, ACCOUNT_GROUPS, Account } from '../data/accounts';
import { switchWithTransition } from '../data/accountActions';
import { useT } from '../data/i18n';
import { useAccount } from '../data/session';
import { closeSwitcher, confirmSignOut, uiStore } from '../data/ui';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

/**
 * Bottom sheet listing every demo account with role badges and a tick on the current one.
 * Rendered once at the root (see PhoneFrame) and opened with openSwitcher() from any screen.
 */
export function AccountSwitcher() {
  const { switcherOpen } = uiStore.use();
  const current = useAccount();
  const reduce = useReduceMotion();
  const t = useT();
  const { height } = useWindowDimensions();

  const pick = (a: Account) => {
    if (current?.id === a.id) return closeSwitcher();
    switchWithTransition(a.id, reduce);
  };

  return (
    <BottomSheet visible={switcherOpen} onClose={closeSwitcher} title={t('Switch account')}>
      <Text style={styles.note}>{t('Demo accounts · no real passwords')}</Text>
      <ScrollView style={{ maxHeight: Math.max(220, height * 0.5) }} showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingBottom: 4 }}>
        {ACCOUNT_GROUPS.map((g) => (
          <View key={g} style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={styles.group}>{t(g)}</Text>
            {ACCOUNTS.filter((a) => a.group === g).map((a) => {
              const on = current?.id === a.id;
              return (
                <Pressable
                  key={a.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${a.name}, ${a.roleLabel}${on ? ', current account' : ''}`}
                  onPress={() => pick(a)}
                  style={[styles.row, on ? { borderColor: colors.charcoal } : null]}
                >
                  <Avatar account={a} size={40} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.name}>{a.name}</Text>
                    <RoleBadge account={a} />
                  </View>
                  {on ? <View style={styles.tick}><CheckIcon size={14} color="#fff" strokeWidth={3.2} /></View> : null}
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
      <Button label={t('Sign out')} variant="outline" height={48} fontSize={15} onPress={confirmSignOut} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 },
  group: { fontFamily: fonts.bodyXBold, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral, marginTop: 6 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card },
  name: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  tick: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.inverse, alignItems: 'center', justifyContent: 'center' },
});
