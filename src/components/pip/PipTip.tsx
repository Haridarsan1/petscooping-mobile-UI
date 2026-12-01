import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { useQuiet } from '../motion/QuietMotion';
import { CloseIcon } from '../Icons';
import { Pip } from './Pip';
import { Text } from '../ScaledText';
import { dismissTip, nextTip, tipFor, useTipState } from '../../data/tips';
import { useSettings } from '../../data/settings';
import { colors, fonts } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

/**
 * Pip's tip bubble: one short care tip from the lessons, rotating each day (tap the bubble for the next one) and
 * dismissable with the X. Hidden when the mascot is off and in quiet (farewell) screens.
 */
export function PipTip({ householdId }: { householdId: string }) {
  const { pip } = useSettings();
  const quiet = useQuiet();
  const reduce = useReduceMotion();
  const st = useTipState();
  const tip = tipFor(householdId, st.offset);
  if (!pip || quiet || st.dismissed || !tip) return null;
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)} exiting={reduce ? undefined : FadeOut.duration(150)} style={s.row}>
      <Pip state="wave" size={52} />
      <View style={s.bubble}>
        <View style={s.tail} />
        <Pressable accessibilityRole="button" accessibilityLabel={`Pip’s tip. ${tip.q}. ${tip.a}. Tap for another tip.`} onPress={nextTip} scaleTo={0.98} style={{ flex: 1, minHeight: 44, justifyContent: 'center', paddingVertical: 8, paddingLeft: 14, paddingRight: 4 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{tip.q}?</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>{tip.a}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss tip" onPress={dismissTip} style={s.close}>
          <CloseIcon size={16} color={colors.text3} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: 20 },
  bubble: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', backgroundColor: colors.card, borderRadius: 18, borderWidth: 2, borderColor: colors.border, borderBottomWidth: 4, borderBottomColor: colors.lip },
  tail: { position: 'absolute', left: -8, top: 20, width: 12, height: 12, backgroundColor: colors.card, borderLeftWidth: 2, borderBottomWidth: 2, borderColor: colors.border, transform: [{ rotate: '45deg' }] },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
