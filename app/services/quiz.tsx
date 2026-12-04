import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeIn, FadeInDown, SlideInLeft, SlideInRight, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { CheckIcon } from '../../src/components/Icons';
import { PressScale } from '../../src/components/PressScale';
import { assignStore, planStore } from '../../src/data/planStore';
import { QUIZ, QuizQuestion } from '../../src/data/quizContent';
import { SERVICE_COLOR } from '../../src/data/servicesContent';
import { DEMO_PRICING_NOTE, quotePlan } from '../../src/pricing';
import { PET_COUNTS, QuizAnswers, buildPlanFromAnswers } from '../../src/pricing/quiz';
import { go, back, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, pressEdge, radius, type, cardEdge } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

const DEFAULTS: QuizAnswers = { pets: 'both', frequency: 'weekly', grooming: 1, extras: 'both' };

export default function FindMyPlan() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [answers, setAnswers] = useState<Partial<QuizAnswers>>({});
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const advance = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (advance.current) clearTimeout(advance.current); }, []);

  const total = QUIZ.length;
  const done = step >= total;
  const q = QUIZ[Math.min(step, total - 1)];
  const dogs = answers.pets ? PET_COUNTS[answers.pets].dogs > 0 : true;
  const options = q.options.filter((o) => !o.dogsOnly || dogs);

  const progress = useSharedValue(0);
  useEffect(() => {
    const t = Math.min(step, total) / total;
    progress.value = reduce ? t : withTiming(t, { duration: 400 });
  }, [step, total, reduce, progress]);
  const barStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  const choose = (value: string | number) => {
    Haptics.selectionAsync().catch(() => {});
    const next = { ...answers, [q.key]: value } as Partial<QuizAnswers>;
    setAnswers(next);
    if (advance.current) clearTimeout(advance.current);
    advance.current = setTimeout(() => {
      setDir(1);
      setStep((s) => s + 1);
    }, reduce ? 0 : 260);
  };
  const prev = () => {
    setDir(-1);
    if (step === 0) back('/services');
    else setStep(step - 1);
  };

  const enter = reduce ? undefined : dir === 1 ? SlideInRight.duration(380) : SlideInLeft.duration(380);

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: top }]}>
        <BackButton label={step === 0 ? 'Back to Services' : 'Previous question'} onPress={prev} fallback="/services" />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>
            {done ? 'Your suggested plan' : `Question ${step + 1} of ${total}`}
          </Text>
          <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: Math.min(step, total) }}>
            <Animated.View style={[styles.fill, barStyle]} />
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {!done ? (
          <Animated.View key={step} entering={enter} style={{ gap: 14 }}>
            <Text accessibilityRole="header" style={[type.h1, { lineHeight: 28 }]}>{q.title}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text3 }}>{q.sub}</Text>
            <View style={{ gap: 12, marginTop: 6 }}>
              {options.map((o, i) => (
                <OptionCard key={String(o.value)} q={q} option={o} selected={answers[q.key] === o.value} index={i} reduce={reduce} onPress={() => choose(o.value)} />
              ))}
            </View>
          </Animated.View>
        ) : (
          <Result answers={{ ...DEFAULTS, ...answers }} onAdjust={() => { setDir(-1); setStep(total - 1); }} reduce={reduce} />
        )}
      </ScrollView>
    </View>
  );
}

function OptionCard({ q, option, selected, index, reduce, onPress }: { q: QuizQuestion; option: QuizQuestion['options'][number]; selected: boolean; index: number; reduce: boolean; onPress: () => void }) {
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(80 + index * 35)}>
      <PressScale
        accessibilityRole="radio"
        accessibilityState={{ selected }}
        accessibilityLabel={`${option.label}. ${option.hint}`}
        onPress={onPress}
        style={[styles.option, pressEdge, { borderColor: selected ? colors.charcoal : 'transparent' }]}
      >
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>{option.label}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text3 }}>{option.hint}</Text>
        </View>
        <View style={[styles.radio, { backgroundColor: selected ? colors.inverse : colors.surface }]}>
          {selected ? <CheckIcon size={14} color={colors.onFill} strokeWidth={3.2} /> : null}
        </View>
      </PressScale>
    </Animated.View>
  );
}

function Result({ answers, onAdjust, reduce }: { answers: QuizAnswers; onAdjust: () => void; reduce: boolean }) {
  const plan = buildPlanFromAnswers(answers);
  const quote = quotePlan(plan);
  const shown = useCountUp(0 + quote.total);
  const use = () => {
    planStore.set(plan);
    assignStore.set({ excluded: {} });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    go('/plan');
  };
  const colorFor = (key: string) =>
    key === 'extraDogs' ? SERVICE_COLOR.yard : key === 'extraCats' ? SERVICE_COLOR.litter : SERVICE_COLOR[key as keyof typeof SERVICE_COLOR] ?? colors.charcoal;

  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(400)} style={{ gap: 16 }}>
      <Text accessibilityRole="header" style={[type.h1, { lineHeight: 28 }]}>Here’s a plan to start from</Text>
      <View style={[styles.result, chunky]}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textOnDark2 }}>
          {quote.serviceCount} {quote.serviceCount === 1 ? 'service' : 'services'} · per month
        </Text>
        <Text accessibilityLabel={`${quote.total} dollars per month, demonstration pricing`} style={{ fontFamily: fonts.heading, fontSize: 38, color: colors.onFill }}>${shown}</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>Demonstration pricing</Text>
      </View>

      <View style={styles.lines}>
        {quote.lines.map((l, i) => (
          <Animated.View key={l.key} entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(120 + i * 35)} style={styles.line}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: colorFor(l.key) }} />
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{l.name}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{l.detail}</Text>
            </View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>${l.amount}</Text>
          </Animated.View>
        ))}
        {quote.lines.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3, paddingVertical: 12 }}>No services match those answers yet.</Text> : null}
      </View>

      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>
        {DEMO_PRICING_NOTE} Clinical vet care is provided by independent licensed veterinarians.
      </Text>
      <Button label="Use this plan" height={54} disabled={quote.total === 0} onPress={use} />
      <Button label="Adjust my answers" variant="outline" height={52} fontSize={16} onPress={onAdjust} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, paddingBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  track: { height: 8, borderRadius: 8, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 8, backgroundColor: colors.coralFill },
  option: { minHeight: 76, backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 2, paddingVertical: 14, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
  radio: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  result: { backgroundColor: colors.inverse, borderRadius: radius.sheet, padding: 20, gap: 4 },
  lines: { backgroundColor: colors.card, borderRadius: radius.xl, paddingHorizontal: 16, paddingVertical: 6, ...cardEdge },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});
