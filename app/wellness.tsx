import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Image } from 'expo-image';
import { BackButton } from '../src/components/BackButton';
import { Button } from '../src/components/Button';
import { Text } from '../src/components/ScaledText';
import { HOUSEHOLD_PETS } from '../src/data/accounts';
import { directoryFor } from '../src/data/households';
import { petImages } from '../src/data/images';
import { useHouseholdId, useCan } from '../src/data/session';
import { QId, QUESTIONS, WORRY_NOTE, submitCheckin } from '../src/data/wellness';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../src/theme';

/**
 * Weekly wellness check-in. Simple choices, no scores and no medical advice. The answers go on the pet's
 * timeline and the Care Coordinator can see them.
 */
export default function Wellness() {
  const top = useTopPad();
  const hh = useHouseholdId();
  const can = useCan('wellness.checkin');
  const pet = directoryFor(hh)?.pets.find((p) => p.id === HOUSEHOLD_PETS[hh][0])!;
  const [answers, setAnswers] = useState<Partial<Record<QId, number>>>({});
  const [done, setDone] = useState(false);
  const complete = QUESTIONS.every((q) => answers[q.id] !== undefined);
  const senior = pet.stage === 'senior';

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" />
          <Text accessibilityRole="header" style={type.h1}>Weekly check-in</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {pet.image ? <Image source={petImages[pet.image]} style={{ width: 56, height: 56, borderRadius: 18 }} accessibilityLabel="" /> : null}
          <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: colors.text2 }}>How is {pet.name} this week? Pick whatever fits best. There are no wrong answers.</Text>
        </View>

        {done ? (
          <View style={[s.card, { backgroundColor: colors.sageLight }]} accessibilityLiveRegion="polite">
            <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.sageDark }}>Thank you</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.sageDark }}>Your answers are on {pet.name}’s timeline, and your Care Coordinator can see them.</Text>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: colors.sageDark }}>{WORRY_NOTE}</Text>
            <Button label="Message the care team" variant="dark" height={48} fontSize={15} onPress={() => go('/chat')} />
            {senior ? (
              <Pressable accessibilityRole="link" accessibilityLabel="When you’re ready, we’re here. Learn about farewell care." onPress={() => go('/pets/pepper/farewell')} style={s.quiet}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark }}>When you’re ready, we’re here.</Text>
              </Pressable>
            ) : null}
            <Button label="Back to Home" variant="ghost" height={44} fontSize={15} onPress={() => go('/')} />
          </View>
        ) : (
          <>
            {QUESTIONS.map((q) => (
              <View key={q.id} style={s.card}>
                <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{q.title}</Text>
                <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
                  {q.options.map((o, i) => {
                    const on = answers[q.id] === i;
                    return (
                      <Pressable key={o} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${q.title}: ${o}`} onPress={() => setAnswers({ ...answers, [q.id]: i })} style={[s.opt, on ? { backgroundColor: colors.inverse, borderColor: colors.charcoal } : null]}>
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: on ? colors.onFill : colors.charcoal }}>{o}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>{WORRY_NOTE}</Text>
            <Button label="Share with the care team" height={54} disabled={!complete || !can} onPress={() => { submitCheckin(hh, pet.id, pet.name, answers as Record<QId, number>); setDone(true); }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 10, ...cardEdge },
  opt: { minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 14, justifyContent: 'center' },
  quiet: { minHeight: 44, justifyContent: 'center' },
});
