import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, { FadeInDown, FadeInUp, LinearTransition, SlideOutLeft, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../src/components/BackButton';
import { PullToRefresh } from '../src/components/motion/PullToRefresh';
import { pushToast } from '../src/data/ui';
import { SwipeRow, swipeColors } from '../src/components/motion/SwipeRow';
import { BottomSheet } from '../src/components/BottomSheet';
import { Badge } from '../src/components/Badge';
import { EmptyState } from '../src/components/EmptyState';
import { ScreenSkeleton } from '../src/components/ScreenSkeleton';
import { useScreenState } from '../src/data/demoState';
import { Chip } from '../src/components/Chip';
import { QuickLogNotifs } from '../src/components/QuickLogNotifs';
import { Switch } from '../src/components/Switch';
import { HOUSEHOLD_PETS } from '../src/data/accounts';
import { useNotifsFor } from '../src/data/moments';
import { useHouseholdId } from '../src/data/session';
import { NOTIF_PREFS, Notif, NotifKind } from '../src/data/appContent';
import { farewellStore, notifStore } from '../src/data/appState';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, type } from '../src/theme';
import { useLoop } from '../src/theme/useLoop';
import { useReduceMotion } from '../src/theme/useReduceMotion';

const PATHS: Record<NotifKind, string> = {
  van: 'M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1',
  book: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  chat: 'M4 5h16v11H9l-5 4z',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  cloud: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9zM9 21l1-2M14 21l1-2',
};
const TINT: Record<NotifKind, [string, string]> = {
  van: [colors.inverse, colors.onFill], chat: [colors.pinkTint, colors.coralPressed], book: [colors.sageLight, colors.sageDark],
  shield: [colors.goldTint, colors.goldDark], star: [colors.goldTint, colors.goldDark], cloud: [colors.surface, colors.text2],
};
type Filter = string;

