import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { needsAttention, useRecords } from '../data/petRecords';
import { useHouseholdId } from '../data/session';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import { useT } from '../data/i18n';
import { colors, fonts } from '../theme';
import { spring } from '../theme/motion';
import { useReduceMotion } from '../theme/useReduceMotion';

export const TAB_BAR_HEIGHT = 84;

type IconProps = { color: string; active: boolean };
const sw = (a: boolean) => (a ? 2 : 1.8);

const TABS: Record<string, { label: string; Icon: (p: IconProps) => React.ReactElement }> = {
  index: {
    label: 'Home',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={active ? color : 'none'} fillOpacity={active ? 0.2 : 1} stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 10.5L12 4l8 6.5V20h-5v-6h-6v6H4z" />
      </Svg>
    ),
  },
  visits: {
    label: 'Visits',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={active ? color : 'none'} fillOpacity={active ? 0.2 : 1} stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
        <Rect x={4} y={5} width={16} height={15} rx={3} />
        <Path d="M4 10h16M8 3v4M16 3v4M9.5 15l2 2 3.5-4" />
      </Svg>
    ),
  },
  book: {
    label: 'Book',
    Icon: ({ color, active }) => (
      <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={active ? 2.6 : 2.4} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 5v14M5 12h14" />
      </Svg>
    ),
  },
  pets: {
    label: 'Pets',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={active ? color : 'none'} fillOpacity={active ? 0.2 : 1} stroke={color} strokeWidth={sw(active)} strokeLinejoin="round" strokeLinecap="round">
        <Circle cx={6.5} cy={10} r={1.8} /><Circle cx={10} cy={6} r={1.8} /><Circle cx={14} cy={6} r={1.8} /><Circle cx={17.5} cy={10} r={1.8} />
        <Path d="M12 12c-2.8 0-5.2 3-5.2 5.4 0 1.5 1.3 2.3 2.6 1.9.9-.3 1.7-.7 2.6-.7s1.7.4 2.6.7c1.3.4 2.6-.4 2.6-1.9C17.2 15 14.8 12 12 12z" />
      </Svg>
    ),
  },
  account: {
    label: 'Account',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={active ? color : 'none'} fillOpacity={active ? 0.2 : 1} stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
        <Circle cx={12} cy={8.5} r={3.5} />
        <Path d="M5 20c.6-3.6 3.4-5.5 7-5.5s6.4 1.9 7 5.5" />
      </Svg>
    ),
  },
};

function Bounce({ on, children }: { on: boolean; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const k = useSharedValue(1);
  useEffect(() => {
    if (on && !reduce) k.value = withSequence(withSpring(1.22, spring.snappy), withSpring(1, spring.bouncy));
  }, [on, reduce, k]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return <Animated.View style={st}>{children}</Animated.View>;
}

/** Routes that still open but have no tab of their own: they light up the Pets tab. */
const FOLDED_INTO: Record<string, string> = { care: 'pets', health: 'pets' };

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  useRecords();
  const hh = useHouseholdId();
  // A badge appears only for something overdue (health), and says what it counts. Unread messages live on Account → Messages and the Home chat icon.
  const overdue = needsAttention(hh).filter((x) => x.status === 'overdue' || x.status === 'expired').length;
  const focusedName = state.routes[state.index]?.name ?? '';
  const activeName = FOLDED_INTO[focusedName] ?? focusedName;
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const visible = state.routes.filter((r) => TABS[r.name]);
  const count = visible.length || 1;
  const slot = w > 0 ? (w - 16) / count : 0;
  const pos = Math.max(0, visible.findIndex((r) => r.name === activeName));
  const x = useSharedValue(0);
  useEffect(() => {
    const target = 8 + slot * pos + slot / 2 - 14;
    x.value = reduce || x.value === 0 ? target : withSpring(target, spring.gentle);
  }, [pos, slot, reduce, x]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={styles.bar} accessibilityRole="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {slot > 0 ? <Animated.View pointerEvents="none" style={[styles.slider, slide]} /> : null}
      {state.routes.map((route) => {
        const def = TABS[route.name];
        if (!def) return null;
        const focused = activeName === route.name;
        const raised = route.name === 'book';
        const color = raised ? colors.onFill : focused ? colors.coral : colors.text3;
        const onPress = () => {
          Haptics.selectionAsync().catch(() => {});
          if (!focused) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            onPress={onPress}
            accessibilityRole="tab"
            accessibilityLabel={t(def.label)}
            accessibilityState={{ selected: focused }}
            style={styles.item}
          >
            <View style={raised ? styles.raised : undefined}>
              <Bounce on={focused}><def.Icon color={color} active={focused} /></Bounce>
              {route.name === 'pets' && overdue > 0 ? <View accessible accessibilityLabel={`${overdue} overdue health ${overdue === 1 ? 'item' : 'items'} for your pets`} style={styles.count}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill }}>{overdue > 9 ? '9+' : overdue}</Text></View> : null}
            </View>
            <Text style={[styles.label, { color: raised ? (focused ? colors.coral : colors.text2) : color, fontFamily: focused ? fonts.bodyXBold : fonts.bodyBold }, raised ? { marginTop: 30 } : null]}>{t(def.label)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: TAB_BAR_HEIGHT,
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 22,
  },
  raised: { position: 'absolute', top: -22, left: '50%', marginLeft: -28, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.coralFill, borderBottomWidth: 4, borderBottomColor: colors.coralLip, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  item: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  slider: { position: 'absolute', top: 0, left: 0, width: 28, height: 3, borderRadius: 3, backgroundColor: colors.coralFill },
  indicatorUnused: { position: 'absolute', top: -8, width: 28, height: 3, borderRadius: 3, backgroundColor: colors.coralFill },
  label: { fontSize: 13 },
});
