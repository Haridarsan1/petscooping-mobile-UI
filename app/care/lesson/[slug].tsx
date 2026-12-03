import React, { useState } from 'react';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { View, useWindowDimensions } from 'react-native';
import { Text } from '../../../src/components/ScaledText';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { HelpSheet } from '../../../src/components/lesson/HelpSheet';
import { LearnPhase } from '../../../src/components/lesson/LearnPhase';
import { LessonDone } from '../../../src/components/lesson/LessonDone';
import { LessonHeader, Phase } from '../../../src/components/lesson/LessonHeader';
import { LessonPractice } from '../../../src/components/lesson/LessonPractice';
import { LureGame, SignalGame } from '../../../src/components/lesson/LessonGames';
import { LessonQuiz } from '../../../src/components/lesson/LessonQuiz';
import { styles } from '../../../src/components/lesson/styles';
import { api } from '../../../src/data/api';
import { LessonContent } from '../../../src/data/careContent';
import { useApi } from '../../../src/data/useApi';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

export default function LessonRoute() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const lesson = useApi<LessonContent | null>(() => api.getLesson(String(slug)), [slug]);
  const top = useTopPad();
  if (lesson === undefined) return <ScreenSkeleton variant="detail" />;
  if (lesson === null) {
    return (
      <View style={[styles.root, { paddingTop: top, paddingHorizontal: 24, gap: 14 }]}>
        <BackButton variant="close" fallback="/care" />
        <Text accessibilityRole="header" style={type.h1}>This lesson is coming soon</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text2 }}>
          The demo includes one full animated lesson, “Teach Sit”. Other lessons in the path will arrive with the content team.
        </Text>
        <Button label="Try “Teach Sit”" onPress={() => go('/care/lesson/sit')} />
      </View>
    );
  }
  return <Lesson lesson={lesson} top={top} />;
}

function Lesson({ lesson, top }: { lesson: LessonContent; top: number }) {
  const reduce = useReduceMotion();
  const { height: winH } = useWindowDimensions();
  // On short screens the demo shrinks so the step text and buttons stay visible.
  const demoH = Math.max(170, Math.min(330, winH - top - 60 - 100 - 190));
  const [phase, setPhase] = useState<Phase>('learn');
  const [step, setStep] = useState(0);
  const [q, setQ] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [reps, setReps] = useState(0);
  const [help, setHelp] = useState(false);
  const [quizBurst, setQuizBurst] = useState(false);

  const quiz = lesson.quiz[q];
  const answered = answer !== null;
  const correct = answered && answer === quiz.right;

  const prog =
    phase === 'learn' ? 8 + step * 10
    : phase === 'lure' ? 44
    : phase === 'signal' ? 47
    : phase === 'quiz' ? 48 + q * 10 + (answered ? 8 : 0)
    : phase === 'practice' ? 70 + Math.min(lesson.goalReps, reps) * 5
    : 100;

  return (
    <View style={styles.root}>
      <LessonHeader top={top} lesson={lesson} phase={phase} prog={prog} reduce={reduce} />

      {phase === 'learn' && (
        <LearnPhase
          top={top}
          demoH={demoH}
          lesson={lesson}
          step={step}
          setStep={setStep}
          onQuickCheck={() => setPhase('lure')}
        />
      )}

      {phase === 'lure' && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: top + 70, bottom: 0, alignItems: 'center' }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal }}>{lesson.steps[1]?.caption || 'Nice and slow'}</Text>
          <LureGame lesson={lesson} reduce={reduce} onDone={() => (lesson.signal ? setPhase('signal') : (setPhase('quiz'), setQ(0), setAnswer(null)))} />
        </View>
      )}

      {phase === 'signal' && lesson.signal && (
        <View style={{ position: 'absolute', left: 16, right: 16, top: top + 90 }}>
          <SignalGame q={lesson.signal} reduce={reduce} onDone={() => { setPhase('quiz'); setQ(0); setAnswer(null); }} />
        </View>
      )}

      {phase === 'quiz' && (
        <LessonQuiz
          key={q}
          top={top}
          lesson={lesson}
          q={q}
          answer={answer}
          correct={correct}
          burst={quizBurst}
          reduce={reduce}
          onAnswer={(i) => {
            if (answered) return;
            setAnswer(i);
            const right = i === quiz.right;
            Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
            if (right) {
              setQuizBurst(true);
              setTimeout(() => setQuizBurst(false), 1100);
            }
          }}
          onNext={() => {
            if (q === lesson.quiz.length - 1) setPhase('practice');
            else {
              setQ(q + 1);
              setAnswer(null);
            }
          }}
        />
      )}

      {phase === 'practice' && (
        <LessonPractice top={top} lesson={lesson} reps={reps} setReps={setReps} reduce={reduce} onHelp={() => setHelp(true)} onFinish={() => setPhase('done')} />
      )}

      {phase === 'done' && <LessonDone top={top} lesson={lesson} reps={reps} />}

      <HelpSheet lesson={lesson} visible={help} onClose={() => setHelp(false)} />
    </View>
  );
}