export default function Notifications() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const { read, gone, prefs } = notifStore.use();
  const { pets: farewell } = farewellStore.use();
  const [filter, setFilter] = useState<Filter>('all');
  const householdId = useHouseholdId();
  const all = useNotifsFor(householdId);
  const petChips: [Filter, string][] = HOUSEHOLD_PETS[householdId].map((id) => [id, id.charAt(0).toUpperCase() + id.slice(1)]);
  const [settings, setSettings] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Farewell mode: no reminders, recaps or celebrations for that pet.
  const base = all.filter((n) => !gone[n.id] && !(farewell[n.pet] && n.category !== 'visit' && n.category !== 'message'));
  const visible = base.filter((n) => filter === 'all' || (filter === 'unread' ? !read[n.id] : n.pet === filter));
  const unread = base.filter((n) => !read[n.id]).length;
  const groups = (['Today', 'Earlier'] as const).map((g) => ({ label: g, items: visible.filter((n) => n.group === g) })).filter((g) => g.items.length);

  const mode = useScreenState();
  const markAll = () => notifStore.set({ read: Object.fromEntries(all.map((n) => [n.id, true])) });

  if (mode === 'loading') return <ScreenSkeleton variant="notifications" />;

  return (
    <View style={styles.root}>
      <PullToRefresh onRefresh={() => new Promise<void>((r) => setTimeout(() => { pushToast('No new updates'); r(); }, 900))} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" />
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text accessibilityRole="header" style={type.h1}>Updates</Text>
            {unread > 0 ? (
              <Badge label={String(unread)} tone="coral" accessibilityLabel={`${unread} unread`} />
            ) : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Notification settings" onPress={() => setSettings(true)} style={styles.round}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={colors.charcoal} strokeWidth={1.8} strokeLinecap="round">
              <Path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
              <Path d="M16 5a2 2 0 1 0 0 .1zM10 15a2 2 0 1 0 0 .1z" />
            </Svg>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, flexShrink: 1 }}>
            {([['all', 'All'], ['unread', 'Unread'], ...petChips] as [Filter, string][]).map(([id, l]) => (
              <Chip key={id} label={l} selected={filter === id} onPress={() => setFilter(id)} />
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={markAll} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral }}>Mark read</Text>
          </Pressable>
        </View>

        {mode === 'empty' ? null : <QuickLogNotifs />}

        {(mode === 'empty' ? [] : groups).map((g) => (
          <View key={g.label} style={{ gap: 10 }}>
            <Text style={styles.group}>{g.label}</Text>
            {(g.label === 'Earlier' && !expanded && g.items.length > 2 ? g.items.slice(0, 1) : g.items).map((n, i) => (
              <Row key={n.id} n={n} i={i} isRead={!!read[n.id]} reduce={reduce} />
            ))}
            {g.label === 'Earlier' && g.items.length > 2 ? (
              <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={expanded ? 'Show fewer earlier updates' : `Show ${g.items.length - 1} more earlier updates`} onPress={() => setExpanded((e) => !e)} style={styles.stack}>
                {!expanded ? <><View style={[styles.layer, { left: 12, right: 12, top: 0 }]} /><View style={[styles.layer, { left: 24, right: 24, top: 6, opacity: 0.6 }]} /></> : null}
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral }}>{expanded ? 'Show fewer' : `+ ${g.items.length - 1} more earlier`}</Text>
              </Pressable>
            ) : null}
          </View>
        ))}

        {groups.length === 0 || mode === 'empty' ? (
          <EmptyState title="All clear" body="We’ll tell you when something needs you." />
        ) : null}
      </PullToRefresh>

      <BottomSheet visible={settings} onClose={() => setSettings(false)} title="What should we tell you?">
        <View style={{ backgroundColor: colors.card, borderRadius: 18, paddingHorizontal: 14 }}>
          {NOTIF_PREFS.map(([k, label, note], i) => (
            <View key={k} style={[styles.prefRow, i < NOTIF_PREFS.length - 1 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null]}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{label}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{note}</Text>
              </View>
              <Switch value={prefs[k]} onValueChange={(v) => notifStore.set({ prefs: { ...prefs, [k]: v } })} accessibilityLabel={label} />
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>
          Texts only with your permission. Reply STOP to opt out. No promotions in farewell mode.
        </Text>
      </BottomSheet>
    </View>
  );
}

function Row({ n, i, isRead, reduce }: { n: Notif; i: number; isRead: boolean; reduce: boolean }) {
  const [bg, fg] = TINT[n.kind];
  const ring = n.ring && !isRead && !reduce;
  const sway = useLoop(1600, 0);
  const swayStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${ring ? 10 * Math.sin(sway.value * Math.PI * 4) * (1 - sway.value) : 0}deg` }] }));
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(50 + i * 35)}
      exiting={reduce ? undefined : SlideOutLeft.duration(300)}
      layout={reduce ? undefined : LinearTransition.duration(300)}
    >
    <SwipeRow
      left={{ label: 'Mark read', color: swipeColors.read, onAction: () => notifStore.set((s) => ({ read: { ...s.read, [n.id]: true } })) }}
      right={{ label: 'Dismiss', color: swipeColors.dismiss, onAction: () => notifStore.set((s) => ({ gone: { ...s.gone, [n.id]: true } })) }}
    >
    <View style={[styles.item, { backgroundColor: isRead ? colors.surface : colors.card }]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${isRead ? '' : 'Unread. '}${n.title}. ${n.body}. ${n.time}`}
        onPress={() => { notifStore.set((s) => ({ read: { ...s.read, [n.id]: true } })); go(n.href); }}
        style={{ flex: 1, minWidth: 0, flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}
      >
        <View style={[styles.icon, { backgroundColor: bg }]}>
          <Animated.View style={swayStyle}>
            <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><Path d={PATHS[n.kind]} /></Svg>
          </Animated.View>
        </View>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{n.title}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{n.time}</Text>
          </View>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>{n.body}</Text>
        </View>
      </Pressable>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colors.coralFill, transform: [{ scale: isRead ? 0 : 1 }] }} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Dismiss: ${n.title}`}
          onPress={() => { Haptics.selectionAsync().catch(() => {}); notifStore.set((s) => ({ gone: { ...s.gone, [n.id]: true } })); }}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
        >
          <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={colors.text3} strokeWidth={2.4} strokeLinecap="round"><Path d="M6 6l12 12M18 6L6 18" /></Svg>
        </Pressable>
      </View>
    </View>
    </SwipeRow>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  count: { backgroundColor: colors.coralFill, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 2 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  stack: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginBottom: 10, paddingTop: 12 },
  layer: { position: 'absolute', height: 10, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, backgroundColor: colors.card, borderWidth: 1, borderTopWidth: 0, borderColor: colors.border },
  group: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3, paddingTop: 4 },
  item: { flexDirection: 'row', gap: 4, alignItems: 'flex-start', borderRadius: 20, paddingVertical: 8, paddingLeft: 14, paddingRight: 2, paddingTop: 14 },
  icon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  allClear: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  prefRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 6 },
});
