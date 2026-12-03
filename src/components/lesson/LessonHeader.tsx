import React, { useEffect } from 'react';
import { View } from 'react-native';
import { Text } from '../ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { BackButton } from '../BackButton';
import { LessonContent } from '../../data/careContent';
import { colors, fonts } from '../../theme';
import { HeartGlyph } from './LessonDemos';
import { styles } from './styles';

export type Phase = 'learn' | 'lure' | 'signal' | 'quiz' | 'practice' | 'done';

/** Close button, "path · lesson n of m · phase" label, progress bar and the learn-ring percentage. */
export function LessonHeader({ top, lesson, phase, prog, reduce }: { top: number; lesson: LessonContent; phase: Phase; prog: number; reduce: boolean }) {
  const progW = useSharedValue(prog);
  useEffect(() => {
    progW.value = reduce ? prog : withTiming(prog, { duration: 600 });
  }, [prog, reduce, progW]);
  const progStyle = useAnimatedStyle(() => ({ width: `${progW.value}%` }));

  const phaseName = { learn: 'learn', lure: 'treat game', signal: 'pick one', quiz: 'quick check', practice: 'practice', done: 'complete' }[phase];
  const learnPct = phase === 'done' ? '80%' : '60%';

  return (
    <View style={[styles.header, { top }]}>
      <BackButton variant="close" label="Close lesson" fallback="/care" />
      <View style={{ flex: 1, gap: 6 }}>
        <Text numberOfLines={1} style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>
          {lesson.pathLabel} · lesson {lesson.lessonNo} of {lesson.lessonTotal} · {phaseName}
        </Text>
        <View style={styles.progTrack} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: prog }}>
          <Animated.View style={[styles.progFill, progStyle]} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <HeartGlyph />
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral }}>{learnPct}</Text>
      </View>
    </View>
  );
}
