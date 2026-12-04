import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button } from './Button';
import { Blob } from './service/Blob';
import { HUE, QUIET, serviceColor } from '../theme/serviceColors';
import { Pip } from './pip/Pip';
import { useQuiet } from './motion/QuietMotion';
import { useSettings } from '../data/settings';
import { PawMark } from './motion/PawMark';
import { Text } from './ScaledText';
import { petImages } from '../data/images';
import type { Pet } from '../data/types';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

/** A friendly empty state: a real pet photo (or the paw mark), a line of warmth and one clear action. */
export function EmptyState({ title, body, action, onAction, photo, service }: { title: string; body: string; action?: string; onAction?: () => void; photo?: Pet['image']; service?: string }) {
  const reduce = useReduceMotion();
  const { pip } = useSettings();
  const quiet = useQuiet();
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)} style={s.wrap} accessibilityLiveRegion="polite">
      <Blob hue={quiet ? QUIET : service ? serviceColor(service) : HUE.peach} size={130}>
        {photo ? <Image source={petImages[photo]} style={s.photo} accessibilityLabel="" /> : pip && !quiet ? <Pip state="sleepy" size={96} /> : <View style={s.paw}><PawMark size={40} /></View>}
      </Blob>
      <Text accessibilityRole="header" style={s.title}>{title}</Text>
      <Text style={s.body}>{body}</Text>
      {action ? <Button label={action} variant="dark" height={48} fontSize={15} onPress={onAction} /> : null}
    </Animated.View>
  );
}
const s = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10, paddingVertical: 28, paddingHorizontal: 16 },
  photo: { width: 96, height: 96, borderRadius: 48 },
  paw: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal, textAlign: 'center' },
  body: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2, textAlign: 'center', maxWidth: 300 },
});
