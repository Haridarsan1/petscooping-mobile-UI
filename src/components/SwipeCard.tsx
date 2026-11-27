import React, { useImperativeHandle, forwardRef } from 'react';
import { StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useReduceMotion } from '../theme/useReduceMotion';

export type SwipeCardHandle = { dismiss: () => void };

type Props = {
  onDismiss: () => void;
  children: React.ReactNode;
  style?: object;
};

const THRESHOLD = 90;

/**
 * Card that can be swiped left to dismiss, or dismissed with `ref.current.dismiss()` (used by the
 * "next" button so keyboard and switch-control users have the same action). Spring-back if released early.
 */
export const SwipeCard = forwardRef<SwipeCardHandle, Props>(function SwipeCard({ onDismiss, children, style }, ref) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);

  const fling = React.useCallback(() => {
    if (reduce) {
      onDismiss();
      return;
    }
    x.value = withTiming(-420, { duration: 320 }, (done) => {
      if (done) runOnJS(onDismiss)();
    });
  }, [onDismiss, reduce, x]);

  useImperativeHandle(ref, () => ({ dismiss: fling }), [fling]);

  const pan = Gesture.Pan()
    .activeOffsetX([-12, 12])
    .failOffsetY([-14, 14])
    .onUpdate((e) => {
      x.value = Math.min(0, e.translationX);
    })
    .onEnd((e) => {
      if (e.translationX < -THRESHOLD || e.velocityX < -900) {
        x.value = withTiming(-420, { duration: 220 }, (done) => {
          if (done) runOnJS(onDismiss)();
        });
      } else {
        x.value = reduce ? 0 : withSpring(0);
      }
    });

  const anim = useAnimatedStyle(() => ({
    opacity: 1 + x.value / 600,
    transform: [{ translateX: x.value }, { rotate: `${x.value / 30}deg` }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[StyleSheet.absoluteFill, style, anim]}>{children}</Animated.View>
    </GestureDetector>
  );
});
