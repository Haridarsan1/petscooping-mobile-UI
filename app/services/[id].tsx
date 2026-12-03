import { TODAY_MONTH, TODAY_YEAR } from '../../src/data/today';
import { useCallback, useMemo, useRef, useState } from 'react';
import { HeroEnter } from '../../src/components/motion/HeroEnter';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { LayoutChangeEvent, View } from 'react-native';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSequence, withTiming, Extrapolation } from 'react-native-reanimated';
import { useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Accordion } from '../../src/components/Accordion';
import { BackButton } from '../../src/components/BackButton';
import { FlyChip } from '../../src/components/FlyChip';
import { Toast } from '../../src/components/Toast';
import { api } from '../../src/data/api';
import { eligibility } from '../../src/data/eligibility';
import { assignStore, planStore, usePlan } from '../../src/data/planStore';
import { SENIOR_GROOM_NOTE, VET_NOTE, serviceById } from '../../src/data/servicesContent';
import { Household, Pet } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { DEMO_PRICING_NOTE, quotePlan } from '../../src/pricing';
import { BookableServiceId, applyService, isBookable, isInPlan, isWeekly, optionLabels, optionOf, priceFor, visitDays } from '../../src/pricing/services';
import { askOwner } from '../../src/data/accounts';
import { openAskOwner } from '../../src/data/ui';
import { useCan, useHouseholdId } from '../../src/data/session';
import { useTopPad } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';
import { useCountUp } from '../../src/theme/useCountUp';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { useScrollReveal } from '../../src/theme/useScrollReveal';
import { ServiceHero } from '../../src/components/service/ServiceHero';
import { VisitTimeline } from '../../src/components/service/VisitTimeline';
import { IncludedSection } from '../../src/components/service/IncludedSection';
import { AvailabilityBadge } from '../../src/components/AvailabilityBadge';
import { BeforeAfterSection } from '../../src/components/service/BeforeAfter';
import { OptionSection } from '../../src/components/service/OptionSection';
import { CareProSection } from '../../src/components/service/CareProSection';
import { SampleReport } from '../../src/components/service/SampleReport';
import { ServiceActionBar } from '../../src/components/service/ServiceActionBar';
import { FloatingHeader } from '../../src/components/service/FloatingHeader';
import { BAR_H, HERO_H, styles } from '../../src/components/service/styles';

const DEFAULT_OPTION: Record<BookableServiceId, number> = { yard: 1, litter: 2, groom: 1, vet: 1, train: 1 };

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
  if (!household) return <ScreenSkeleton variant="detail" />;
  return <HeroEnter><Detail key={svc.id} svcId={svc.id} pets={household.pets} top={top} /></HeroEnter>;
}

