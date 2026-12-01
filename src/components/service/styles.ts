import { StyleSheet } from 'react-native';
import { colors, fonts, radius } from '../../theme';

export const HERO_H = 300;
export const BAR_H = 96;

export const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  headBg: { position: 'absolute', left: 0, right: 0, top: 0 },
  hero: { height: HERO_H, overflow: 'hidden', backgroundColor: colors.surface },
  heroFoot: { position: 'absolute', left: 16, right: 16, bottom: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { backgroundColor: 'rgba(255,255,255,.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeTxt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  sheet: { marginTop: -28, backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 22, paddingHorizontal: 20, gap: 22 },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  eyebrow: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.coral },
  note: { borderRadius: 16, padding: 14 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16 },
  li: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  liDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 0 },
  liTxt: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.charcoal },
  pet: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 8, paddingRight: 12, borderRadius: 999, borderWidth: 1.5, backgroundColor: colors.card },
  petCheck: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 44, borderRadius: 999, paddingHorizontal: 14, backgroundColor: colors.inverse, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR_H, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 26, flexDirection: 'row' },
  tlRow: { flexDirection: 'row', gap: 12 },
  tlNode: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tlLine: { width: 2, marginTop: 2 },
});
