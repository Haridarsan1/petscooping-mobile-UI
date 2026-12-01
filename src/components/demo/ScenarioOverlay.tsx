import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Text } from '../ScaledText';
import { exitScenario, nextScenarioStep, prevScenarioStep } from '../../data/scenarioActions';
import { scenarioById, useScenario } from '../../data/scenarios';
import { colors, fonts, radius, shadows } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

/** The step card for a guided scenario. It sits above the screen without dimming it, so the effect stays visible. */
export function ScenarioOverlay() {
  const { active, step } = useScenario();
  const reduce = useReduceMotion();
  const sc = scenarioById(active ?? '');
  if (!sc) return null;
  const cur = sc.steps[step];
  const last = step === sc.steps.length - 1;
  const Wrap = reduce ? View : Animated.View;
  return (
    <View pointerEvents="box-none" style={s.root}>
      <Wrap {...(reduce ? {} : { entering: FadeInUp.springify().damping(10).stiffness(170) })} key={step} style={[s.card, shadows.bar]} accessibilityLiveRegion="polite">
        <Text style={s.count}>{sc.name} · step {step + 1} of {sc.steps.length}</Text>
        <Text accessibilityRole="header" style={s.title}>{cur.title}</Text>
        <Text style={s.body}>{cur.body}</Text>
        <View style={s.row}>
          <Pressable accessibilityRole="button" accessibilityLabel="Exit scenario" onPress={exitScenario} style={[s.btn, { paddingHorizontal: 8 }]}><Text style={[s.txt, { color: colors.text2 }]}>Exit</Text></Pressable>
          <View style={{ flex: 1 }} />
          {step > 0 ? <Pressable accessibilityRole="button" accessibilityLabel="Previous step" onPress={prevScenarioStep} style={[s.btn, s.outline]}><Text style={[s.txt, { color: colors.charcoal }]}>Back</Text></Pressable> : null}
          <Pressable accessibilityRole="button" accessibilityLabel={last ? 'Finish scenario' : 'Next step'} onPress={nextScenarioStep} style={[s.btn, { backgroundColor: colors.coralFill }]}><Text style={[s.txt, { color: '#fff' }]}>{last ? 'Finish' : 'Next'}</Text></Pressable>
        </View>
      </Wrap>
    </View>
  );
}

const s = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 950, justifyContent: 'flex-end' },
  card: { marginHorizontal: 10, marginBottom: 12, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 4, borderWidth: 1.5, borderColor: colors.charcoal },
  count: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.coral },
  title: { fontFamily: fonts.heading, fontSize: 16, lineHeight: 20, color: colors.charcoal },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 18, color: colors.text2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  btn: { minHeight: 44, minWidth: 44, paddingHorizontal: 16, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  outline: { borderWidth: 1.5, borderColor: colors.borderStrong },
  txt: { fontFamily: fonts.bodyXBold, fontSize: 15 },
});
