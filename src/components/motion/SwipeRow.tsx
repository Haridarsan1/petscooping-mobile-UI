import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { AnimatedPressable } from './AnimatedPressable';
import { colors, fonts, radius } from '../../theme';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

export type SwipeAction = { label: string; color: string; onAction: () => void };
const REVEAL = 104;

/**
 * Swipe a row to reveal an action: left reveals `right` action's button on the right edge, and so on. The
 * action only runs when its revealed button is tapped (that is the confirm step). Every action here also exists
 * as a visible button on the row, so the swipe is a shortcut, never the only way. Reduce motion: no sliding;
 * the revealed buttons are simply not used.
 */
export function SwipeRow({ left, right, children }: { left?: SwipeAction; right?: SwipeAction; children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const pan = Gesture.Pan()
    .enabled(!reduce)
    .activeOffsetX([-14, 14])
    .failOffsetY([-12, 12])
    .onStart(() => {
      start.value = x.value;
    })
    .onUpdate((e) => {
      const next = start.value + e.translationX;
      x.value = Math.max(right ? -REVEAL - 24 : 0, Math.min(left ? REVEAL + 24 : 0, next));
    })
    .onEnd(() => {
      const target = x.value > REVEAL * 0.55 && left ? REVEAL : x.value < -REVEAL * 0.55 && right ? -REVEAL : 0;
      x.value = withSpring(target, spring.snappy);
    });
  const fg = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const close = () => { x.value = withSpring(0, spring.snappy); };
  const run = (a: SwipeAction) => () => { haptic.select(); close(); a.onAction(); };
  return (
    <View style={s.wrap}>
      {left ? (
        <View style={[s.under, { left: 0, backgroundColor: left.color }]}>
          <AnimatedPressable accessibilityRole="button" accessibilityLabel={`Confirm: ${left.label}`} onPress={run(left)} style={s.btn}><Text style={s.txt}>{left.label}</Text></AnimatedPressable>
        </View>
      ) : null}
      {right ? (
        <View style={[s.under, { right: 0, backgroundColor: right.color }]}>
          <AnimatedPressable accessibilityRole="button" accessibilityLabel={`Confirm: ${right.label}`} onPress={run(right)} style={s.btn}><Text style={s.txt}>{right.label}</Text></AnimatedPressable>
        </View>
      ) : null}
      <GestureDetector gesture={pan}>
        <Animated.View style={fg}>{children}</Animated.View>
      </GestureDetector>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { borderRadius: radius.xl, overflow: 'hidden' },
  under: { position: 'absolute', top: 0, bottom: 0, width: REVEAL + 40, justifyContent: 'center', alignItems: 'center' },
  btn: { minHeight: 44, minWidth: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  txt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' },
});
export const swipeColors = { skip: colors.inverse, reschedule: colors.sage, read: colors.sage, dismiss: colors.coralFill };
