import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  ZoomIn,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
  Extrapolation,
} from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Accordion } from '../../src/components/Accordion';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { FlyChip } from '../../src/components/FlyChip';
import { CheckIcon, ChevronRight } from '../../src/components/Icons';
import { MonthDots } from '../../src/components/MonthDots';
import { PawBurst } from '../../src/components/PawBurst';
import { speciesLabel } from '../../src/components/ServiceCard';
import { Toast } from '../../src/components/Toast';
import { api } from '../../src/data/api';
import { eligibility } from '../../src/data/eligibility';
import { petImages, serviceImages } from '../../src/data/images';
import { assignStore, planStore, usePlan } from '../../src/data/planStore';
import { VET_NOTE, serviceById } from '../../src/data/servicesContent';
import { Household, Pet } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { DEMO_PRICING_NOTE, quotePlan } from '../../src/pricing';
import {
  BookableServiceId,
  applyService,
  fromPrice,
  isBookable,
  isInPlan,
  optionLabels,
  optionOf,
  priceFor,
  visitDays,
} from '../../src/pricing/services';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { useScrollReveal } from '../../src/theme/useScrollReveal';

const HERO_H = 300;
const BAR_H = 96;
const DEFAULT_OPTION: Record<BookableServiceId, number> = { yard: 1, litter: 2, groom: 1, vet: 1, train: 1 };
/** services whose price changes with the number of pets (extra dogs, extra cats, per-pet grooming) */
const PER_PET: BookableServiceId[] = ['yard', 'litter', 'groom'];

export default function ServiceDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const svc = serviceById(String(id));
  const household = useApi<Household>(() => api.getHousehold(), []);
  const top = useTopPad();
  if (!svc) {
    return (
      <View style={[styles.root, { paddingTop: top, paddingHorizontal: 20, gap: 12 }]}>
        <BackButton fallback="/services" />
        <Text accessibilityRole="header" style={type.h1}>Service not found</Text>
      </View>
    );
  }
  if (!household) return <View style={styles.root} accessibilityLabel="Loading" />;
  return <Detail key={svc.id} svcId={svc.id} pets={household.pets} top={top} />;
}

