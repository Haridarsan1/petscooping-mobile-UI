import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../Button';
import { ChevronLeft } from '../Icons';
import { LessonContent } from '../../data/careContent';
import { petImages } from '../../data/images';
import { colors, fonts, type } from '../../theme';
import { Demo0, Demo1, Demo2, Demo3, GlowDot, HeartGlyph } from './LessonDemos';
import { styles } from './styles';
import { useTourTarget } from '../demo/useTourTarget';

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
        <View style={styles.live}>
          <GlowDot />
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, letterSpacing: 0.7, color: '#fff' }}>LOOPING DEMO · CAPTIONS ON</Text>
        </View>
        {step === 0 && <Demo0 caption={cur.caption} />}
        {step === 1 && <Demo1 caption={cur.caption} />}
        {step === 2 && <Demo2 />}
        {step === 3 && <Demo3 />}
      </View>
      <ScrollView style={[styles.copyBox, { top: top + 60 + demoH + 20, bottom: 100 }]} contentContainerStyle={{ gap: 10 }} showsVerticalScrollIndicator={false}>
        <Animated.View key={step} entering={FadeInDown.duration(400)} style={{ gap: 10 }}>
          <Text style={styles.eyebrow}>Step {step + 1} of 4</Text>
          <Text accessibilityRole="header" style={[type.h1, { lineHeight: 28 }]}>{cur.title}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }}>{cur.body}</Text>
          <View style={styles.comfort}>
            <HeartGlyph color="#4E6651" size={18} />
            <Text style={{ flex: 1, fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.sageDark }}>{cur.comfort}</Text>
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
