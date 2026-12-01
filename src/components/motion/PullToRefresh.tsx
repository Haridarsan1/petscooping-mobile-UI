import React, { useCallback, useState } from 'react';
import { ScrollViewProps, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { SharedValue, runOnJS, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { PawMark } from './PawMark';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

const THRESHOLD = 72;

/**
 * Pull down at the top of a list to refresh. A paw mark follows the pull, fills in at the threshold and bounces
 * while refreshing. It only takes over the gesture when the list is already at the top, so normal scrolling is
 * untouched. With reduce motion the paw just appears while refreshing. `onRefresh` may be async.
 */
export function PullToRefresh({ onRefresh, children, scrollYValue, ...scrollProps }: ScrollViewProps & { onRefresh: () => void | Promise<void>; children: React.ReactNode; /** share the scroll offset with a collapsing header */ scrollYValue?: SharedValue<number> }) {
  const reduce = useReduceMotion();
  const ownY = useSharedValue(0);
  const scrollY = scrollYValue ?? ownY;
  const pull = useSharedValue(0);
  const spin = useSharedValue(0);
  const [busy, setBusy] = useState(false);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const finish = useCallback(() => {
    pull.value = reduce ? 0 : withSpring(0, spring.gentle);
    setBusy(false);
  }, [pull, reduce]);
  const trigger = useCallback(() => {
    haptic.success();
    setBusy(true);
    pull.value = withSpring(THRESHOLD * 0.8, spring.gentle);
    if (!reduce) spin.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
    Promise.resolve(onRefresh()).finally(() => setTimeout(finish, 600));
  }, [onRefresh, finish, pull, spin, reduce]);

  const gesture = Gesture.Pan()
    .manualActivation(true)
    .onTouchesMove((e, manager) => {
      const t = e.allTouches[0];
      if (!t) return;
      if (scrollY.value <= 0 && !busy && t.absoluteY > 0) manager.activate();
      else manager.fail();
    })
    .onUpdate((e) => {
      if (e.translationY > 0) pull.value = Math.min(THRESHOLD * 1.6, e.translationY * 0.5);
    })
    .onEnd(() => {
      if (pull.value >= THRESHOLD) runOnJS(trigger)();
      else pull.value = withSpring(0, spring.gentle);
    });

  const paw = useAnimatedStyle(() => ({
    opacity: Math.min(1, pull.value / (THRESHOLD * 0.6)),
    transform: [{ translateY: pull.value - 40 }, { scale: 0.6 + Math.min(0.5, pull.value / (THRESHOLD * 2)) }, { rotate: `${spin.value * 14 - 7}deg` }],
  }));
  const content = useAnimatedStyle(() => ({ transform: [{ translateY: reduce ? 0 : pull.value * 0.35 }] }));

  return (
    <View style={{ flex: 1 }}>
      <Animated.View pointerEvents="none" style={[s.paw, paw]} accessibilityLiveRegion="polite" accessibilityLabel={busy ? 'Refreshing' : undefined}>
        <PawMark size={32} />
      </Animated.View>
      <GestureDetector gesture={gesture}>
        <Animated.View style={[{ flex: 1 }, content]}>
          <Animated.ScrollView {...scrollProps} onScroll={onScroll} scrollEventThrottle={16}>
            {children}
          </Animated.ScrollView>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const s = StyleSheet.create({ paw: { position: 'absolute', top: 56, left: 0, right: 0, alignItems: 'center', zIndex: 5 } });
