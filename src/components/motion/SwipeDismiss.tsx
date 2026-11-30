import React from 'react';
import { StyleProp, ViewStyle } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** Wraps content so it can be swiped sideways to dismiss. With reduce motion it just disappears. */
export function SwipeDismiss({ onDismiss, children, style, distance = 80 }: { onDismiss: () => void; children: React.ReactNode; style?: StyleProp<ViewStyle>; distance?: number }) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-12, 12])
    .onUpdate((e) => {
      x.value = e.translationX;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > distance || Math.abs(e.velocityX) > 900) {
        x.value = reduce ? 0 : withTiming(Math.sign(e.translationX || 1) * 420, { duration: 200 }, (f) => { if (f) runOnJS(onDismiss)(); });
        if (reduce) runOnJS(onDismiss)();
      } else {
        x.value = reduce ? 0 : withSpring(0, spring.gentle);
      }
    });
  const st = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], opacity: 1 - Math.min(0.6, Math.abs(x.value) / 400) }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[style, st]}>{children}</Animated.View>
    </GestureDetector>
  );
}
