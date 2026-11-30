import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Avatar, RoleBadge } from '../Avatar';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { openSwitcher } from '../../data/ui';
import { useAccount } from '../../data/session';
import { colors, fonts, radius } from '../../theme';

/** "Signed in as ..." with a Switch account button, used by the presenter panel and the floating demo menu. */
export function AccountCard({ compact = false, onSwitch }: { compact?: boolean; onSwitch?: () => void }) {
  const account = useAccount();
  return (
    <View style={[styles.card, compact ? { padding: 10 } : null]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {account ? <Avatar account={account} size={compact ? 36 : 44} /> : <View style={[styles.none, { width: compact ? 36 : 44, height: compact ? 36 : 44 }]} />}
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={styles.label}>{account ? 'Signed in as' : 'Not signed in'}</Text>
          <Text numberOfLines={1} style={styles.name}>{account ? account.name : 'Pick a demo account'}</Text>
          {account ? <RoleBadge account={account} /> : null}
        </View>
      </View>
      <Button label="Switch account" variant="outline" height={44} fontSize={14} onPress={() => { onSwitch?.(); openSwitcher(); }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 12, gap: 10 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 11, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.text3 },
  name: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  none: { borderRadius: 22, backgroundColor: colors.border },
});
