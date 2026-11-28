import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeInLeft } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import { BackButton } from '../../src/components/BackButton';
import { BottomSheet } from '../../src/components/BottomSheet';
import { BreakdownBar, Segment } from '../../src/components/BreakdownBar';
import { Button } from '../../src/components/Button';
import { DayMark, MonthDots } from '../../src/components/MonthDots';
import { PetAssign } from '../../src/components/PetAssign';
import { api } from '../../src/data/api';
import { assignStore, planStore, usePlan } from '../../src/data/planStore';
import { SERVICE_COLOR } from '../../src/data/servicesContent';
import { Household, Pet } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { DEMO_PRICING_NOTE, GROOM_LABELS, LITTER_LABELS, MAX_PETS_PER_SPECIES, YARD_LABELS, quotePlan } from '../../src/pricing';
import { BookableServiceId, applyService, isEligible, optionOf, serviceAmount, visitDays } from '../../src/pricing/services';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

type Def = {
  key: BookableServiceId;
  name: string;
  short: string;
  desc: string;
  species: string;
  ok: boolean;
  need: string;
  labels: string[];
  icon: string;
  tint: string;
  ink: string;
  perPet: boolean;
};

export default function YourPlan() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const [plan, setPlan] = usePlan();
  const { excluded } = assignStore.use();
  const [sheet, setSheet] = useState(false);
  const quote = quotePlan(plan);
  const shown = useCountUp(quote.total);
  const pets = plan.dogs + plan.cats;

  const defs: Def[] = [
    { key: 'yard', name: 'Yard waste removal', short: 'Yard', desc: 'gate photo every visit', species: 'Dogs only', ok: plan.dogs > 0, need: 'Add a dog to choose yard care.', labels: YARD_LABELS, icon: 'M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7-7', tint: colors.sageLight, ink: colors.sageDark, perPet: true },
    { key: 'litter', name: 'Litter box care', short: 'Litter', desc: 'scoop, refill, box wash', species: 'Cats only', ok: plan.cats > 0, need: 'Add a cat to choose litter care.', labels: LITTER_LABELS, icon: 'M4 10h16l-2 9H6zM8 10V6h8v4', tint: colors.goldTint, ink: colors.goldDark, perPet: true },
    { key: 'groom', name: 'Grooming at home', short: 'Grooming', desc: '$69 per pet per session', species: 'Dogs & cats', ok: pets > 0, need: 'Add a pet first.', labels: GROOM_LABELS, icon: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2z', tint: colors.pinkTint, ink: colors.coralPressed, perPet: true },
    { key: 'vet', name: 'Home vet care', short: 'Vet', desc: 'quarterly exam + vet chat, by independent licensed veterinarians', species: 'Dogs & cats', ok: pets > 0, need: 'Add a pet first.', labels: ['Off', 'On'], icon: 'M12 5v14M5 12h14', tint: colors.sageLight, ink: colors.sageDark, perPet: false },
    { key: 'train', name: 'Training', short: 'Training', desc: 'two 60-min sessions a month', species: 'Dogs only', ok: plan.dogs > 0, need: 'Add a dog to choose training.', labels: ['Off', 'On'], icon: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', tint: colors.pinkTint, ink: colors.coralPressed, perPet: false },
  ];

  const sel = (d: Def) => (d.ok ? optionOf(plan, d.key) : 0);
  const eligiblePets = (d: Def): Pet[] => (household?.pets ?? []).filter((p) => isEligible(d.key, p.species));
  const counts = (d: Def, ex: string[]) => {
    const on = eligiblePets(d).filter((p) => !ex.includes(p.id));
    return { dogs: on.filter((p) => p.species === 'dog').length, cats: on.filter((p) => p.species === 'cat').length };
  };

  const setOption = (d: Def, option: number) => {
    Haptics.selectionAsync().catch(() => {});
    const ex = excluded[d.key] ?? [];
    // With no household data yet, fall back to "all pets".
    const c = household ? counts(d, ex) : { dogs: plan.dogs, cats: plan.cats };
    planStore.set(applyService(plan, d.key, option, c));
  };

  const togglePet = (d: Def, pet: Pet) => {
    const ex = excluded[d.key] ?? [];
    const next = ex.includes(pet.id) ? ex.filter((x) => x !== pet.id) : eligiblePets(d).length - ex.length <= 1 ? ex : [...ex, pet.id];
    if (next === ex) return;
    assignStore.set((s) => ({ excluded: { ...s.excluded, [d.key]: next } }));
    if (sel(d) > 0) planStore.set(applyService(plan, d.key, sel(d), counts(d, next)));
  };

  const counter = (key: 'dogs' | 'cats', delta: number) => {
    Haptics.selectionAsync().catch(() => {});
    setPlan({ [key]: Math.max(0, Math.min(MAX_PETS_PER_SPECIES, plan[key] + delta)) });
  };

  const segments: Segment[] = defs
    .map((d) => ({ id: d.key, label: d.short, amount: sel(d) > 0 ? serviceAmount(plan, d.key) : 0, color: SERVICE_COLOR[d.key] }))
    .filter((s) => s.amount > 0);

  const marks = useMemo(() => {
    const out: Record<number, DayMark[]> = {};
    for (const d of defs) {
      const o = d.ok ? optionOf(plan, d.key) : 0;
      if (o <= 0 || serviceAmount(plan, d.key) === 0) continue;
      for (const day of visitDays(d.key, o)) (out[day] ||= []).push({ color: SERVICE_COLOR[d.key], label: d.short });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan]);
  const markKey = Object.keys(marks).length + ':' + quote.total;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 130, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Services" fallback="/services" />
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={type.h1}>Your plan</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>The price updates as you choose</Text>
          </View>
        </View>

        <Animated.View entering={reduce ? undefined : FadeInDown.duration(500)} style={{ flexDirection: 'row', gap: 10 }}>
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

        {/* breakdown */}
        <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(80)} style={[styles.breakdown, shadows.chip]}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Where your month goes</Text>
            <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal }}>${shown}</Text>
          </View>
          <BreakdownBar segments={segments} />
          <View>
            {quote.lines.map((l) => (
              <View key={l.key} style={styles.itemRow}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{l.name}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{l.detail}</Text>
                </View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>${l.amount}</Text>
              </View>
            ))}
            {quote.lines.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, paddingVertical: 8 }}>No services selected yet.</Text> : null}
          </View>
          <Text style={styles.caption}>Demonstration pricing</Text>
        </Animated.View>

        {/* services */}
        {defs.map((d) => {
          const s = sel(d);
          const active = s > 0;
          const el = eligiblePets(d);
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
                    <Pressable accessibilityRole="link" accessibilityLabel={`${d.name}, learn more`} onPress={() => go(`/services/${d.key}`)} style={{ flex: 1, minHeight: 24 }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{d.name}</Text>
                    </Pressable>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: active ? colors.charcoal : colors.text3 }}>
                      {active ? `$${serviceAmount(plan, d.key)}` : d.ok ? 'Off' : '—'}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>{d.species} · {d.desc}</Text>
                </View>
              </View>
              {d.ok ? (
                <>
                  <View style={styles.seg}>
                    {d.labels.map((lab, i) => {
                      const on = i === s;
                      return (
                        <Pressable
                          key={lab}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={`${d.name}: ${lab}`}
                          onPress={() => setOption(d, i)}
                          style={[styles.segBtn, on ? { backgroundColor: i === 0 ? '#fff' : colors.charcoal } : null]}
                        >
                          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? (i === 0 ? colors.charcoal : '#fff') : colors.text2 }}>{lab}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  {d.perPet && active && el.length > 0 ? (
                    <View style={{ gap: 8 }}>
                      <Text style={styles.label}>Which pets?</Text>
                      <PetAssign pets={el} excluded={excluded[d.key] ?? []} onToggle={(p) => togglePet(d, p)} serviceName={d.name} />
                    </View>
                  ) : null}
                </>
              ) : (
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{d.need}</Text>
              )}
            </View>
          );
        })}

        {/* your month */}
        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>Your month with PawKeep</Text>
          <MonthDots marks={marks} animateKey={markKey} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {defs.filter((d) => segments.some((sg) => sg.id === d.key)).map((d) => (
              <View key={d.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SERVICE_COLOR[d.key] }} />
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text2 }}>{d.short}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.caption}>An example month. You choose your first visit day and arrival window at checkout.</Text>
        </View>

        <Text style={styles.caption}>{DEMO_PRICING_NOTE} Clinical vet care is provided by independent licensed veterinarians.</Text>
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
              <Animated.View key={l.key} entering={reduce ? undefined : FadeInLeft.duration(400).delay(150 + i * 70)} style={styles.line}>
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
        <Button label="Back to Services" variant="ghost" height={44} fontSize={14} onPress={() => { setSheet(false); go('/services'); }} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  counter: { flex: 1, backgroundColor: '#fff', borderRadius: radius.lg, padding: 12, gap: 8 },
  stepBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.charcoal },
  breakdown: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 16, gap: 14 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 16, gap: 14, borderWidth: 1.5 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 6, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  segBtn: { flex: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 12, right: 12, bottom: 20, backgroundColor: colors.charcoal, borderRadius: 26, paddingVertical: 14, paddingLeft: 20, paddingRight: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { backgroundColor: '#fff', borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 6 },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});
