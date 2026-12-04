import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import { useAccount } from '../data/session';
import { colors, fonts } from '../theme';

const ICONS: Record<string, { label: string; draw: (c: string, a: boolean) => React.ReactElement }> = {
  index: {
    label: 'Today',
    draw: (c, a) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={a ? c : 'none'} fillOpacity={a ? 0.2 : 1} stroke={c} strokeWidth={a ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
        <Circle cx={12} cy={9.5} r={2.5} />
      </Svg>
    ),
  },
  schedule: {
    label: 'Schedule',
    draw: (c, a) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={a ? c : 'none'} fillOpacity={a ? 0.2 : 1} stroke={c} strokeWidth={a ? 2 : 1.8} strokeLinecap="round">
        <Rect x={4} y={5} width={16} height={15} rx={3} />
        <Path d="M4 10h16M9 3v4M15 3v4" />
      </Svg>
    ),
  },
  issues: {
    label: 'Issues',
    draw: (c, a) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={a ? c : 'none'} fillOpacity={a ? 0.2 : 1} stroke={c} strokeWidth={a ? 2 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 4l9 16H3z" />
        <Path d="M12 10v4M12 17v.5" />
      </Svg>
    ),
  },
  me: {
    label: 'Me',
    draw: (c, a) => (
      <Svg width={22} height={22} viewBox="0 0 24 24" fill={a ? c : 'none'} fillOpacity={a ? 0.2 : 1} stroke={c} strokeWidth={a ? 2 : 1.8} strokeLinecap="round">
        <Circle cx={12} cy={8} r={4} />
        <Path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </Svg>
    ),
  },
};

export function ProTabBar({ state, navigateToTab }: BottomTabBarProps) {
  const role = useAccount()?.role;
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {state.routes.map((route, i) => {
        const def = ICONS[route.name];
        if (!def) return null;
        // Schedule and Issues are Care Pro tools; trainers and vets have just Today and Me.
        if ((route.name === 'schedule' || route.name === 'issues') && role !== 'pro') return null;
        const focused = state.index === i;
        const color = focused ? colors.coral : colors.text3;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={def.label}
            accessibilityState={{ selected: focused }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              if (!focused) navigateToTab(route.key);
            }}
            style={styles.item}
          >
            {def.draw(color, focused)}
            <Text style={{ fontSize: 13, color, fontFamily: focused ? fonts.bodyXBold : fonts.bodyBold }}>{def.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 84, flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 8, paddingTop: 8, paddingBottom: 22 },
  item: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
});
