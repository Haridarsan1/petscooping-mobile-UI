import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { ADMIN_NAV } from '../data/adminContent';
import { Button } from './Button';
import { go, replace } from '../nav';
import { colors, fonts, type } from '../theme';

/**
 * Admin console layout (web only): dark sidebar on wide screens, a horizontal strip on narrow ones.
 * Entries without a screen in this demo are shown but disabled.
 */
export function AdminShell({ active, children }: { active: string; children: React.ReactNode }) {
  const { width } = useWindowDimensions();
  const wide = width >= 900;

  if (Platform.OS !== 'web') {
    return (
      <View style={[styles.notice]}>
        <Text accessibilityRole="header" style={type.h1}>Admin is on the web</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }}>
          The operations console is designed for a desktop browser. Open this app on the web to see it.
        </Text>
        <Button label="Back to PawKeep" onPress={() => replace('/')} />
      </View>
    );
  }

  const nav = (
    <View accessibilityRole="navigation" style={wide ? styles.side : styles.strip}>
      <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 8 }, wide ? { paddingHorizontal: 10, paddingBottom: 22 } : { paddingRight: 8 }]}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 17, color: '#fff' }}>PawKeep</Text>
        <View style={styles.tag}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: '#fff' }}>ADMIN</Text></View>
      </View>
      {ADMIN_NAV.map((n) => {
        const on = n.id === active;
        const enabled = !!n.href;
        return (
          <Pressable
            key={n.id}
            accessibilityRole="link"
            accessibilityState={{ selected: on, disabled: !enabled }}
            accessibilityHint={enabled ? undefined : 'Not part of this demo'}
            disabled={!enabled}
            onPress={() => n.href && go(n.href)}
            style={[styles.item, wide ? { justifyContent: 'space-between' } : null, on ? { backgroundColor: 'rgba(255,255,255,.1)' } : null, !enabled ? { opacity: 0.55 } : null]}
          >
            <Text style={{ fontFamily: on ? fonts.bodyXBold : fonts.bodyBold, fontSize: 14, color: on ? '#fff' : colors.textOnDark2 }}>{n.label}</Text>
            {n.badge ? (
              <View style={{ backgroundColor: n.badge.bg, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, marginLeft: 8 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>{n.badge.n}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={[styles.root, wide ? { flexDirection: 'row' } : null]}>
      {wide ? nav : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.stripWrap} contentContainerStyle={{ alignItems: 'center' }}>{nav}</ScrollView>}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.main}>{children}</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  side: { width: 250, backgroundColor: colors.charcoal, paddingVertical: 28, paddingHorizontal: 16, gap: 4 },
  stripWrap: { flexGrow: 0, backgroundColor: colors.charcoal },
  strip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 12, paddingHorizontal: 16 },
  tag: { backgroundColor: colors.text2, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  item: { minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, borderRadius: 12 },
  main: { padding: 32, paddingBottom: 48, gap: 22, maxWidth: 1400, width: '100%', alignSelf: 'center' },
  notice: { flex: 1, backgroundColor: colors.cream, padding: 28, paddingTop: 90, gap: 16 },
});