function Detail({ svcId, pets, top }: { svcId: string; pets: Pet[]; top: number }) {
  const svc = serviceById(svcId)!;
  const reduce = useReduceMotion();
  const calm = !svc.bookable; // farewell: muted palette, no celebrations
  const canEdit = useCan('plan.edit');
  const hhId = useHouseholdId();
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
  const weekly = bookable && isWeekly(bookable) ? bookable : null;
  const [day, setDay] = useState<number | undefined>(weekly ? plan.preferredDays?.[weekly] : undefined);

  const inPlan = !!bookable && isInPlan(plan, bookable) && elig.isEligibleForAny;
  const price = bookable ? priceFor(bookable, option, counts) : 0;
  const priceShown = useCountUp(price);
  const labels = bookable ? optionLabels(bookable) : [];
  const candidate = bookable ? applyService(plan, bookable, option, counts) : plan;
  const dayChanged = !!weekly && day !== plan.preferredDays?.[weekly];
  const changed = inPlan && bookable ? quotePlan(candidate).total !== planQuote.total || option !== optionOf(plan, bookable) || dayChanged : false;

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
    if (weekly) next.preferredDays = { ...plan.preferredDays, [weekly]: kind === 'remove' ? undefined : day };
    planStore.set(next);
    assignStore.set((s) => ({ excluded: { ...s.excluded, [svc.id]: kind === 'remove' ? [] : excluded } }));
    Haptics.impactAsync(kind === 'remove' ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const total = quotePlan(next).total;
    setToast({ id: Date.now(), message: `${kind === 'remove' ? 'Removed' : kind === 'add' ? 'Added to plan' : 'Plan updated'} · $${total}/mo` });
    if (kind !== 'remove' && !reduce) setFly({ id: Date.now(), label: `+ ${svc.name.split(' ')[0]}` });
    else if (kind !== 'remove') flyDone();
    if (kind === 'remove') {
      setOption(DEFAULT_OPTION[bookable]);
      setDay(undefined);
    }
  };
  const undo = () => {
    const u = undoRef.current;
    if (!u) return;
    planStore.set(u.plan);
    assignStore.set({ excluded: u.excluded });
    setExcluded(u.excluded[svc.id] ?? []);
    if (bookable) setOption(optionOf(u.plan, bookable) || DEFAULT_OPTION[bookable]);
    if (weekly) setDay(u.plan.preferredDays?.[weekly]);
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
    for (const d of visitDays(bookable, option, TODAY_YEAR, TODAY_MONTH, day)) out[d] = [{ color: svc.tint.ink, label: svc.name }];
    return out;
  }, [bookable, option, svc, day]);

  const cardBg = calm ? colors.sageLight : colors.card;

  return (
    <View style={[styles.root, calm ? { backgroundColor: colors.surface } : null]} onLayout={onRoot}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: barH + 32 }}>
        <ServiceHero svc={svc} bookable={bookable} calm={calm} imgStyle={heroImg} />

        <View style={[styles.sheet, calm ? { backgroundColor: colors.surface } : null]}>
          {/* title */}
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(calm ? 900 : 500)} style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={[type.h1, { fontSize: 26, lineHeight: 32 }]}>{svc.name}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22, color: colors.text2 }}>{svc.promise}</Text>
            {bookable ? <AvailabilityBadge /> : null}
            {bookable ? <Text style={styles.caption}>{DEMO_PRICING_NOTE}</Text> : null}
          </Animated.View>

          {svc.vetNote ? (
            <View style={[styles.note, { backgroundColor: colors.sageLight }]} accessibilityRole="text">
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.sageDark }}>{VET_NOTE}</Text>
            </View>
          ) : null}

          {svc.id === 'groom' && pets.some((p) => p.stage === 'senior') ? (
            <View style={[styles.note, { backgroundColor: colors.pinkTint }]}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.coralPressed }}>{SENIOR_GROOM_NOTE}</Text>
            </View>
          ) : null}

          {!elig.isEligibleForAny && elig.reason ? (
            <View style={[styles.note, { backgroundColor: colors.goldTint }]} accessibilityLiveRegion="polite">
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.goldDark }}>{elig.reason}</Text>
            </View>
          ) : null}

          {svc.id === 'yard' && svc.beforeAfter ? <BeforeAfterSection /> : null}

          <VisitTimeline svc={svc} calm={calm} reduce={reduce} seen={timelineReveal.seen} cardBg={cardBg} onLayout={timelineReveal.onLayout} />

          <IncludedSection svc={svc} calm={calm} cardBg={cardBg} />

          {bookable && elig.isEligibleForAny ? (
            <OptionSection
              svc={svc}
              bookable={bookable}
              elig={elig}
              labels={labels}
              option={option}
              setOption={setOption}
              counts={counts}
              price={price}
              priceShown={priceShown}
              excluded={excluded}
              togglePet={togglePet}
              marks={marks}
              day={day}
              setDay={setDay}
            />
          ) : null}

          {bookable && elig.isEligibleForAny ? <CareProSection profiles={profiles} /> : null}

          {svc.sampleReport.length ? <SampleReport svc={svc} isVet={bookable === 'vet'} /> : null}

          {/* faq */}
          <View style={{ gap: 12 }}>
            <Text accessibilityRole="header" style={styles.h2}>Questions</Text>
            <Accordion items={svc.faqs} />
          </View>

          <Text style={styles.caption}>{bookable ? `${DEMO_PRICING_NOTE} ` : ''}{svc.vetNote ? VET_NOTE : ''}</Text>
        </View>
      </Animated.ScrollView>

      <FloatingHeader top={top} calm={calm} headBg={headBg} pillStyle={pillStyle} showPill={!!bookable} planTotal={planQuote.total} planShown={planShown} burst={burst} />

      <ServiceActionBar canEdit={canEdit} ownerHint={askOwner(hhId)} onBlocked={() => openAskOwner(`add ${svc.name} to the plan`)} bookable={bookable} eligibleForAny={elig.isEligibleForAny} inPlan={inPlan} changed={changed} price={price} barH={barH} commit={commit} />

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
