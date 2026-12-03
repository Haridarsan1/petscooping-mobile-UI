import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Account, Role } from '../data/accounts';
import { petImages } from '../data/images';
import { colors, fonts } from '../theme';
import { Text } from './ScaledText';
import { Badge, BadgeTone } from './Badge';

/** Pet photo or initials for a demo account. Decorative: the name is always next to it. */
export function Avatar({ account, size = 40 }: { account: Account; size?: number }) {
  const a = account.avatar;
  if (a.kind === 'pet') {
    return <Image source={petImages[a.image]} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityLabel="" />;
  }
  return (
    <View style={[styles.initials, { width: size, height: size, borderRadius: size / 2, backgroundColor: a.bg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: Math.max(11, size * 0.34), color: a.fg }}>{a.text}</Text>
    </View>
  );
}

const ROLE_TONE: Record<Role, BadgeTone> = {
  owner: 'sage', member: 'neutral', pro: 'coral', trainer: 'gold', vet: 'sky', coordinator: 'leaf', admin: 'dark', bizowner: 'sunny', finance: 'sky', partner: 'purple',
};
export function RoleBadge({ account }: { account: Account }) {
  return <Badge small label={account.roleLabel} tone={ROLE_TONE[account.role]} />;
}

const styles = StyleSheet.create({
  initials: { alignItems: 'center', justifyContent: 'center' },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});
