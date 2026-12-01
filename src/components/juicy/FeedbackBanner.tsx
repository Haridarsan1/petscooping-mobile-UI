import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, SlideInDown, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../Button';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { playSfx } from '../../data/sound';
import { colors, fonts } from '../../theme';
import { haptic } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

/**
 * Lesson and quiz feedback: slides up from the bottom. Green "Spot on!" when right, gold "Almost! Here's the trick"
 * when not, with the explanation and a big Continue button. The banner shakes once on a wrong answer. Pip reacts
 * (cheer / think). Reduce motion: it fades in and does not shake.
 */
export function FeedbackBanner({ correct, explanation, onContinue, continueLabel = 'Continue' }: { correct: boolean; explanation: string; onContinue: () => void; continueLabel?: string }) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const x = useSharedValue(0);
  useEffect(() => {
    if (correct) { haptic.success(); playSfx('correct'); return; }
    haptic.warning(); playSfx('almost');
    if (!reduce) x.value = withSequence(withTiming(-10, { duration: 60 }), withTiming(10, { duration: 80 }), withTiming(-7, { duration: 70 }), withTiming(7, { duration: 70 }), withTiming(0, { duration: 60 }));
  }, [correct, reduce, x]);
  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const bg = correct ? colors.leafTint : colors.sunnyTint;
  const ink = correct ? colors.leafInk : colors.sunnyInk;
  return (
    <Animated.View
      entering={reduce ? FadeIn.duration(120) : SlideInDown.springify().damping(12).stiffness(170)}
      accessibilityLiveRegion="assertive"
      style={[s.wrap, { backgroundColor: bg, borderTopColor: correct ? colors.leaf : colors.sunny, paddingBottom: Math.max(insets.bottom, 12) + 16 }, shake]}
    >
      <View style={s.row}>
        <Pip state={correct ? 'cheer' : 'think'} size={56} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.headingBold, fontSize: 20, color: ink }}>{correct ? 'Spot on!' : 'Almost! Here’s the trick'}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 22, color: ink }}>{explanation}</Text>
        </View>
      </View>
      <Button label={continueLabel} variant={correct ? 'green' : 'sunny'} onPress={onContinue} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 30, borderTopWidth: 4, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 32, gap: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
