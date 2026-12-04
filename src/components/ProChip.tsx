import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Badge } from './Badge';
import { Text } from './ScaledText';
import { isProVerified, proInitials, usePros } from '../data/pros';
import { useRecords } from '../data/petRecords';
import { staffById } from '../data/staff';
import { go } from '../nav';
import { colors, fonts } from '../theme';

const TINT: Record<string, { bg: string; fg: string }> = {
  'Care Pro': { bg: colors.pinkTint, fg: colors.coralPressed },
  Groomer: { bg: colors.skyTint, fg: colors.skyInk },
  Trainer: { bg: colors.goldTint, fg: colors.goldDark },
  'Independent vet': { bg: colors.sageLight, fg: colors.sageDark },
};

/** The Pro's ID photo placeholder: initials on a role tint. Staff appear as IDs, never invented names or real photos. */
export function ProPhoto({ staffId, size = 44 }: { staffId: string; size?: number }) {
  const role = staffById(staffId)?.role ?? 'Care Pro';
  const t = TINT[role] ?? TINT['Care Pro'];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: Math.max(13, size * 0.34), color: t.fg }}>{proInitials(staffId)}</Text>
    </View>
  );
}

/** A Pro on one line: photo, ID, rating and the Verified badge. Tapping opens the Pro profile. */
export function ProChip({ staffId, rating = true, onPress }: { staffId: string; rating?: boolean; onPress?: () => void }) {
  useRecords();
  usePros();
  const s = staffById(staffId);
  if (!s) return null;
  const ok = isProVerified(staffId);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${s.label}, ${ok ? 'Verified' : 'verification pending'}${rating && s.rating ? `, rated ${s.rating}` : ''}. Open profile`} onPress={onPress ?? (() => go(`/pros/${staffId}`))} style={st.row}>
      <ProPhoto staffId={staffId} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={1} style={st.label}>{s.label}</Text>
        <View style={st.meta}>
          {ok ? <Badge small label="Verified" tone="sage" /> : <Badge small label="Pending" tone="gold" />}
          {rating && s.rating ? <Text style={st.rate}>★ {s.rating.toFixed(1)}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

const st = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rate: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 },
});
