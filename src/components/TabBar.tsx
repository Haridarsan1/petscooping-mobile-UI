import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '../theme';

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

export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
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
            accessibilityLabel={def.label}
            accessibilityState={{ selected: focused }}
            style={styles.item}
          >
            {focused ? <View style={styles.indicator} /> : null}
            <def.Icon color={color} active={focused} />
            <Text style={[styles.label, { color, fontFamily: focused ? fonts.bodyXBold : fonts.bodyBold }]}>{def.label}</Text>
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
  item: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', gap: 3 },
  indicator: { position: 'absolute', top: -8, width: 28, height: 3, borderRadius: 3, backgroundColor: colors.coral },
  label: { fontSize: 11 },
});
