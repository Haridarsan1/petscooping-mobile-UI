import { Portal } from '../overlay/SheetHost';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeOut, ZoomIn } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { ADMIN_NAV } from '../../data/adminContent';
import { DIRECTORY } from '../../data/households';
import { momentsStore, setStorm } from '../../data/moments';
import { can } from '../../data/permissions';
import { useAccount } from '../../data/session';
import { STAFF } from '../../data/staff';
import { announce } from '../../a11y';
import { go } from '../../nav';
import { colors, fonts, radius } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

type Cmd = { id: string; group: 'Pages' | 'Customers' | 'Pets' | 'Staff' | 'Actions'; label: string; hint?: string; run: () => void };

/** Cmd/Ctrl+K command palette for the admin console. Only offers what the signed-in role may open. */
export function CommandPalette({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const me = useAccount();
  const reduce = useReduceMotion();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const ref = useRef<React.ElementRef<typeof TextInput>>(null);
  const storm = momentsStore.use().storm;

  const cmds = useMemo<Cmd[]>(() => {
    const out: Cmd[] = [];
    ADMIN_NAV.forEach((n) => {
      if (n.href && (!n.perm || can(me, n.perm))) out.push({ id: `p-${n.id}`, group: 'Pages', label: n.label, hint: 'Open page', run: () => go(n.href!) });
    });
    if (can(me, 'customers.view')) {
      DIRECTORY.forEach((d) => {
        out.push({ id: `c-${d.key}`, group: 'Customers', label: d.label, hint: d.hasAccount ? `${d.accountOwner} · ${d.zip}` : `Demo household · ${d.zip}`, run: () => go(`/admin/customers/${d.key}`) });
        d.pets.forEach((p) => out.push({ id: `pet-${d.key}-${p.id}`, group: 'Pets', label: p.name, hint: `${p.breed} · ${d.label}`, run: () => go(`/admin/customers/${d.key}`) }));
      });
      const rivera = DIRECTORY.find((d) => d.key === 'rivera');
      if (rivera) out.push({ id: 'a-maya', group: 'Actions', label: 'Open Maya’s household', hint: 'Rivera household', run: () => go('/admin/customers/rivera') });
    }
    if (can(me, 'staff.view')) STAFF.forEach((s) => out.push({ id: `s-${s.id}`, group: 'Staff', label: s.label, hint: s.role, run: () => go(`/admin/staff/${s.id}`) }));
    if (can(me, 'storm.toggle')) {
      out.push({ id: 'a-storm', group: 'Actions', label: storm ? 'Turn off storm mode' : 'Turn on storm mode', hint: 'Weather reschedule', run: () => { setStorm(!storm); announce(storm ? 'Storm mode off' : 'Storm mode on'); } });
    }
    return out;
  }, [me, storm]);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    const list = t ? cmds.filter((c) => `${c.label} ${c.hint ?? ''} ${c.group}`.toLowerCase().includes(t)) : cmds.filter((c) => c.group === 'Pages' || c.group === 'Actions');
    return list.slice(0, 9);
  }, [q, cmds]);

  const [wasOpen, setWasOpen] = useState(visible);
  if (wasOpen !== visible) {
    setWasOpen(visible);
    if (visible) { setQ(''); setSel(0); }
  }
  useEffect(() => {
    if (visible) { const t = setTimeout(() => ref.current?.focus(), 30); return () => clearTimeout(t); }
  }, [visible]);

  if (!visible) return null;
  const choose = (c?: Cmd) => { if (!c) return; onClose(); c.run(); };
  const onKey = (e: { nativeEvent: { key: string }; preventDefault?: () => void }) => {
    const k = e.nativeEvent.key;
    if (k === 'ArrowDown') { e.preventDefault?.(); setSel((i) => Math.min(results.length - 1, i + 1)); }
    else if (k === 'ArrowUp') { e.preventDefault?.(); setSel((i) => Math.max(0, i - 1)); }
    else if (k === 'Enter') choose(results[sel]);
    else if (k === 'Escape') onClose();
  };

  return (
    <Portal layer="sheet">
    <Animated.View entering={FadeIn.duration(reduce ? 80 : 160)} exiting={FadeOut.duration(120)} style={s.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close search" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View entering={reduce ? undefined : ZoomIn.duration(180)} accessibilityViewIsModal accessibilityLabel="Command palette" style={s.panel}>
        <TextInput
          ref={ref}
          value={q}
          onChangeText={(v) => { setQ(v); setSel(0); }}
          onKeyPress={onKey as never}
          placeholder="Search customers, pets, staff, pages, actions"
          placeholderTextColor={colors.text3}
          accessibilityLabel="Search"
          style={s.input}
        />
        <View accessibilityRole="list" style={{ gap: 2 }}>
          {results.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, padding: 14 }}>Nothing matches “{q}”.</Text> : null}
          {results.map((c, i) => (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`${c.group}: ${c.label}`} accessibilityState={{ selected: i === sel }} onPress={() => choose(c)} style={[s.row, i === sel ? { backgroundColor: colors.surface } : null]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal, flex: 1 }}>{c.label}</Text>
              {c.hint ? <Text numberOfLines={1} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3, flexShrink: 1 }}>{c.hint}</Text> : null}
              <Text style={s.tag}>{c.group}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3, paddingHorizontal: 6 }}>↑↓ to move · Enter to open · Esc to close</Text>
      </Animated.View>
    </Animated.View>
    </Portal>
  );
}

const s = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim, alignItems: 'center', paddingTop: 90, paddingHorizontal: 16 },
  panel: { width: '100%', maxWidth: 560, backgroundColor: colors.cream, borderRadius: radius.xl, padding: 12, gap: 8, borderWidth: 1, borderColor: colors.border },
  input: { height: 52, borderRadius: 14, paddingHorizontal: 16, fontSize: 16, fontFamily: fonts.bodyBold, color: colors.charcoal, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.borderStrong },
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: 12 },
  tag: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.text3 },
});
