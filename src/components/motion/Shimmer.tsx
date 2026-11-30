import React, { useEffect } from 'react';
import { LayoutChangeEvent, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** A skeleton block with a light sweep. The sweep is dropped (a calm static block) with reduce motion. */
export function Shimmer({ h, w = '100%', r = radius.lg, style }: { h: number; w?: number | `${number}%`; r?: number; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const width = useSharedValue(0);
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    p.value = withRepeat(withTiming(1, { duration: 1300, easing: Easing.inOut(Easing.quad) }), -1);
  }, [reduce, p]);
  const sweep = useAnimatedStyle(() => ({ transform: [{ translateX: -width.value + p.value * width.value * 2 }] }));
  return (
    <View
      onLayout={(e: LayoutChangeEvent) => { width.value = e.nativeEvent.layout.width; }}
      style={[{ height: h, width: w as never, borderRadius: r, backgroundColor: colors.border, overflow: 'hidden' }, style]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {reduce ? null : (
        <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
          <LinearGradient colors={['rgba(255,255,255,0)', 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      )}
    </View>
  );
}
