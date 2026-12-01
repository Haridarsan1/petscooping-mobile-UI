import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { colors, fonts } from '../theme';
import { spring } from '../theme/motion';
import { useReduceMotion } from '../theme/useReduceMotion';
import { useQuiet } from './motion/QuietMotion';

const CHIP_LIP = 3;

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** long-press (e.g. a context menu); the same action should exist as a visible button */
  onLongPress?: () => void;
  left?: React.ReactNode;
  /** rounded rectangle (stage pickers) instead of a pill (pet switcher) */
  square?: boolean;
  flex?: boolean;
  /** web only: tilts a few degrees toward the pointer on hover (pet cards) */
  tilt?: boolean;
  /** accessibility role: a choice among options is a radio/switch, everything else a button */
  role?: 'button' | 'switch' | 'radio';
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/** Chip3D: a chunky chip with a lip that presses down. Selected chips fill with the dark colour. */
export function Chip({ label, selected, onPress, onLongPress, left, square, flex, tilt, role = 'button', height = 44, style }: Props) {
  const reduce = useReduceMotion();
  const quiet = useQuiet();
  const y = useSharedValue(0);
  const face = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const h = Math.max(44, height);
  const r = square ? 14 : 18;
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={role === 'button' ? { selected: !!selected } : { checked: !!selected }}
      accessibilityLabel={label}
      haptic="select"
      tilt={tilt}
      scaleTo={1}
      onPressIn={() => { y.value = reduce || quiet ? CHIP_LIP : withSpring(CHIP_LIP, spring.snappy); }}
      onPressOut={() => { y.value = reduce || quiet ? 0 : withSpring(0, spring.bouncy); }}
      onPress={() => onPress?.()}
      onLongPress={onLongPress}
      delayLongPress={380}
      style={[{ height: h + CHIP_LIP, borderRadius: r }, flex ? { flex: 1 } : null, style]}
    >
      <View style={[StyleSheet.absoluteFill, { top: CHIP_LIP, borderRadius: r, backgroundColor: selected ? colors.charcoalLip : colors.lip }]} />
      <Animated.View
        style={[
          styles.base,
          { height: h, borderRadius: r, borderColor: selected ? colors.charcoal : colors.border, backgroundColor: selected ? colors.inverse : colors.card },
          face,
        ]}
      >
        <View style={styles.row}>
          {left}
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: selected ? '#FFFFFF' : square ? colors.text2 : colors.charcoal }}>{label}</Text>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
