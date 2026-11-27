import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { usePlan } from '../../src/data/planStore';
import { DEMO_PRICING_NOTE, GROOM_LABELS, LITTER_LABELS, MAX_PETS_PER_SPECIES, PlanInput, YARD_LABELS, quotePlan } from '../../src/pricing';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';

type ServiceKey = 'yard' | 'litter' | 'groom' | 'vet' | 'train';
type Def = {
  key: ServiceKey;
  name: string;
  desc: string;
  species: string;
  ok: boolean;
  need: string;
  labels: string[];
  icon: string;
  tint: string;
  ink: string;
};

export default function PlanBuilder() {
  const top = useTopPad();
  const [plan, setPlan] = usePlan();
  const [sheet, setSheet] = useState(false);
  const quote = quotePlan(plan);
  const shown = useCountUp(quote.total);
  const pets = plan.dogs + plan.cats;

  const defs: Def[] = [
    { key: 'yard', name: 'Yard waste removal', desc: 'gate photo every visit', species: 'Dogs only', ok: plan.dogs > 0, need: 'Add a dog to choose yard care.', labels: YARD_LABELS, icon: 'M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7', tint: colors.sageLight, ink: colors.sageDark },
    { key: 'litter', name: 'Litter box care', desc: 'scoop, refill, box wash', species: 'Cats only', ok: plan.cats > 0, need: 'Add a cat to choose litter care.', labels: LITTER_LABELS, icon: 'M4 10h16l-2 9H6zM8 10V6h8v4', tint: colors.goldTint, ink: colors.goldDark },
    { key: 'groom', name: 'Grooming at home', desc: '$69 per pet per session', species: 'Dogs & cats', ok: pets > 0, need: 'Add a pet first.', labels: GROOM_LABELS, icon: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', tint: colors.pinkTint, ink: colors.coralPressed },
    { key: 'vet', name: 'Home vet care', desc: 'quarterly exam + vet chat, by independent licensed veterinarians', species: 'Dogs & cats', ok: pets > 0, need: 'Add a pet first.', labels: ['Off', 'On'], icon: 'M12 5v14M5 12h14', tint: colors.sageLight, ink: colors.sageDark },
    { key: 'train', name: 'Training', desc: 'two 60-min sessions a month', species: 'Dogs only', ok: plan.dogs > 0, need: 'Add a dog to choose training.', labels: ['Off', 'On'], icon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', tint: colors.pinkTint, ink: colors.coralPressed },
  ];

  const sel = (d: Def): number => {
    if (!d.ok) return 0;
    const v = plan[d.key];
    return typeof v === 'boolean' ? (v ? 1 : 0) : v;
  };
  const amountFor = (d: Def): number => {
    const s = sel(d);
    if (s === 0) return 0;
    const only = quotePlan({ dogs: plan.dogs, cats: plan.cats, yard: 0, litter: 0, groom: 0, vet: false, train: false, [d.key]: d.labels.length === 2 ? true : s } as PlanInput);
    // include the per-extra-pet line that belongs to the service
    return only.total;
  };
  const pick = (d: Def, i: number) => {
    Haptics.selectionAsync().catch(() => {});
    setPlan({ [d.key]: d.labels.length === 2 ? i === 1 : i } as Partial<PlanInput>);
  };
  const counter = (key: 'dogs' | 'cats', delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setPlan({ [key]: Math.max(0, Math.min(MAX_PETS_PER_SPECIES, plan[key] + delta)) });
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 130, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" onPress={() => go('/')} />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={type.h1}>Build your plan</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>The price updates as you choose</Text>
          </View>
        </View>

        <Animated.View entering={FadeInDown.duration(500)} style={{ flexDirection: 'row', gap: 10 }}>
          {(['dogs', 'cats'] as const).map((k) => (
            <View key={k} style={styles.counter}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{k === 'dogs' ? 'Dogs' : 'Cats'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Pressable accessibilityRole="button" accessibilityLabel={k === 'dogs' ? 'Remove a dog' : 'Remove a cat'} onPress={() => counter(k, -1)} style={styles.stepBtn}>
                  <Text style={styles.stepTxt}>−</Text>
                </Pressable>
                <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 20, color: colors.charcoal }}>{plan[k]}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={k === 'dogs' ? 'Add a dog' : 'Add a cat'} onPress={() => counter(k, 1)} style={styles.stepBtn}>
                  <Text style={styles.stepTxt}>+</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </Animated.View>

        {defs.map((d) => {
          const s = sel(d);
          const active = s > 0;
          return (
            <View key={d.key} style={[styles.card, { borderColor: active ? colors.charcoal : colors.border, opacity: d.ok ? 1 : 0.55 }, active ? shadows.card : null]}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <View style={[styles.iconBox, { backgroundColor: d.tint }]}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={d.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d={d.icon} />
                  </Svg>
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{d.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: active ? colors.charcoal : colors.text3 }}>
                      {active ? `$${amountFor(d)}` : d.ok ? 'Off' : '—'}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>{d.species} · {d.desc}</Text>
                </View>
              </View>
              {d.ok ? (
                <View style={styles.seg}>
                  {d.labels.map((lab, i) => {
                    const on = i === s;
                    return (
                      <Pressable
                        key={lab}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        accessibilityLabel={`${d.name}: ${lab}`}
                        onPress={() => pick(d, i)}
                        style={[styles.segBtn, on ? { backgroundColor: i === 0 ? '#fff' : colors.charcoal } : null]}
                      >
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? (i === 0 ? colors.charcoal : '#fff') : colors.text2 }}>{lab}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{d.need}</Text>
              )}
            </View>
          );
        })}

        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>
          {DEMO_PRICING_NOTE} Clinical vet care is provided by independent licensed veterinarians.
        </Text>
      </ScrollView>

      <View style={[styles.bar, shadows.bar]}>
        <View style={{ gap: 1 }}>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.textOnDark2 }}>
            {quote.serviceCount} {quote.serviceCount === 1 ? 'service' : 'services'} · per month
          </Text>
          <Text accessibilityLabel={`${quote.total} dollars per month`} style={{ fontFamily: fonts.heading, fontSize: 26, color: '#fff' }}>${shown}</Text>
        </View>
        <Button label="Review plan" height={52} fontSize={15} onPress={() => setSheet(true)} />
      </View>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Your monthly plan">
        <View style={styles.summary}>
          {quote.lines.length === 0 ? (
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, paddingVertical: 14 }}>No services selected yet.</Text>
          ) : (
            quote.lines.map((l, i) => (
              <Animated.View key={l.key} entering={FadeInLeft.duration(400).delay(150 + i * 70)} style={styles.line}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{l.name}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{l.detail}</Text>
                </View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>${l.amount}</Text>
              </Animated.View>
            ))
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 10 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Total per month</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>${quote.total}</Text>
          </View>
        </View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>
          Demonstration pricing. In the live app, your plan is confirmed only after payment is approved and your first visit is scheduled.
        </Text>
        <Button label="Continue to checkout" height={54} disabled={quote.total === 0} onPress={() => { setSheet(false); go('/checkout'); }} />
        <Button label="Back to Home" variant="ghost" height={44} fontSize={14} onPress={() => { setSheet(false); go('/'); }} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  counter: { flex: 1, backgroundColor: '#fff', borderRadius: radius.lg, padding: 12, gap: 8 },
  stepBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.charcoal },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 16, gap: 14, borderWidth: 1.5 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 6, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  segBtn: { flex: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 12, right: 12, bottom: 20, backgroundColor: colors.charcoal, borderRadius: 26, paddingVertical: 14, paddingLeft: 20, paddingRight: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 6 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});
