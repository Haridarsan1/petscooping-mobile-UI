import React, { useState } from 'react';
import { Platform, Pressable, PressableProps, PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { HapticKind, fire, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from './QuietMotion';

const Base = Animated.createAnimatedComponent(Pressable);

export type AnimatedPressableProps = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle> | ((s: PressableStateCallbackType) => StyleProp<ViewStyle>);
  /** scale while pressed (1 = none) */
  scaleTo?: number;
  /** haptic on press (no-op on web and with reduce motion) */
  haptic?: HapticKind;
  /** web only: card tilts a few degrees toward the pointer on hover (off with reduce motion) */
  tilt?: boolean;
};

/**
 * Drop-in Pressable: springs down while pressed, optional haptic, a slight hover dim on the web and a
 * visible keyboard focus ring (global CSS). With reduce motion there is no scale and no haptic.
 */
export const AnimatedPressable = React.forwardRef<React.ElementRef<typeof Pressable>, AnimatedPressableProps>(function AnimatedPressable(
  { style, scaleTo = 0.97, haptic = 'none', onPressIn, onPressOut, onPress, onHoverIn, onHoverOut, disabled, tilt, ...rest },
  ref,
) {
  const quiet = useQuiet();
  const reduce = useReduceMotion() || quiet; // quiet (farewell) behaves like reduce motion: no bounce, no haptics
  const s = useSharedValue(1);
  const [pressed, setPressed] = useState(false);
  const [hover, setHover] = useState(false);
  const rx = useSharedValue(0);
  const ry = useSharedValue(0);
  const anim = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateX: `${rx.value}deg` }, { rotateY: `${ry.value}deg` }, { scale: s.value }],
  }));
  const canTilt = !!tilt && Platform.OS === 'web' && !reduce && !disabled;
  const tiltProps = canTilt
    ? {
        onMouseMove: (e: { currentTarget: HTMLElement; clientX: number; clientY: number }) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          ry.value = withSpring(px * 6, spring.gentle);
          rx.value = withSpring(-py * 6, spring.gentle);
        },
        onMouseLeave: () => {
          ry.value = withSpring(0, spring.gentle);
          rx.value = withSpring(0, spring.gentle);
        },
      }
    : {};
  // Hover only exists on the web; passed through an untyped object so native types stay simple.
  const hoverProps = {
    onHoverIn: (e: unknown) => {
      setHover(true);
      (onHoverIn as ((e: unknown) => void) | undefined)?.(e);
    },
    onHoverOut: (e: unknown) => {
      setHover(false);
      (onHoverOut as ((e: unknown) => void) | undefined)?.(e);
    },
  };
  const resolved = typeof style === 'function' ? style({ pressed, hovered: hover } as PressableStateCallbackType) : style;
  return (
    <Base
      ref={ref as never}
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        if (!reduce && !disabled) s.value = withSpring(scaleTo, spring.snappy);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        if (!reduce) s.value = withSpring(1, spring.gentle);
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (!reduce) fire(haptic);
        onPress?.(e);
      }}
      {...(hoverProps as object)}
      {...(tiltProps as object)}
      style={[resolved, Platform.OS === 'web' && hover && !disabled ? { opacity: 0.92 } : null, anim]}
    />
  );
});
