import { markLessonDone } from '../../data/careLog';
import React, { useEffect, useState } from 'react';
import { questEvent } from '../../data/quests';
import { ScrollView, View } from 'react-native';
import { Celebration } from '../juicy/Celebration';
import { Text } from '../ScaledText';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Path } from 'react-native-svg';
import { Button } from '../Button';
import { PawBurst } from '../PawBurst';
import { RingStamp, StampInner } from '../RingStamp';
import { LessonContent } from '../../data/careContent';
import { go } from '../../nav';
import { colors, fonts, type } from '../../theme';
import { styles } from './styles';

/* ---------- done ---------- */

export function LessonDone({ top, lesson, reps }: { top: number; lesson: LessonContent; reps: number }) {
  const sit = !lesson.repNoun; // the original Teach "Sit" lesson keeps its wording
  const stamp = lesson.stampName.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
  const text = reps > 0
    ? sit
      ? `${lesson.petName} sat ${reps} ${reps === 1 ? 'time' : 'times'} this session and earned the Sit Star stamp.`
      : `${lesson.petName} had ${reps} ${lesson.repNoun}${reps === 1 ? '' : 's'} this session and earned the ${stamp} stamp.`
    : sit
      ? 'Every session counts, even the wobbly ones. Sit Star stamp earned.'
      : `Every session counts, even the quiet ones. ${stamp} stamp earned.`;
  const [party, setParty] = useState(true);
  useEffect(() => { questEvent('lesson'); markLessonDone(lesson.slug); }, [lesson.slug]);
  return (
    <>
    <Celebration visible={party} tone="leaf" title="Lesson complete!" stamp={lesson.stampName} subtitle={`${lesson.petName} earned a new stamp.`} number={reps > 0 ? reps : undefined} unit={reps > 0 ? (sit ? (reps === 1 ? 'sit' : 'sits') : `${lesson.repNoun}${reps === 1 ? '' : 's'}`) : undefined} onContinue={() => setParty(false)} />
    <ScrollView style={[styles.done, { top: top + 68 }]} contentContainerStyle={{ alignItems: 'center', gap: 14, paddingBottom: 32, flexGrow: 1 }}>
      <View style={{ width: 150, height: 150, alignItems: 'center', justifyContent: 'center' }}>
        <RingStamp size={140} color={colors.coral} rot={-6} delay={100} borderWidth={4} accessibilityLabel={`${stamp} stamp earned`}>
          <StampInner size={114} color={colors.coral} title={lesson.stampName} sub={`NOV 27 · ${lesson.petName.toUpperCase()}`} titleSize={17} subSize={11} />
        </RingStamp>
        <PawBurst active count={16} spread={120} delay={350} />
      </View>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(700)} style={styles.eyebrow}>New passport stamp</Animated.Text>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(800)} accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>Lovely work, {lesson.ownerName ?? 'Maya'}</Animated.Text>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(900)} style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>{text}</Animated.Text>
      <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(1000)} style={{ width: '100%', flexDirection: 'row', gap: 10 }}>
        <View style={[styles.statBox, { backgroundColor: colors.pinkTint }]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coralPressed }}>Learn ring</Text>
          <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal }}>60% → 80%</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.sageLight }]}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>Path progress</Text>
          <Text style={{ fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal }}>3 of 8</Text>
        </View>
      </Animated.View>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(1100)} style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, textAlign: 'center' }}>
        Added to {lesson.petName}’s timeline. {sit ? 'Her trainer' : 'Your care team'} will see it before the next session.
      </Animated.Text>
      <View style={{ marginTop: 'auto', width: '100%', flexDirection: 'row', gap: 10 }}>
        <Button label="See passport" variant="outline" flex fontSize={16} onPress={() => go('/passport')} />
        <Button label="Back to Home" flex fontSize={16} onPress={() => go('/')} />
      </View>
    </ScrollView>
    </>
  );
}
