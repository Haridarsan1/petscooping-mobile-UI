import React from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { duration, stagger } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** Children fade and rise in one after another. With reduce motion they simply appear. */
export function StaggerList({ children, style, base = 0, quiet = false }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; base?: number; quiet?: boolean }) {
  const reduce = useReduceMotion();
  const items = React.Children.toArray(children);
  return (
    <View style={style}>
      {items.map((c, i) => (
        <Animated.View key={(c as React.ReactElement).key ?? i} entering={reduce ? undefined : FadeInDown.duration(quiet ? 700 : duration.slow).delay(base + stagger(i))}>
          {c}
        </Animated.View>
      ))}
    </View>
  );
}
