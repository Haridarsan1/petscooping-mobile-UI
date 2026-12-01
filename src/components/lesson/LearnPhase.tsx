import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../Button';
import { Pip } from '../pip/Pip';
import { ChevronLeft } from '../Icons';
import { LessonContent } from '../../data/careContent';
import { petImages } from '../../data/images';
import { colors, fonts, type } from '../../theme';
import { Demo0, Demo1, Demo2, Demo3, GlowDot, HeartGlyph } from './LessonDemos';
import { styles } from './styles';
import { useTourTarget } from '../demo/useTourTarget';
import { Badge } from '../Badge';

/** The four animated "learn" steps: looping demo, step copy and the previous / next footer. */
export function LearnPhase({ top, demoH, lesson, step, setStep, onQuickCheck }: {
  top: number; demoH: number; lesson: LessonContent; step: number; setStep: (n: number) => void; onQuickCheck: () => void;
}) {
  const cur = lesson.steps[step];
  const tourDemo = useTourTarget('lesson-demo');
  return (
    <>
      <View {...tourDemo} style={[styles.demo, { top: top + 60, height: demoH }]}>
        <Image source={petImages[lesson.petImage ?? 'bella']} style={[StyleSheet.absoluteFill, { opacity: 0.92 }]} contentFit="cover" accessibilityLabel={`${lesson.petName} used to demonstrate the lesson`} />
        <Badge label="Looping demo" tone="dark" small icon={<GlowDot />} style={styles.live} />
        {step === 0 && <Demo0 caption={cur.caption} />}
        {step === 1 && <Demo1 caption={cur.caption} />}
        {step === 2 && <Demo2 />}
        {step === 3 && <Demo3 />}
      </View>
      <ScrollView style={[styles.copyBox, { top: top + 60 + demoH + 20, bottom: 100 }]} contentContainerStyle={{ gap: 10 }} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeInDown.springify().damping(10).stiffness(170)} style={{ gap: 10 }}>
          <Text style={styles.eyebrow}>Step {step + 1} of 4</Text>
          <Text accessibilityRole="header" style={[type.h1, { lineHeight: 28 }]}>{cur.title}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text2 }}>{cur.body}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
            <Pip state={step === 3 ? 'proud' : 'idle'} size={52} />
            <View style={[styles.comfort, { flex: 1, borderRadius: 18, borderBottomLeftRadius: 6 }]}>
              <HeartGlyph color="#4E6651" size={18} />
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, lineHeight: 21, color: colors.sageDark }}>{cur.comfort}</Text>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
      <View style={styles.footer}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous step" onPress={() => setStep(Math.max(0, step - 1))} style={styles.prev}>
          <ChevronLeft size={20} />
        </Pressable>
        <Button label={step === 3 ? 'Quick check' : 'Next step'} flex onPress={() => (step === 3 ? onQuickCheck() : setStep(step + 1))} />
      </View>
    </>
  );
}
