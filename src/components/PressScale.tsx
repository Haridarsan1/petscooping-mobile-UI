import React from 'react';
import { PressableProps, StyleProp, ViewStyle } from 'react-native';
import { AnimatedPressable } from './motion/AnimatedPressable';

type Props = Omit<PressableProps, 'style'> & { style?: StyleProp<ViewStyle>; scaleTo?: number; tilt?: boolean };

/** Kept for existing imports: a press-scale Pressable. Now a thin wrapper over AnimatedPressable (spring, hover, focus ring). */
export function PressScale({ scaleTo = 0.94, ...rest }: Props) {
  return <AnimatedPressable scaleTo={scaleTo} {...rest} />;
}
