import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { ADMIN_NAV } from '../data/adminContent';
import { Button } from './Button';
import { CommandPalette } from './admin/CommandPalette';
import { Avatar, RoleBadge } from './Avatar';
import { ThemeChoice } from './ThemeChoice';
import { can } from '../data/permissions';
import { useAccount } from '../data/session';
import { confirmSignOut, openSwitcher, pushToast } from '../data/ui';
import { go } from '../nav';
import { colors, fonts, type } from '../theme';

/**
 * Admin console layout (web only): dark sidebar on wide screens, a horizontal strip on narrow ones.
 * Entries without a screen in this demo are shown but disabled.
 */
export function AdminShell({ active, children, overlay }: { active: string; children: React.ReactNode; overlay?: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const me = useAccount();
  const [palette, setPalette] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((v) => !v); }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);
  const slim = wide && collapsed;

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.notice]}>
        <Text accessibilityRole="header" style={type.h1}>Admin is on the web</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }}>
          The operations console is designed for a desktop browser. Open this app on the web to see it.
        </Text>
        <Button label="Switch account" onPress={openSwitcher} />
      </View>
    );
  }

  const nav = (
    <View accessibilityRole="navigation" style={wide ? [styles.side, slim ? { width: 76, paddingHorizontal: 10 } : null] : styles.strip}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, wide ? { paddingHorizontal: 10, paddingBottom: 22 } : { paddingRight: 8 }]}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 17, color: '#fff' }}>{slim ? 'PK' : 'PawKeep'}</Text>
        {slim ? null : <View style={styles.tag}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>ADMIN</Text></View>}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Search (Command K)" onPress={() => setPalette(true)} style={[styles.item, { backgroundColor: 'rgba(255,255,255,.08)', gap: 8 }, wide ? { marginBottom: 6 } : null, slim ? { justifyContent: 'center', paddingHorizontal: 0 } : null]}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff' }}>{slim ? '⌕' : 'Search'}</Text>
        {slim ? null : <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textOnDark2 }}>⌘K</Text>}
      </Pressable>
      {ADMIN_NAV.map((n) => {
        const on = n.id === active;
        const allowed = !n.perm || can(me, n.perm);
        const locked = !allowed;
        const enabled = !!n.href && (allowed || !!n.lockedOpens);
        return (
          <Pressable
            key={n.id}
            accessibilityRole="link"
            accessibilityState={{ selected: on }}
            accessibilityHint={locked ? 'Locked for your role' : enabled ? undefined : 'Not part of this demo'}
            disabled={!n.href}
            onPress={() => (enabled && n.href ? go(n.href) : pushToast(`${n.label} is locked for your role. Ask an admin to open it.`))}
            accessibilityLabel={n.label}
            style={[styles.item, wide ? { justifyContent: slim ? 'center' : 'space-between' } : null, slim ? { paddingHorizontal: 0 } : null, on ? { backgroundColor: 'rgba(255,255,255,.1)' } : null, !enabled ? { opacity: 0.55 } : null]}
          >
            <Text style={{ fontFamily: on ? fonts.bodyXBold : fonts.bodyBold, fontSize: slim ? 16 : 14, color: on ? '#fff' : colors.textOnDark2 }}>{slim ? n.label.charAt(0) : n.label}</Text>
            {slim ? null : locked ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.textOnDark2 }}>Locked</Text> : n.badge ? (
              <View style={{ backgroundColor: n.badge.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 8 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>{n.badge.n}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
      {wide ? (
        <Pressable accessibilityRole="button" accessibilityLabel={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} accessibilityState={{ expanded: !collapsed }} onPress={() => setCollapsed((c) => !c)} style={[styles.item, { marginTop: 'auto', justifyContent: 'center' }]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.textOnDark2 }}>{collapsed ? '»' : '« Collapse'}</Text>
        </Pressable>
      ) : null}
      {me && !slim ? (
        <View style={wide ? styles.foot : { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 8 }}>
          {wide ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar account={me} size={36} />
              <View style={{ flex: 1, gap: 3 }}>
                <Text numberOfLines={1} style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>{me.name}</Text>
                <RoleBadge account={me} />
              </View>
            </View>
          ) : null}
          {wide ? <ThemeChoice /> : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Switch account" onPress={openSwitcher} style={styles.footBtn}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>Switch account</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={confirmSignOut} style={[styles.footBtn, { backgroundColor: 'transparent', borderWidth: 1, borderColor: 'rgba(255,255,255,.35)' }]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.textOnDark2 }}>Sign out</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.root, wide ? { flexDirection: 'row' } : null]}>
      {wide ? nav : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stripWrap} contentContainerStyle={{ alignItems: 'center' }}>{nav}</ScrollView>}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.main}>{children}</ScrollView>
      {overlay}
      <CommandPalette visible={palette} onClose={() => setPalette(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  side: { width: 250, backgroundColor: colors.inverse, paddingVertical: 28, paddingHorizontal: 16, gap: 4 },
  foot: { gap: 8, paddingTop: 16, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,.2)' },
  footBtn: { minHeight: 44, borderRadius: 12, backgroundColor: 'rgba(255,255,255,.16)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  stripWrap: { flexGrow: 0, backgroundColor: colors.inverse },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 16 },
  tag: { backgroundColor: 'rgba(255,255,255,.18)', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderRadius: 12 },
  main: { padding: 32, paddingBottom: 48, gap: 22, maxWidth: 1400, width: '100%', alignSelf: 'center' },
  notice: { flex: 1, backgroundColor: colors.cream, padding: 28, paddingTop: 90, gap: 16 },
});
