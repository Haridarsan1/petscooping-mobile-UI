import { useEffect, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated, { Easing, FadeInDown, ZoomIn, runOnJS, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../Button';
import { PawBurst } from '../PawBurst';
import { LessonContent } from '../../data/careContent';
import { petImages } from '../../data/images';
import { colors, fonts } from '../../theme';
import { styles } from './styles';

/* ---------- quiz ---------- */

export function LessonQuiz({ top, lesson, q, answer, correct, burst, reduce, onAnswer, onNext }: {
  top: number; lesson: LessonContent; q: number; answer: number | null; correct: boolean; burst: boolean; reduce: boolean; onAnswer: (i: number) => void; onNext: () => void;
}) {
  const quiz = lesson.quiz[q];
  const { height: winH } = useWindowDimensions();
  const answered = answer !== null;
  const x = useSharedValue(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (answered && !correct && !reduce) {
      x.value = withSequence(withTiming(-10, { duration: 90 }), withTiming(9, { duration: 90 }), withTiming(-6, { duration: 90 }), withTiming(4, { duration: 90 }), withTiming(0, { duration: 90 }));
    }
  }, [answered, correct, reduce, x]);
  const card = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }, { rotate: `${x.value > 40 ? x.value / 20 : 0}deg` }], opacity: x.value > 40 ? Math.max(0, 1 - (x.value - 40) / 300) : 1 }));

  const next = () => {
    if (!answered || leaving) return;
    if (reduce) return onNext();
    setLeaving(true);
    x.value = withTiming(450, { duration: 340, easing: Easing.in(Easing.quad) }, (f) => {
      if (f) runOnJS(onNext)();
    });
  };

  return (
    <View style={[styles.quizWrap, { top: top + 66 }]}>
      <Text style={styles.eyebrow}>Quick check · {q + 1} of {lesson.quiz.length}</Text>
      <View style={{ flex: 1 }}>
        <View style={{ position: 'absolute', left: 16, right: 16, top: 16, bottom: 0, borderRadius: 28, backgroundColor: colors.border }} />
        <Animated.View entering={reduce ? undefined : ZoomIn.duration(450)} style={[styles.quizCard, { borderColor: answered ? (correct ? colors.sage : colors.gold) : 'transparent' }, card]}>
          <ScrollView contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Image source={petImages[lesson.petImage ?? 'bella']} style={{ width: '100%', height: winH < 700 ? 90 : 170, borderRadius: 20 }} contentFit="cover" accessibilityLabel="" />
          <Text style={{ fontFamily: fonts.heading, fontSize: 19, lineHeight: 25, color: colors.charcoal }}>{quiz.text}</Text>
          {quiz.options.map((t, i) => {
            const isRight = i === quiz.right;
            const chosen = answer === i;
            const bg = !answered ? colors.cream : isRight ? colors.sageLight : chosen ? colors.goldTint : colors.cream;
            const bd = !answered ? colors.border : isRight ? colors.sage : chosen ? colors.gold : colors.border;
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityLabel={`${i === 0 ? 'A' : 'B'}: ${t}`}
                disabled={answered}
                onPress={() => onAnswer(i)}
                style={[styles.option, { backgroundColor: bg, borderColor: bd }]}
              >
                <View style={[styles.letter, { backgroundColor: answered && isRight ? colors.sage : colors.card }]}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: answered && isRight ? '#fff' : colors.text2 }}>{i === 0 ? 'A' : 'B'}</Text>
                </View>
                <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>{t}</Text>
              </Pressable>
            );
          })}
          {answered ? (
            <Animated.View entering={FadeInDown.duration(350)} style={[styles.feedback, { backgroundColor: correct ? colors.sageLight : colors.goldTint }]} accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: correct ? colors.sageDark : colors.goldDark }}>{correct ? 'Spot on!' : 'Close! Here’s the trick'}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: correct ? colors.sageDark : colors.goldDark }}>{quiz.why}</Text>
            </Animated.View>
          ) : null}
          </ScrollView>
          <PawBurst active={burst} count={12} spread={70} top="40%" />
        </Animated.View>
      </View>
      <Button
        label={q === lesson.quiz.length - 1 ? 'Start practice' : 'Next question'}
        disabled={!answered}
        onPress={next}
        style={!answered ? { backgroundColor: colors.border } : null}
        textStyle={!answered ? { color: colors.text3 } : null}
      />
    </View>
  );
}