function Detail({ svcId, pets, top }: { svcId: string; pets: Pet[]; top: number }) {
  const svc = serviceById(svcId)!;
  const reduce = useReduceMotion();
  const calm = !svc.bookable; // farewell: muted palette, no celebrations
  const bookable = isBookable(svc.id) ? (svc.id as BookableServiceId) : null;
  const barH = bookable ? BAR_H : 150; // farewell stacks two buttons
  const [plan] = usePlan();
  const planQuote = quotePlan(plan);
  const planShown = useCountUp(planQuote.total);

  const [root, setRoot] = useState({ w: 390, h: 844 });
  const onRoot = (e: LayoutChangeEvent) => setRoot({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height });

  // ---- scroll: parallax + reveal
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const heroImg = useAnimatedStyle(() =>
    reduce
      ? {}
      : {
          transform: [
            { translateY: scrollY.value * 0.45 },
            { scale: interpolate(scrollY.value, [-140, 0], [1.3, 1], Extrapolation.CLAMP) },
          ],
        },
  );
  const timelineReveal = useScrollReveal(scrollY, root.h);
  // Backdrop behind the floating back button / plan pill once the hero has scrolled away.
  const headBg = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [HERO_H - 150, HERO_H - 80], [0, 1], Extrapolation.CLAMP) }));

  // ---- eligibility, pets and option
  const elig = eligibility(svc.id, svc.name, pets);
  const store = assignStore.use();
  const [excluded, setExcluded] = useState<string[]>(store.excluded[svc.id] ?? []);
  const selected = elig.eligible.filter((p) => !excluded.includes(p.id));
  const counts = { dogs: selected.filter((p) => p.species === 'dog').length, cats: selected.filter((p) => p.species === 'cat').length };
  const initial = bookable ? optionOf(plan, bookable) || DEFAULT_OPTION[bookable] : 0;
  const [option, setOption] = useState(initial);

  const inPlan = !!bookable && isInPlan(plan, bookable) && elig.isEligibleForAny;
  const price = bookable ? priceFor(bookable, option, counts) : 0;
  const priceShown = useCountUp(price);
  const labels = bookable ? optionLabels(bookable) : [];
  const candidate = bookable ? applyService(plan, bookable, option, counts) : plan;
  const changed = inPlan && bookable ? quotePlan(candidate).total !== planQuote.total || option !== optionOf(plan, bookable) : false;

  // ---- profiles for "Your Care Pro will know"
  const idsKey = selected.map((p) => p.id).join(',');
  const profiles = useApi(() => Promise.all(selected.map((p) => api.getPetProfile(p.id))), [idsKey]);

  // ---- toast / undo / fly
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const hideToast = useCallback(() => setToast(null), []);
  const undoRef = useRef<{ plan: typeof plan; excluded: Record<string, string[]> } | null>(null);
  const [fly, setFly] = useState<{ id: number; label: string } | null>(null);
  const [burst, setBurst] = useState(false);
  const bump = useSharedValue(1);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  const flyDone = useCallback(() => {
    setFly(null);
    setBurst(true);
    if (!reduce) bump.value = withSequence(withTiming(1.12, { duration: 150 }), withTiming(1, { duration: 280 }));
    setTimeout(() => setBurst(false), 1000);
  }, [reduce, bump]);

  const commit = (kind: 'add' | 'update' | 'remove') => {
    if (!bookable) return;
    undoRef.current = { plan: planStore.get(), excluded: assignStore.get().excluded };
    const next = kind === 'remove' ? applyService(plan, bookable, 0, counts) : applyService(plan, bookable, option, counts);
    planStore.set(next);
    assignStore.set((s) => ({ excluded: { ...s.excluded, [svc.id]: kind === 'remove' ? [] : excluded } }));
    Haptics.impactAsync(kind === 'remove' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const total = quotePlan(next).total;
    setToast({ id: Date.now(), message: `${kind === 'remove' ? 'Removed' : kind === 'add' ? 'Added to plan' : 'Plan updated'} · $${total}/mo` });
    if (kind !== 'remove' && !reduce) setFly({ id: Date.now(), label: `+ ${svc.name.split(' ')[0]}` });
    else if (kind !== 'remove') flyDone();
    if (kind === 'remove') setOption(DEFAULT_OPTION[bookable]);
  };
  const undo = () => {
    const u = undoRef.current;
    if (!u) return;
    planStore.set(u.plan);
    assignStore.set({ excluded: u.excluded });
    setExcluded(u.excluded[svc.id] ?? []);
    if (bookable) setOption(optionOf(u.plan, bookable) || DEFAULT_OPTION[bookable]);
    undoRef.current = null;
  };

  const togglePet = (p: Pet) => {
    Haptics.selectionAsync().catch(() => {});
    setExcluded((ex) => {
      if (ex.includes(p.id)) return ex.filter((x) => x !== p.id);
      if (selected.length <= 1) return ex; // at least one pet stays selected
      return [...ex, p.id];
    });
  };

  const marks = useMemo(() => {
    const out: Record<number, { color: string; label: string }[]> = {};
    if (!bookable) return out;
    for (const d of visitDays(bookable, option)) out[d] = [{ color: svc.tint.ink, label: svc.name }];
    return out;
  }, [bookable, option, svc]);

  const cardBg = calm ? colors.sageLight : '#fff';

  return (
    <View style={[styles.root, calm ? { backgroundColor: colors.surface } : null]} onLayout={onRoot}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: barH + 32 }}>
        {/* hero */}
        <View style={styles.hero}>
          <Animated.View style={[StyleSheet.absoluteFill, heroImg]}>
            <Image source={serviceImages[svc.hero]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={svc.heroAlt} />
          </Animated.View>
          <LinearGradient colors={['rgba(35,35,38,.25)', 'rgba(35,35,38,0)', 'rgba(35,35,38,.5)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
          {calm ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(243,239,233,.35)' }]} /> : null}
          <View style={styles.heroFoot}>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
              {speciesLabel(svc).map((t) => (
                <View key={t} style={styles.badge}><Text style={styles.badgeTxt}>{t}</Text></View>
              ))}
            </View>
            {bookable ? (
              <View style={[styles.badge, { backgroundColor: '#fff' }]}>
                <Text style={styles.badgeTxt}>from ${fromPrice(bookable)}/mo</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={[styles.sheet, calm ? { backgroundColor: colors.surface } : null]}>
          {/* title */}
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(calm ? 900 : 500)} style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={[type.h1, { fontSize: 26, lineHeight: 32 }]}>{svc.name}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22, color: colors.text2 }}>{svc.promise}</Text>
            {bookable ? <Text style={styles.caption}>{DEMO_PRICING_NOTE}</Text> : null}
          </Animated.View>

          {svc.vetNote ? (
            <View style={[styles.note, { backgroundColor: colors.sageLight }]} accessibilityRole="text">
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.sageDark }}>{VET_NOTE}</Text>
            </View>
          ) : null}

          {!elig.isEligibleForAny && elig.reason ? (
            <View style={[styles.note, { backgroundColor: colors.goldTint }]} accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.goldDark }}>{elig.reason}</Text>
            </View>
          ) : null}

          {/* timeline */}
          <View onLayout={timelineReveal.onLayout} style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={styles.h2}>{calm ? 'What to expect' : 'What happens on a visit'}</Text>
            <View style={[styles.card, { backgroundColor: cardBg, paddingBottom: 6 }]}>
              {svc.steps.map((st, i) => (
                <TimelineStep key={st.title} i={i} last={i === svc.steps.length - 1} seen={timelineReveal.seen} calm={calm} reduce={reduce} title={st.title} body={st.body} color={calm ? colors.sage : svc.tint.ink} />
              ))}
            </View>
          </View>

          {/* included / not included */}
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={styles.h2}>{calm ? 'What we do for you' : 'Included'}</Text>
            <View style={[styles.card, { backgroundColor: cardBg, gap: 10 }]}>
              {svc.included.map((t) => (
                <View key={t} style={styles.li}>
                  <View style={[styles.liDot, { backgroundColor: colors.sageLight }]}><CheckIcon size={12} color={colors.sageDark} strokeWidth={3.2} /></View>
                  <Text style={styles.liTxt}>{t}</Text>
                </View>
              ))}
            </View>
            {svc.notIncluded.length ? (
              <>
                <Text accessibilityRole="header" style={styles.h2}>Not included</Text>
                <View style={[styles.card, { gap: 10 }]}>
                  {svc.notIncluded.map((t) => (
                    <View key={t} style={styles.li}>
                      <View style={[styles.liDot, { backgroundColor: colors.surface }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, lineHeight: 15 }}>–</Text></View>
                      <Text style={[styles.liTxt, { color: colors.text2 }]}>{t}</Text>
                    </View>
                  ))}
                  <Text style={styles.caption}>Final scope is set in the service agreement.</Text>
                </View>
              </>
            ) : null}
          </View>

          {/* option picker + price + calendar */}
          {bookable && elig.isEligibleForAny ? (
            <View style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={styles.h2}>{svc.optionTitle ?? 'Your option'}</Text>
              <View style={[styles.card, { gap: 14 }]}>
                {labels.length > 1 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                    {labels.map((l, i) => (
                      <Chip
                        key={l}
                        label={`${l} · $${priceFor(bookable, i + 1, counts)}`}
                        selected={option === i + 1}
                        onPress={() => setOption(i + 1)}
                        square
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 }}>
                    {bookable === 'vet' ? 'One monthly price. A home exam every three months plus vet chat.' : 'One monthly price. Two 60-minute sessions a month.'}
                  </Text>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }} accessibilityLiveRegion="polite" accessibilityLabel={`${price} dollars per month, demonstration pricing`}>
                  <Text style={{ fontFamily: fonts.heading, fontSize: 30, color: colors.charcoal }}>${priceShown}</Text>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>/month · demonstration pricing</Text>
                </View>

                {/* pets */}
                <View style={{ gap: 8 }}>
                  <Text style={styles.label}>{PER_PET.includes(bookable) ? 'Which pets?' : 'For'}</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                    {elig.eligible.map((p) => {
                      const on = !excluded.includes(p.id);
                      const toggle = PER_PET.includes(bookable);
                      return (
                        <Pressable
                          key={p.id}
                          accessibilityRole={toggle ? 'switch' : 'text'}
                          accessibilityLabel={`${p.name}${toggle ? (on ? ', included' : ', not included') : ''}`}
                          accessibilityState={toggle ? { checked: on } : undefined}
                          disabled={!toggle}
                          onPress={() => togglePet(p)}
                          style={[styles.pet, { borderColor: on ? colors.charcoal : colors.border, opacity: on ? 1 : 0.55 }]}
                        >
                          <Image source={petImages[p.image]} style={{ width: 36, height: 36, borderRadius: 18 }} accessibilityLabel="" />
                          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{p.name}</Text>
                          {toggle ? (
                            <View style={[styles.petCheck, { backgroundColor: on ? colors.charcoal : colors.surface }]}>
                              {on ? <CheckIcon size={11} color="#fff" strokeWidth={3.4} /> : null}
                            </View>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                  {elig.excluded.length > 0 ? (
                    <Text style={styles.caption}>
                      {elig.excluded.map((p) => p.name).join(' and ')} {elig.excluded.length > 1 ? 'are' : 'is'} not included: {svc.name} is for {svc.species.length === 1 ? `${svc.species[0]}s only` : 'dogs and cats'}.
                    </Text>
                  ) : null}
                </View>

                {/* calendar */}
                <MonthDots marks={marks} animateKey={`${option}`} />
                <Text style={styles.caption}>
                  {bookable === 'vet' ? 'Shown: your next exam (demo). ' : 'An example month. '}You choose your first visit day and arrival window at checkout.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Care Pro will know */}
          {bookable && elig.isEligibleForAny ? (
            <View style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={styles.h2}>Your Care Pro will know</Text>
              <View style={[styles.card, { gap: 12 }]}>
                {(profiles ?? []).map((pf) =>
                  pf ? (
                    <View key={pf.pet.id} style={{ gap: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                        <Image source={petImages[pf.pet.image]} style={{ width: 32, height: 32, borderRadius: 16 }} accessibilityLabel="" />
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{pf.pet.name}</Text>
                      </View>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                        {pf.temperament.map((t) => (
                          <View key={t.label} style={{ backgroundColor: t.tone === 'gold' ? colors.goldTint : colors.sageLight, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12.5, color: t.tone === 'gold' ? colors.goldDark : colors.sageDark }}>{t.label}</Text>
                          </View>
                        ))}
                      </View>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{pf.careNotes}</Text>
                    </View>
                  ) : null,
                )}
                <Text style={styles.caption}>Pet notes and temperament are shown to your Care Pro before every visit.</Text>
              </View>
            </View>
          ) : null}

          {/* sample report */}
          {svc.sampleReport.length ? (
            <View style={{ gap: 12 }}>
              <Text accessibilityRole="header" style={styles.h2}>{bookable === 'vet' ? 'Sample records update' : 'Sample visit report'}</Text>
              <View style={[styles.card, shadows.chip, { gap: 12 }]}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View style={{ gap: 2 }}>
                    <Text style={styles.eyebrow}>{bookable === 'vet' ? 'Health wallet' : 'Report card'}</Text>
                    <Text style={{ fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal }}>{svc.name}</Text>
                  </View>
                  <View style={{ backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.goldDark }}>Sample</Text>
                  </View>
                </View>
                <View style={{ height: 110, borderRadius: 16, overflow: 'hidden' }} accessible accessibilityLabel="Sample photo placeholder">
                  <LinearGradient colors={['#B9CDBB', '#78927B']} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
                  <View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>{bookable === 'vet' ? 'Exam notes (sample)' : 'Photo · after (sample)'}</Text>
                  </View>
                </View>
                {svc.sampleReport.map((l) => (
                  <View key={l} style={styles.li}>
                    <View style={[styles.liDot, { backgroundColor: colors.sageLight }]}><CheckIcon size={12} color={colors.sageDark} strokeWidth={3.2} /></View>
                    <Text style={styles.liTxt}>{l}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {/* faq */}
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={styles.h2}>Questions</Text>
            <Accordion items={svc.faqs} />
          </View>

          <Text style={styles.caption}>{bookable ? `${DEMO_PRICING_NOTE} ` : ''}{svc.vetNote ? VET_NOTE : ''}</Text>
        </View>
      </Animated.ScrollView>

      {/* floating header: back + plan pill */}
      <Animated.View pointerEvents="none" style={[styles.headBg, { height: Math.max(52, top) + 56, backgroundColor: calm ? colors.surface : colors.cream }, headBg]} />
      <BackButton fallback="/services" translucent label="Back to Services" style={{ position: 'absolute', left: 16, top: Math.max(52, top) }} />
      {bookable ? (
        <Animated.View style={[{ position: 'absolute', right: 16, top: Math.max(52, top) }, pillStyle]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Your plan, ${planQuote.total} dollars per month. Opens your plan.`} onPress={() => go('/plan')} style={[styles.pill, shadows.chip]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>Your plan · ${planShown}/mo</Text>
            <ChevronRight size={14} color="#fff" strokeWidth={2.4} />
          </Pressable>
          <PawBurst active={burst} count={10} spread={46} />
        </Animated.View>
      ) : null}

      {/* sticky bar */}
      <View style={[styles.bar, shadows.bar, { height: barH }]}>
        {!bookable ? (
          <View style={{ flex: 1, gap: 8 }}>
            <Button label="Talk to your Care Coordinator" variant="dark" height={48} fontSize={14} onPress={() => go('/chat')} />
            <Button label="Learn about farewell care" variant="outline" height={48} fontSize={14} onPress={() => go('/pets/pepper/farewell')} />
          </View>
        ) : !elig.isEligibleForAny ? (
          <Button label="Not available for your pets" disabled variant="dark" flex height={52} fontSize={15} />
        ) : (
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            {inPlan && !changed ? (
              <>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>In your plan</Text>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>${price}/mo</Text>
                </View>
                <Button label="Remove" variant="outline" height={52} fontSize={15} onPress={() => commit('remove')} />
              </>
            ) : (
              <>
                {inPlan ? <Button label="Remove" variant="ghost" height={52} fontSize={14} onPress={() => commit('remove')} /> : null}
                <Button
                  label={`${inPlan ? 'Update plan' : 'Add to plan'} · $${price}/mo`}
                  flex
                  height={52}
                  fontSize={15}
                  accessibilityLabel={`${inPlan ? 'Update plan' : 'Add to plan'}, ${price} dollars per month, demonstration pricing`}
                  onPress={() => commit(inPlan ? 'update' : 'add')}
                />
              </>
            )}
          </View>
        )}
      </View>

      {fly ? (
        <FlyChip
          key={fly.id}
          label={fly.label}
          from={{ x: root.w - 150, y: root.h - BAR_H / 2 - 12 }}
          to={{ x: root.w - 92, y: Math.max(52, top) + 12 }}
          onDone={flyDone}
        />
      ) : null}

      <Toast id={toast?.id ?? 0} message={toast?.message ?? null} actionLabel={bookable ? 'Undo' : undefined} onAction={undo} onDismiss={hideToast} bottom={barH + 8} />
    </View>
  );
}

function TimelineStep({ i, last, seen, calm, reduce, title, body, color }: {
  i: number; last: boolean; seen: boolean; calm: boolean; reduce: boolean; title: string; body: string; color: string;
}) {
  const [h, setH] = useState(0);
  const line = useSharedValue(0);
  useEffect(() => {
    const target = seen ? Math.max(0, h - 30) : 0;
    line.value = reduce ? target : withTiming(target, { duration: 420 });
  }, [seen, h, reduce, line]);
  const lineStyle = useAnimatedStyle(() => ({ height: line.value }));
  // Each step appears after the previous one: delay grows with i.
  const delay = i * (calm ? 500 : 320);
  return (
    <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={styles.tlRow}>
      <View style={{ width: 28, alignItems: 'center' }}>
        {seen ? (
          <Animated.View
            entering={reduce ? undefined : calm ? FadeIn.duration(900).delay(delay) : ZoomIn.duration(380).delay(delay)}
            style={[styles.tlNode, { backgroundColor: color }]}
          >
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>{i + 1}</Text>
          </Animated.View>
        ) : (
          <View style={[styles.tlNode, { backgroundColor: colors.border }]} />
        )}
        {!last ? <Animated.View style={[styles.tlLine, { backgroundColor: colors.borderStrong }, lineStyle]} /> : null}
      </View>
      <Animated.View entering={seen && !reduce ? FadeInDown.duration(calm ? 900 : 380).delay(delay + 80) : undefined} style={{ flex: 1, gap: 2, paddingBottom: last ? 10 : 18, opacity: seen ? 1 : 0.35 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{title}</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{body}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  headBg: { position: 'absolute', left: 0, right: 0, top: 0 },
  hero: { height: HERO_H, overflow: 'hidden', backgroundColor: colors.surface },
  heroFoot: { position: 'absolute', left: 16, right: 16, bottom: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  badge: { backgroundColor: 'rgba(255,255,255,.92)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeTxt: { fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.charcoal },
  sheet: { marginTop: -28, backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingTop: 22, paddingHorizontal: 20, gap: 22 },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  eyebrow: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.coral },
  note: { borderRadius: 16, padding: 14 },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 16 },
  li: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  liDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginTop: 0 },
  liTxt: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.charcoal },
  pet: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 8, paddingRight: 12, borderRadius: 999, borderWidth: 1.5, backgroundColor: '#fff' },
  petCheck: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  pill: { minHeight: 44, borderRadius: 999, paddingHorizontal: 14, backgroundColor: colors.charcoal, flexDirection: 'row', alignItems: 'center', gap: 8 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR_H, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, paddingHorizontal: 16, paddingBottom: 26, flexDirection: 'row' },
  tlRow: { flexDirection: 'row', gap: 12 },
  tlNode: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  tlLine: { width: 2, marginTop: 2 },
});
