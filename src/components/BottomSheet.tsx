import React from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown, runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Text } from './ScaledText';
import { colors, radius, type } from '../theme';
import { haptic, spring } from '../theme/motion';
import { useReduceMotion } from '../theme/useReduceMotion';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** accessibility label when there is no visible title */
  label?: string;
  /** auto: as tall as the content; half / full: a fixed share of the screen with scrolling content */
  snap?: 'auto' | 'half' | 'full';
  children: React.ReactNode;
};

/**
 * In-screen bottom sheet (Sheet v2). It rises with a spring, the backdrop fades, and it can be dragged down from
 * the handle or title to dismiss. It is keyboard aware. Rendered as an absolute overlay (not a native Modal) so it
 * stays inside the phone frame on the web. With reduce motion it only fades. Close is always also a visible button
 * or the backdrop, so the drag is never the only way out.
 */
export function BottomSheet({ visible, onClose, title, label, snap = 'auto', children }: Props) {
  if (!visible) return null;
  return <Sheet onClose={onClose} title={title} label={label} snap={snap}>{children}</Sheet>;
}

function Sheet({ onClose, title, label, snap, children }: Omit<Props, 'visible'>) {
  const reduce = useReduceMotion();
  const { height } = useWindowDimensions();
  const y = useSharedValue(0);
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .failOffsetX([-30, 30])
    .onUpdate((e) => {
      y.value = Math.max(0, e.translationY);
    })
    .onEnd((e) => {
      if (e.translationY > 110 || e.velocityY > 900) runOnJS(onClose)();
      else y.value = reduce ? 0 : withSpring(0, spring.gentle);
    });
  const drag = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const maxH = snap === 'half' ? height * 0.55 : snap === 'full' ? height * 0.92 : undefined;
  const body = maxH ? <ScrollView style={{ maxHeight: maxH }} contentContainerStyle={{ gap: 12 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView> : children;
  return (
    <Animated.View entering={FadeIn.duration(reduce ? 120 : 250)} exiting={FadeOut.duration(reduce ? 80 : 200)} style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={() => { haptic.tap(); onClose(); }} style={StyleSheet.absoluteFill} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} pointerEvents="box-none" style={styles.kav}>
        <Animated.View
          entering={reduce ? FadeIn.duration(120) : SlideInDown.springify().damping(spring.gentle.damping).stiffness(spring.gentle.stiffness + 60)}
          exiting={reduce ? FadeOut.duration(80) : SlideOutDown.duration(220)}
          style={styles.sheet}
          accessibilityViewIsModal
          accessibilityLabel={label ?? title}
        >
          <Animated.View style={reduce ? undefined : drag}>
            <GestureDetector gesture={pan}>
              <View style={styles.grab}>
                <View style={styles.handle} />
                {title ? <Text style={[type.h2, { marginBottom: 2 }]} accessibilityRole="header">{title}</Text> : null}
              </View>
            </GestureDetector>
            <View style={{ gap: 12 }}>{body}</View>
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim, justifyContent: 'flex-end', zIndex: 20 },
  kav: { justifyContent: 'flex-end' },
  sheet: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 24,
    paddingTop: 0,
    paddingBottom: 36,
  },
  grab: { paddingTop: 12, paddingBottom: 6, gap: 12 },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 5, backgroundColor: colors.borderStrong },
});
