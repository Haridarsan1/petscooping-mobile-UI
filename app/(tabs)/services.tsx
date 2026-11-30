import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Text } from '../../src/components/ScaledText';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ScrollScale } from '../../src/components/motion/ScrollScale';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { CheckIcon, ChevronRight } from '../../src/components/Icons';
import { PressScale } from '../../src/components/PressScale';
import { ServiceCard } from '../../src/components/ServiceCard';
import { Toast } from '../../src/components/Toast';
import { api } from '../../src/data/api';
import { eligibility } from '../../src/data/eligibility';
import { petImages, serviceImages } from '../../src/data/images';
import { planStore, usePlan } from '../../src/data/planStore';
import { recommend } from '../../src/data/recommendations';
import { BOOKABLE_SERVICES, HOW_IT_WORKS, NEXT_VISIT, serviceById } from '../../src/data/servicesContent';
import { Household } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { DEMO_PRICING_NOTE, PlanInput, quotePlan } from '../../src/pricing';
import { useT } from '../../src/data/i18n';
import { openAskOwner } from '../../src/data/ui';
import { SENIOR_GROOM_NOTE } from '../../src/data/servicesContent';
import { useCan, useHouseholdId } from '../../src/data/session';
import { PRESETS, fromPrice, isInPlan, matchesPreset, presetInput, quotePreset } from '../../src/pricing/services';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { useTourTarget } from '../../src/components/demo/useTourTarget';

type Filter = 'all' | string;

export default withAccountKey(ServicesHub);

