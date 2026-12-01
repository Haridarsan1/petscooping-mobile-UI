import React from 'react';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from './QuietMotion';

/**
 * Card-to-detail transition (pet card, service card, visit card → their detail screen): the screen grows from the
 * card's scale and fades in with a small spring. This is a matched scale-and-fade, not a true shared element, so it
 * behaves the same on the web and phones. With reduce motion (or in quiet screens) it is a short fade.
 */
export function HeroEnter({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  return (
    <Animated.View entering={reduce || quiet ? FadeIn.duration(160) : ZoomIn.springify().damping(15).stiffness(170).withInitialValues({ transform: [{ scale: 0.9 }] })} style={{ flex: 1 }}>
      {children}
    </Animated.View>
  );
}
