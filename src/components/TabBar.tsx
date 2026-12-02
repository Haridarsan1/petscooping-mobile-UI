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
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M4 10.5L12 4l8 6.5V20h-5v-6h-6v6H4z" />
      </Svg>
    ),
  },
  pets: {
    label: 'Pets',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)}>
        <Circle cx={6.5} cy={10} r={2} />
        <Circle cx={10} cy={6} r={2} />
        <Circle cx={14} cy={6} r={2} />
        <Circle cx={17.5} cy={10} r={2} />
        <Path d="M12 12.5c-2.8 0-5 3-5 5 0 1.6 1.4 2.3 2.8 1.9.8-.2 1.5-.6 2.2-.6s1.4.4 2.2.6c1.4.4 2.8-.3 2.8-1.9 0-2-2.2-5-5-5z" />
      </Svg>
    ),
  },
  services: {
    label: 'Services',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)}>
        <Rect x={4} y={4} width={7} height={7} rx={2} />
        <Rect x={13} y={4} width={7} height={7} rx={2} />
        <Rect x={4} y={13} width={7} height={7} rx={2} />
        <Rect x={13} y={13} width={7} height={7} rx={2} />
      </Svg>
    ),
  },
  care: {
    label: 'Care',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinejoin="round">
        <Path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
      </Svg>
    ),
  },
  passport: {
    label: 'Passport',
    Icon: ({ color, active }) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={sw(active)} strokeLinejoin="round">
        <Rect x={5} y={3} width={14} height={18} rx={3} />
        <Circle cx={12} cy={11} r={3} />
        <Path d="M9 17h6" />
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

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const t = useT();
  useRecords();
  const hh = useHouseholdId();
  const attention = needsAttention(hh).length;
  const reduce = useReduceMotion();
  const [w, setW] = useState(0);
  const count = state.routes.filter((r) => TABS[r.name]).length || 1;
  const slot = w > 0 ? (w - 16) / count : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    const target = 8 + slot * state.index + slot / 2 - 14;
    x.value = reduce || x.value === 0 ? target : withSpring(target, spring.gentle);
  }, [state.index, slot, reduce, x]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <View style={styles.bar} accessibilityRole="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {slot > 0 ? <Animated.View pointerEvents="none" style={[styles.slider, slide]} /> : null}
      {state.routes.map((route, i) => {
        const def = TABS[route.name];
        if (!def) return null;
        const focused = state.index === i;
        const color = focused ? colors.coral : colors.text3;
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
            <View>
              <Bounce on={focused}><def.Icon color={color} active={focused} /></Bounce>
              {route.name === 'pets' && attention > 0 ? <View accessibilityLabel={`${attention} health items need attention`} style={styles.count}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill }}>{attention > 9 ? '9+' : attention}</Text></View> : null}
            </View>
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.bodyXBold : fonts.bodyBold }]}>{t(def.label)}</Text>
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
  count: { position: 'absolute', top: -6, right: -12, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.white },
  item: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  slider: { position: 'absolute', top: 0, left: 0, width: 28, height: 3, borderRadius: 3, backgroundColor: colors.coralFill },
  indicatorUnused: { position: 'absolute', top: -8, width: 28, height: 3, borderRadius: 3, backgroundColor: colors.coralFill },
  label: { fontSize: 13 },
});