function ServicesHub() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const { width: winW } = useWindowDimensions();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const [plan, setPlan] = usePlan();
  const quote = quotePlan(plan);
  const shown = useCountUp(quote.total);
  const [filter, setFilter] = useState<Filter>('all');
  const t = useT();
  const canEdit = useCan('plan.edit');
  const hhId = useHouseholdId();
  const tourPlan = useTourTarget('services-plan');

  // toast with undo
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const undoRef = useRef<PlanInput | null>(null);
  const hideToast = useCallback(() => setToast(null), []);

  // pill bump when the total changes
  const bump = useSharedValue(1);
  const recX = useSharedValue(0);
  const onRecScroll = useAnimatedScrollHandler((e) => {
    recX.value = e.contentOffset.x;
  });
  const lastTotal = useRef(quote.total);
  useEffect(() => {
    if (lastTotal.current !== quote.total && !reduce) bump.value = withSequence(withTiming(1.08, { duration: 160 }), withTiming(1, { duration: 260 }));
    lastTotal.current = quote.total;
  }, [quote.total, reduce, bump]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));

  // reveal "How it works" once it scrolls into view
  const [viewH, setViewH] = useState(800);
  const [howY, setHowY] = useState(99999);
  const [howSeen, setHowSeen] = useState(false);
  const onScroll = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      if (!howSeen && e.nativeEvent.contentOffset.y + viewH > howY + 80) setHowSeen(true);
    },
    [howSeen, viewH, howY],
  );
  useEffect(() => {
    if (!howSeen && howY < viewH) setHowSeen(true);
  }, [howSeen, howY, viewH]);

  // property inquiry sheet
  const [inquiry, setInquiry] = useState(false);

  if (!household) return <ScreenSkeleton />;
  const pets = filter === 'all' ? household.pets : household.pets.filter((p) => p.id === filter);
  const recs = recommend(pets, plan);
  const cardW = Math.min(300, winW - 56);
  const counts = { dogs: plan.dogs, cats: plan.cats };

  const senior = household.pets.some((p) => p.stage === 'senior');
  const applyPreset = (id: (typeof PRESETS)[number]['id']) => {
    if (!canEdit) {
      openAskOwner('change the plan');
      return;
    }
    undoRef.current = planStore.get();
    const input = presetInput(id, counts);
    setPlan({ yard: input.yard, litter: input.litter, groom: input.groom, vet: input.vet, train: input.train });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setToast({ id: Date.now(), message: 'Plan updated' });
  };
  const undo = () => {
    if (undoRef.current) {
      const p = undoRef.current;
      setPlan({ yard: p.yard, litter: p.litter, groom: p.groom, vet: p.vet, train: p.train });
      undoRef.current = null;
    }
  };

  const farewell = serviceById('farewell')!;

  return (
    <View style={styles.root}>
      {/* sticky header with live plan pill */}
      <View style={[styles.header, { paddingTop: top }]}>
        <Text accessibilityRole="header" style={type.h1}>{t('Services')}</Text>
        <Animated.View ref={tourPlan.ref as never} collapsable={false} style={pillStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Your plan, ${quote.total} dollars per month, ${quote.serviceCount} ${quote.serviceCount === 1 ? 'service' : 'services'}. Demonstration pricing. Opens your plan.`}
            onPress={() => go('/plan')}
            style={[styles.pill, shadows.chip]}
          >
            <View style={styles.pillDot} />
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>
              {winW < 360 ? t('Plan') : t('Your plan')} · ${shown}/mo
            </Text>
            <ChevronRight size={14} color="#fff" strokeWidth={2.4} />
          </Pressable>
        </Animated.View>
      </View>

      <ScrollView
        onLayout={(e) => setViewH(e.nativeEvent.layout.height)}
        onScroll={onScroll}
        scrollEventThrottle={32}
        contentContainerStyle={{ paddingBottom: 110, gap: 22 }}
        showsVerticalScrollIndicator={false}
      >
        {/* pet filter */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label={t('Everyone')} selected={filter === 'all'} onPress={() => setFilter('all')} />
          {household.pets.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              selected={filter === p.id}
              onPress={() => setFilter(p.id)}
              left={<Image source={petImages[p.image]} style={{ width: 28, height: 28, borderRadius: 14 }} accessibilityLabel="" />}
            />
          ))}
        </ScrollView>

        {/* recommended */}
        <View style={{ gap: 10 }}>
          <View style={styles.sectionHead}>
            <Text accessibilityRole="header" style={styles.h2}>{t('Recommended for your household')}</Text>
          </View>
          <Animated.ScrollView
            horizontal
            onScroll={onRecScroll}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardW + 12}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}
          >
            {recs.map((r, i) => {
              const s = serviceById(r.serviceId)!;
              return (
                <Animated.View key={r.id} entering={reduce ? undefined : FadeInRight.duration(450).delay(60 + i * 70)}>
                  <ScrollScale scrollX={recX} index={i} step={cardW + 12}>
                  <PressScale
                    accessibilityRole="link"
                    accessibilityLabel={`Recommended for ${r.petName}: ${s.name}. ${r.why}. From $${fromPrice(r.serviceId)} per month, demonstration pricing.${r.inPlan ? ' Already in your plan.' : ''}`}
                    onPress={() => go(`/services/${r.serviceId}`)}
                    style={[styles.rec, shadows.chip, { width: cardW }]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                      <Image source={petImages[r.petImage]} style={{ width: 36, height: 36, borderRadius: 18 }} accessibilityLabel="" />
                      <View style={{ flex: 1 }}>
                        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>For {r.petName}</Text>
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{s.name}</Text>
                      </View>
                      <View style={[styles.tag, { backgroundColor: s.tint.bg }]}>
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: s.tint.ink }}>{r.inPlan ? t('In your plan') : t('Idea')}</Text>
                      </View>
                    </View>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>{r.why}</Text>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>from ${fromPrice(r.serviceId)}<Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>/mo</Text></Text>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coral }}>{t('View service')}</Text>
                    </View>
                  </PressScale>
                  </ScrollScale>
                </Animated.View>
              );
            })}
          </Animated.ScrollView>
        </View>

        {/* service cards */}
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <Text accessibilityRole="header" style={styles.h2}>{t('Our services')}</Text>
          <Text style={styles.caption}>{t('“From” prices are for one pet on the lowest option. Demonstration pricing.')}</Text>
          {BOOKABLE_SERVICES.map((s, i) => {
            const e = eligibility(s.id, s.name, pets);
            return (
              <ServiceCard
                key={s.id}
                service={s}
                index={i}
                from={fromPrice(s.id as never)}
                inPlan={isInPlan(plan, s.id as never) && e.isEligibleForAny}
                nextVisit={NEXT_VISIT[s.id]}
                ineligibleReason={e.reason}
                note={s.id === 'groom' && senior ? SENIOR_GROOM_NOTE : e.note}
                onPress={() => go(`/services/${s.id}`)}
              />
            );
          })}
        </View>

        {/* presets */}
        <View style={{ gap: 10 }}>
          <View style={styles.sectionHead}>
            <Text accessibilityRole="header" style={styles.h2}>Start from a preset</Text>
            <Text style={styles.caption}>Combinations of the prices above. Demonstration pricing.</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={176} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {PRESETS.map((pr, i) => {
              const q = quotePreset(pr.id, counts);
              const current = matchesPreset(plan, pr.id);
              return (
                <Animated.View key={pr.id} entering={reduce ? undefined : FadeInRight.duration(450).delay(60 + i * 70)}>
                  <PressScale
                    accessibilityRole="button"
                    accessibilityState={{ selected: current }}
                    accessibilityLabel={`${pr.name} preset. ${pr.blurb} ${q.total} dollars per month, demonstration pricing.${current ? ' Current plan.' : ' Tap to use this preset.'}`}
                    onPress={() => applyPreset(pr.id)}
                    style={[styles.preset, shadows.chip, current ? { borderColor: colors.charcoal } : null]}
                  >
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{pr.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 17, color: colors.text3, minHeight: 51 }}>{pr.blurb}</Text>
                    <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal }}>${q.total}<Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>/mo</Text></Text>
                    {current ? (
                      <View style={[styles.tag, { backgroundColor: colors.sageLight, alignSelf: 'flex-start', flexDirection: 'row', gap: 4, alignItems: 'center' }]}>
                        <CheckIcon size={12} color={colors.sageDark} strokeWidth={3.2} />
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.sageDark }}>Current</Text>
                      </View>
                    ) : (
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coral }}>Use preset</Text>
                    )}
                  </PressScale>
                </Animated.View>
              );
            })}
          </ScrollView>
        </View>

        {/* find my plan */}
        <View style={{ paddingHorizontal: 20 }}>
          <PressScale accessibilityRole="link" accessibilityLabel="Find my plan. Answer a few questions and we suggest a plan." onPress={() => go('/services/quiz')} style={[styles.quiz, shadows.card]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: colors.pink }}>Not sure where to start?</Text>
              <Text style={{ fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, color: '#fff' }}>Find my plan</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.textOnDark2 }}>Four quick questions, then a plan you can adjust.</Text>
            </View>
            <View style={styles.quizGo}><ChevronRight size={20} color="#fff" strokeWidth={2.4} /></View>
          </PressScale>
        </View>

        {/* how it works */}
        <View style={{ paddingHorizontal: 20, gap: 12 }} onLayout={(e) => setHowY(e.nativeEvent.layout.y)}>
          <Text accessibilityRole="header" style={styles.h2}>How it works</Text>
          <View style={styles.how}>
            {HOW_IT_WORKS.map((st, i) => (
              <View key={st.title} style={{ minHeight: 60 }}>
                {howSeen || reduce ? (
                  <Animated.View entering={reduce ? undefined : FadeInLeft.duration(450).delay(i * 220)} style={styles.howRow}>
                    {i < HOW_IT_WORKS.length - 1 ? <View style={styles.howLine} /> : null}
                    <View style={styles.howNum}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff' }}>{i + 1}</Text></View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{st.title}</Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{st.body}</Text>
                    </View>
                  </Animated.View>
                ) : null}
              </View>
            ))}
          </View>
        </View>

        {/* care for every stage */}
        <View style={{ paddingHorizontal: 20, gap: 12 }}>
          <Text accessibilityRole="header" style={styles.h2}>Care for every stage</Text>
          <ServiceCard service={farewell} calm onPress={() => go('/services/farewell')} index={0} />
          <View style={{ gap: 10 }}>
            <Button label="Learn about farewell care" variant="outline" height={48} fontSize={14} onPress={() => go('/pets/pepper/farewell')} />
            <Button label="Talk to your Care Coordinator" variant="light" height={48} fontSize={14} onPress={() => go('/chat')} />
          </View>
        </View>

        {/* apartment / HOA */}
        <View style={{ paddingHorizontal: 20 }}>
          <View style={styles.hoa}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.goldDark }}>Property manager or HOA?</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.goldDark }}>
              Tell us about your community and our team will get in touch.
            </Text>
            <Button label="Send an inquiry" variant="dark" height={48} fontSize={14} style={{ alignSelf: 'flex-start' }} onPress={() => setInquiry(true)} />
          </View>
        </View>

        <Text style={[styles.caption, { paddingHorizontal: 20 }]}>{DEMO_PRICING_NOTE} Clinical vet care is provided by independent licensed veterinarians.</Text>
      </ScrollView>

      <Toast id={toast?.id ?? 0} message={toast ? `${toast.message} · $${quote.total}/mo` : null} actionLabel="Undo" onAction={undo} onDismiss={hideToast} />

      <InquirySheet visible={inquiry} onClose={() => setInquiry(false)} />
    </View>
  );
}

function InquirySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [form, setForm] = useState({ property: '', units: '', zip: '', contact: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) {
      setSent(false);
      setErrors({});
    }
  }, [visible]);

  const submit = async () => {
    const e: Record<string, string> = {};
    if (!form.property.trim()) e.property = 'Please enter the property name.';
    if (!/^\d+$/.test(form.units.trim())) e.units = 'Enter the number of units.';
    if (!/^\d{5}$/.test(form.zip.trim())) e.zip = 'Enter a 5-digit ZIP code.';
    if (!form.contact.trim()) e.contact = 'Enter an email or phone so we can reach you.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    await api.submitPropertyInquiry(form);
    setBusy(false);
    setSent(true);
  };

  const field = (key: keyof typeof form, label: string, extra?: object) => (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={form[key]}
        onChangeText={(t) => setForm({ ...form, [key]: key === 'zip' ? t.replace(/\D/g, '').slice(0, 5) : t })}
        style={[styles.input, errors[key] ? { borderColor: colors.coral } : null]}
        {...extra}
      />
      {errors[key] ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.coralPressed }}>{errors[key]}</Text> : null}
    </View>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose} title={sent ? 'Thank you' : 'Property inquiry'}>
      {sent ? (
        <Animated.View entering={FadeIn.duration(400)} style={{ gap: 12 }}>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2 }} accessibilityLiveRegion="polite">
            We’ll be in touch.
          </Text>
          <Button label="Done" variant="dark" height={52} fontSize={15} onPress={onClose} />
        </Animated.View>
      ) : (
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 440 }} contentContainerStyle={{ gap: 12 }}>
          {field('property', 'Property name')}
          {field('units', 'Number of units', { keyboardType: 'number-pad' })}
          {field('zip', 'ZIP code', { keyboardType: 'number-pad', maxLength: 5 })}
          {field('contact', 'Email or phone', { autoCapitalize: 'none' })}
          <Button label={busy ? 'Sending…' : 'Send inquiry'} height={52} fontSize={15} disabled={busy} onPress={submit} />
        </ScrollView>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, paddingBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, backgroundColor: colors.cream, zIndex: 5 },
  pill: { minHeight: 44, borderRadius: 999, paddingHorizontal: 14, backgroundColor: colors.inverse, flexDirection: 'row', alignItems: 'center', gap: 8 },
  pillDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.pink },
  chips: { paddingHorizontal: 20, gap: 8, paddingTop: 4 },
  sectionHead: { paddingHorizontal: 20, gap: 2 },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  caption: { fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 },
  rec: { minHeight: 190, backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 12 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  preset: { width: 164, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 8, borderWidth: 1.5, borderColor: 'transparent' },
  quiz: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.inverse, borderRadius: radius.sheet, padding: 18, minHeight: 44 },
  quizGo: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  how: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 8 },
  howLine: { position: 'absolute', left: 15, top: 38, bottom: -14, width: 2, backgroundColor: colors.border },
  howRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  howNum: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  hoa: { backgroundColor: colors.goldTint, borderRadius: radius.xl, padding: 18, gap: 10 },
  input: { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
});
