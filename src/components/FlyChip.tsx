import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { Text } from './ScaledText';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { colors, fonts } from '../theme';

type Pt = { x: number; y: number };
type Props = { label: string; from: Pt; to: Pt; onDone: () => void };

/** A small chip that flies in an arc from `from` to `to` (screen-relative), then calls onDone. Not rendered with reduce-motion. */
export function FlyChip({ label, from, to, onDone }: Props) {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withTiming(1, { duration: 750, easing: Easing.bezier(0.4, 0, 0.2, 1) }, (f) => {
      if (f) runOnJS(onDone)();
    });
  }, [p, onDone]);
  const style = useAnimatedStyle(() => {
    const t = p.value;
    return {
      opacity: t < 0.85 ? 1 : 1 - (t - 0.85) / 0.15,
      transform: [
        { translateX: from.x + (to.x - from.x) * t },
        { translateY: from.y + (to.y - from.y) * t - Math.sin(t * Math.PI) * 70 },
        { scale: 1 - 0.45 * t },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.chip, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={styles.txt}>{label}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  chip: { position: 'absolute', left: 0, top: 0, zIndex: 60, backgroundColor: colors.coralFill, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  txt: { fontFamily: fonts.bodyXBold, fontSize: 12.5, color: '#fff' },
});
