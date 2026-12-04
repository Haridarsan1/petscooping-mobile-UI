import React from 'react';
import { StyleSheet, TextInput, TextInputProps, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Badge, BadgeTone } from '../Badge';
import { Text } from '../ScaledText';
import { CRED_LABEL, CredDisplay, DEMO_VERIFICATION, DocType, ItemStatus, STATUS_LABEL } from '../../data/petRecords';
import { chunky, colors, fonts, radius } from '../../theme';

/** Shared bits for the health hub, documents, vet chart and verification screens. */
export const STATUS_TONE: Record<ItemStatus, BadgeTone> = { ok: 'sage', soon: 'gold', overdue: 'coral', expired: 'coral' };
export function StatusBadge({ status, label, small }: { status: ItemStatus; label?: string; small?: boolean }) {
  return <Badge small={small} label={label ?? STATUS_LABEL[status]} tone={STATUS_TONE[status]} />;
}
export const CRED_TONE: Record<CredDisplay, BadgeTone> = { verified: 'sage', expiring: 'gold', pending: 'neutral', update: 'gold', expired: 'coral', rejected: 'coral' };
export function CredBadge({ display, small }: { display: CredDisplay; small?: boolean }) {
  return <Badge small={small} label={CRED_LABEL[display]} tone={CRED_TONE[display]} />;
}
/** "Demo verification": every verification in this app is simulated. */
export function DemoVerified({ small }: { small?: boolean }) {
  return <Badge small={small} label={DEMO_VERIFICATION} tone="sky" />;
}

export function Card({ children, tone = 'card', style }: { children: React.ReactNode; tone?: 'card' | 'sage' | 'gold' | 'sky' | 'dark'; style?: object }) {
  const bg = tone === 'sage' ? colors.sageLight : tone === 'gold' ? colors.goldTint : tone === 'sky' ? colors.skyTint : tone === 'dark' ? colors.inverse : colors.card;
  return <View style={[s.card, tone === 'card' ? chunky : null, { backgroundColor: bg }, style]}>{children}</View>;
}
export const H = ({ children, style }: { children: React.ReactNode; style?: object }) => (
  <Text accessibilityRole="header" style={[{ fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal }, style]}>{children}</Text>
);
export const Sub = ({ children, style }: { children: React.ReactNode; style?: object }) => (
  <Text style={[{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }, style]}>{children}</Text>
);
export const Strong = ({ children, style }: { children: React.ReactNode; style?: object }) => (
  <Text style={[{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }, style]}>{children}</Text>
);
export const Note = ({ children, style }: { children: React.ReactNode; style?: object }) => (
  <Text style={[{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }, style]}>{children}</Text>
);
export const Row = ({ children, style }: { children: React.ReactNode; style?: object }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>;

export function Field({ label, ...rest }: { label: string } & TextInputProps) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.placeholder} {...rest} style={[s.input, rest.multiline ? { height: 84, paddingTop: 12, textAlignVertical: 'top' } : null, rest.style]} />
    </View>
  );
}

/** A small status ring (e.g. "3/4 vaccines up to date"). */
export function MiniRing({ value, total, color, label }: { value: number; total: number; color: string; label: string }) {
  const size = 78, stroke = 9, r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const frac = total ? value / total : 1;
  return (
    <View style={{ alignItems: 'center', gap: 6, flex: 1 }} accessible accessibilityLabel={`${label}: ${value} of ${total} up to date`}>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={stroke} fill="none" />
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} strokeLinecap="round" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} rotation={-90} origin={`${size / 2}, ${size / 2}`} />
        </Svg>
        <Text style={{ fontFamily: fonts.headingBold, fontSize: 18, color: colors.charcoal }}>{value}/{total}</Text>
      </View>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{label}</Text>
    </View>
  );
}

const DOC_PATHS: Record<DocType, string> = {
  vaccine: 'M14 3l7 7-9 9-4 1 1-4zM12 7l5 5',
  license: 'M4 6h16v12H4zM8 10h5M8 14h8',
  adoption: 'M5 20V9l7-5 7 5v11zM10 20v-6h4v6',
  exam: 'M7 3h10v18H7zM10 8h4M10 12h4M10 16h2',
  insurance: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  training: 'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.2l5.9-.9z',
  other: 'M6 3h9l4 4v14H6zM14 3v5h5',
};
export const DOC_LABEL: Record<DocType, string> = { vaccine: 'Vaccine', license: 'License', adoption: 'Adoption', exam: 'Exam', insurance: 'Insurance', training: 'Training', other: 'Other' };
export function DocIcon({ type, size = 44 }: { type: DocType; size?: number }) {
  const tint: Record<DocType, [string, string]> = { vaccine: [colors.skyTint, colors.skyInk], license: [colors.sunnyTint, colors.sunnyInk], adoption: [colors.pinkTint, colors.coral], exam: [colors.leafTint, colors.leafInk], insurance: [colors.purpleTint, colors.purpleInk], training: [colors.goldTint, colors.goldDark], other: [colors.surface, colors.text2] };
  const [bg, ink] = tint[type];
  return (
    <View style={{ width: size, height: size, borderRadius: 14, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="none" stroke={ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={DOC_PATHS[type]} /></Svg>
    </View>
  );
}

/** Obviously-demo QR: finder squares plus pseudo-random cells. Not scannable. */
const N = 17;
const cell = (r: number, c: number) => {
  const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 5 && c >= c0 && c < c0 + 5;
  const ring = (r0: number, c0: number) => inBox(r0, c0) && !(r > r0 && r < r0 + 4 && c > c0 && c < c0 + 4);
  for (const [r0, c0] of [[0, 0], [0, N - 5], [N - 5, 0]]) if (inBox(r0, c0)) return ring(r0, c0) || (r === r0 + 2 && c === c0 + 2);
  return (r * 7 + c * 13 + r * c) % 5 < 2;
};
export function DemoQr({ size = 150 }: { size?: number }) {
  const u = size / N;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="Demo share code, not scannable" style={{ backgroundColor: colors.onFill, padding: 10, borderRadius: 16, alignSelf: 'center' }}>
      <Svg width={size} height={size}>
        {Array.from({ length: N * N }, (_, i) => ({ r: Math.floor(i / N), c: i % N })).filter(({ r, c }) => cell(r, c)).map(({ r, c }) => <Rect key={`${r}-${c}`} x={c * u} y={r * u} width={u + 0.4} height={u + 0.4} rx={1.5} fill={colors.onBright} />)}
      </Svg>
    </View>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: 16, gap: 10 },
  input: { height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
});
