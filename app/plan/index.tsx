import { TODAY_MONTH, TODAY_YEAR } from '../../src/data/today';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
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
import { PlanDef, planDefs } from '../../src/data/planDefs';
import { SERVICE_COLOR } from '../../src/data/servicesContent';
import { Household, Pet } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { MAX_PETS_PER_SPECIES, quotePlan } from '../../src/pricing';
import { BookableServiceId, applyService, isEligible, optionOf, serviceAmount, visitDays } from '../../src/pricing/services';
import { askOwner } from '../../src/data/accounts';
import { openAskOwner } from '../../src/data/ui';
import { useCan, useHouseholdId } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, shadows, type, cardEdge } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { useTourTarget } from '../../src/components/demo/useTourTarget';
import { pushToast } from '../../src/data/ui';

export default function YourPlan() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const [plan, setPlan] = usePlan();
  const { excluded } = assignStore.use();
  const [sheet, setSheet] = useState(false);
  const canEdit = useCan('plan.edit');
  const hhId = useHouseholdId();
  const tourTotal = useTourTarget('plan-total');
  const quote = quotePlan(plan);
  const shown = useCountUp(quote.total);

  const defs = planDefs(plan);

  const sel = (d: PlanDef) => (d.ok ? optionOf(plan, d.key) : 0);
  const eligiblePets = (d: PlanDef): Pet[] => (household?.pets ?? []).filter((p) => isEligible(d.key, p.species));
  const counts = (d: PlanDef, ex: string[]) => {
    const on = eligiblePets(d).filter((p) => !ex.includes(p.id));
    return { dogs: on.filter((p) => p.species === 'dog').length, cats: on.filter((p) => p.species === 'cat').length };
  };

  const setOption = (d: PlanDef, option: number) => {
    if (!canEdit) return openAskOwner('change the plan');
    Haptics.selectionAsync().catch(() => {});
    const ex = excluded[d.key] ?? [];
    // With no household data yet, fall back to "all pets".
    const c = household ? counts(d, ex) : { dogs: plan.dogs, cats: plan.cats };
    planStore.set(applyService(plan, d.key, option, c));
  };

  const togglePet = (d: PlanDef, pet: Pet) => {
    if (!canEdit) return openAskOwner('change the plan');
    const ex = excluded[d.key] ?? [];
    const next = ex.includes(pet.id) ? ex.filter((x) => x !== pet.id) : eligiblePets(d).length - ex.length <= 1 ? ex : [...ex, pet.id];
    if (next === ex) { pushToast('At least one pet needs this service'); return; }
    assignStore.set((s) => ({ excluded: { ...s.excluded, [d.key]: next } }));
    if (sel(d) > 0) planStore.set(applyService(plan, d.key, sel(d), counts(d, next)));
  };

  const counter = (key: 'dogs' | 'cats', delta: number) => {
    if (!canEdit) return openAskOwner('change the plan');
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
      const pref = d.key === 'yard' || d.key === 'litter' ? plan.preferredDays?.[d.key] : undefined;
      for (const day of visitDays(d.key, o, TODAY_YEAR, TODAY_MONTH, pref)) (out[day] ||= []).push({ color: SERVICE_COLOR[d.key], label: d.short });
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
          </View>
        </View>

        {!canEdit ? (
          <View style={styles.viewOnly} accessibilityRole="text">
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark }}>View only · {askOwner(hhId)}.</Text>
          </View>
        ) : null}

        <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)} style={{ flexDirection: 'row', gap: 10 }}>
          {(['dogs', 'cats'] as const).map((k) => (
            <View key={k} style={styles.counter}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{k === 'dogs' ? 'Dogs' : 'Cats'}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Pressable accessibilityRole="button" accessibilityLabel={k === 'dogs' ? 'Remove a dog' : 'Remove a cat'} onPress={() => counter(k, -1)} style={[styles.stepBtn, !canEdit ? { opacity: 0.45 } : null]}>
                  <Text style={styles.stepTxt}>−</Text>
                </Pressable>
                <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 20, color: colors.charcoal }}>{plan[k]}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={k === 'dogs' ? 'Add a dog' : 'Add a cat'} onPress={() => counter(k, 1)} style={[styles.stepBtn, !canEdit ? { opacity: 0.45 } : null]}>
                  <Text style={styles.stepTxt}>+</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </Animated.View>

        {/* breakdown */}
        <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170).delay(80)} style={[styles.breakdown, chunky]}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Where your month goes</Text>
            <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal }}>${shown}</Text>
          </View>
          <BreakdownBar segments={segments} />
          <View>
            {quote.lines.map((l) => (
              <View key={l.key} style={styles.itemRow}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SERVICE_COLOR[l.key as keyof typeof SERVICE_COLOR] ?? colors.sage }} />
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{l.name}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{l.detail}</Text>
                </View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>${l.amount}</Text>
              </View>
            ))}
            {quote.lines.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3, paddingVertical: 8 }}>No services selected yet.</Text> : null}
          </View>
          <Text style={styles.caption}>Demonstration pricing</Text>
        </Animated.View>

        {/* services */}
        {defs.map((d) => {
          const s = sel(d);
          const active = s > 0;
          const el = eligiblePets(d);
          return (
            <View key={d.key} style={[styles.card, { borderColor: active ? colors.charcoal : colors.border, opacity: d.ok ? 1 : 0.55 }, active ? chunky : null, active ? { borderLeftWidth: 6, borderLeftColor: SERVICE_COLOR[d.key] } : null]}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
                <View style={[styles.iconBox, { backgroundColor: d.tint }]}>
                  <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke={d.ink} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                    <Path d={d.icon} />
                  </Svg>
                </View>
                <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <Pressable accessibilityRole="link" accessibilityLabel={`${d.name}, learn more`} onPress={() => go(`/services/${d.key}`)} style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{d.name}</Text>
                    </Pressable>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: active ? d.ink : colors.text3 }}>
                      {active ? `$${serviceAmount(plan, d.key)}` : d.ok ? 'Off' : '—'}
                    </Text>
                  </View>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{d.species}</Text>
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
                          style={[styles.segBtn, !canEdit ? { opacity: 0.6 } : null, on ? { backgroundColor: i === 0 ? colors.card : colors.inverse } : null]}
                        >
                          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: on ? (i === 0 ? colors.charcoal : colors.onFill) : colors.text2 }}>{lab}</Text>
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
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{d.need}</Text>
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
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{d.short}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.caption}>Example month. Pick your first visit at checkout.</Text>
        </View>

        <Text style={styles.caption}>Vet care is provided by independent licensed vets.</Text>
      </ScrollView>

      <View {...tourTotal} style={[styles.bar, shadows.bar]}>
        <View style={{ gap: 1, flex: 1, minWidth: 0, paddingRight: 8 }}>
          <Text numberOfLines={1} style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.textOnDark2 }}>
            {quote.serviceCount} {quote.serviceCount === 1 ? 'service' : 'services'} · per month
          </Text>
          <Text accessibilityLabel={`${quote.total} dollars per month`} style={{ fontFamily: fonts.heading, fontSize: 26, color: colors.onFill }}>${shown}</Text>
        </View>
        <Button label="Review plan" height={52} fontSize={16} onPress={() => setSheet(true)} />
      </View>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Your monthly plan">
        <View style={styles.summary}>
          {quote.lines.length === 0 ? (
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3, paddingVertical: 14 }}>No services selected yet.</Text>
          ) : (
            quote.lines.map((l, i) => (
              <Animated.View key={l.key} entering={reduce ? undefined : FadeInLeft.springify().damping(10).stiffness(170).delay(150 + i * 35)} style={styles.line}>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{l.name}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{l.detail}</Text>
                </View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>${l.amount}</Text>
              </Animated.View>
            ))
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 14, paddingBottom: 10 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Total per month</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>${quote.total}</Text>
          </View>
        </View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 }}>
          Demonstration pricing. Confirmed only after payment is approved.
        </Text>
        <Button label="Continue to checkout" height={54} disabled={quote.total === 0 || !canEdit} onPress={() => { setSheet(false); go('/checkout'); }} />
        <Button label="Back to Services" variant="ghost" height={44} fontSize={15} onPress={() => { setSheet(false); go('/services'); }} />
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  viewOnly: { backgroundColor: colors.goldTint, borderRadius: radius.lg, padding: 12 },
  counter: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 12, gap: 8, ...cardEdge },
  stepBtn: { width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  stepTxt: { fontFamily: fonts.bodyBold, fontSize: 20, color: colors.charcoal },
  breakdown: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 14, ...cardEdge },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: colors.border },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 14, borderWidth: 1.5 },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  seg: { flexDirection: 'row', gap: 6, backgroundColor: colors.surface, borderRadius: 14, padding: 4 },
  segBtn: { flex: 1, height: 44, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  bar: { position: 'absolute', left: 12, right: 12, bottom: 20, backgroundColor: colors.inverse, borderRadius: 26, paddingVertical: 14, paddingLeft: 20, paddingRight: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  summary: { backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 6, ...cardEdge },
  line: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
});
