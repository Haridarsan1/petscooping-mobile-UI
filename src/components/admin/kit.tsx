import React from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { go } from '../../nav';
import { colors, fonts, radius, cardEdge } from '../../theme';

/** Small building blocks shared by the admin pages. */
export function Panel({ title, children, style, right }: { title?: string; children: React.ReactNode; style?: object; right?: React.ReactNode }) {
  return (
    <View style={[s.panel, style]}>
      {title ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <Text accessibilityRole="header" style={s.h2}>{title}</Text>
          {right}
        </View>
      ) : null}
      {children}
    </View>
  );
}

export const TONES = {
  sage: [colors.sageLight, colors.sageDark], gold: [colors.goldTint, colors.goldDark], pink: [colors.pinkTint, colors.coralPressed], grey: [colors.surface, colors.text2], dark: [colors.inverse, '#fff'],
} as const;
export function Pill({ text, tone = 'grey' }: { text: string; tone?: keyof typeof TONES }) {
  const [bg, fg] = TONES[tone];
  return (
    <View style={[s.pill, { backgroundColor: bg }]}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: fg }}>{text}</Text>
    </View>
  );
}

export function KV({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <View style={s.kv}>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3, minWidth: 96 }}>{k}</Text>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{v}</Text>
        {sub ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{sub}</Text> : null}
      </View>
    </View>
  );
}

export function LinkRow({ label, sub, href, right }: { label: string; sub?: string; href?: string; right?: React.ReactNode }) {
  const inner = (
    <View style={s.link}>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text3 }}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
  return href ? <Pressable accessibilityRole="link" accessibilityLabel={`${label}${sub ? '. ' + sub : ''}`} onPress={() => go(href)}>{inner}</Pressable> : inner;
}

export function Field(props: React.ComponentProps<typeof TextInput>) {
  return <TextInput placeholderTextColor="#8A858C" {...props} style={[s.input, props.multiline ? { minHeight: 80, textAlignVertical: 'top', paddingTop: 12 } : null, props.style]} />;
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={s.seg}>
      {options.map(([id, l]) => (
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }} onPress={() => onChange(id)} style={[s.segBtn, value === id ? { backgroundColor: colors.card } : null]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: value === id ? colors.charcoal : colors.text3 }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Horizontal bar list drawn with plain views (accessible and cheap). */
export function Bars({ rows, max, color = colors.coral }: { rows: { label: string; value: number }[]; max?: number; color?: string }) {
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <View style={{ gap: 8 }} accessibilityRole="list">
      {rows.map((r) => (
        <View key={r.label} accessible accessibilityLabel={`${r.label}: ${r.value}`} style={{ gap: 3 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.charcoal }}>{r.label}</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{r.value}</Text>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surface }}>
            <View style={{ height: 8, borderRadius: 4, width: `${Math.max(2, (r.value / m) * 100)}%`, backgroundColor: color }} />
          </View>
        </View>
      ))}
    </View>
  );
}

export const checkTone = (s: string) => (s === 'Verified' ? 'sage' : s === 'Expires soon' || s === 'In review' ? 'gold' : 'grey') as 'sage' | 'gold' | 'grey';

export const DemoTag = () => <Pill text="Demo data" tone="gold" />;

const s = StyleSheet.create({
  panel: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 18, gap: 12, ...cardEdge },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  pill: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  kv: { flexDirection: 'row', gap: 10, paddingVertical: 6, borderTopWidth: 1, borderTopColor: colors.border },
  link: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: colors.border },
  input: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal },
  seg: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'flex-start', gap: 4, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  segBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
