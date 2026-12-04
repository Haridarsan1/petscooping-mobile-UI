import React, { useEffect, useState } from 'react';
import { ScreenSkeleton } from './ScreenSkeleton';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import Animated, { Easing, FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { BackButton } from './BackButton';
import { api } from '../data/api';
import { petImages } from '../data/images';
import { PetProfile, TimelineEvent } from '../data/types';
import { useApi } from '../data/useApi';
import { STAGE_LABEL } from '../data/petUtils';
import { LineChart } from './admin/Charts';
import { farewellStore } from '../data/appState';
import { MILESTONES, WEIGHT_HISTORY } from '../data/petFacts';
import { useTimeline } from '../data/timeline';
import { TODAY_LABEL } from '../data/today';
import { healthHref } from '../data/healthLinks';
import { go } from '../nav';
import { colors, fonts, radius, type, cardEdge } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';
import { Badge } from './Badge';
import { PetIdCard } from './health/PetIdCard';
import { GuidanceSections } from './health/GuidanceSections';
import { EmptyState } from './EmptyState';
import { useScreenState } from '../data/demoState';
import { useCan } from '../data/session';
import { openAskOwner } from '../data/ui';
import { actorName, fmtTime, routineSource, useRoutine } from '../data/careLog';

const TONE: Record<TimelineEvent['tone'], { text: string; dot: string }> = {
  coral: { text: colors.coral, dot: colors.coral },
  gold: { text: colors.goldDark, dot: colors.gold },
  sage: { text: colors.sageDark, dot: colors.sage },
  neutral: { text: colors.text3, dot: colors.borderStrong },
};

const STAGES = ['young', 'adult', 'senior'] as const;

type Props = { petId: string; showBack?: boolean };

const STAGE_EXPLAIN: Record<string, string> = {
  young: 'New pet: house training, first vaccines and settling in.',
  adult: 'Adult: steady routines, regular check-ups and enrichment.',
  senior: 'Senior: gentler routines, comfort and wellness check-ins.',
  farewell: 'Farewell: quiet, comfort-first care with no routines or reminders.',
};

/** Pet profile body, used by the Pets tab (first pet) and /pets/[id]. */
export function PetProfileView({ petId, showBack = true }: Props) {
  const reduce = useReduceMotion();
  const profile = useApi<PetProfile | null>(() => api.getPetProfile(petId), [petId]);
  const [tab, setTab] = useState<'timeline' | 'about'>('timeline');
  const [stageInfo, setStageInfo] = useState<string | null>(null);
  const { width: winW } = useWindowDimensions();
  const live = useTimeline();
  const { pets: farewellPets } = farewellStore.use();
  const zoom = useSharedValue(reduce ? 1 : 1.12);
  useEffect(() => {
    zoom.value = reduce ? 1 : withTiming(1, { duration: 5000, easing: Easing.out(Easing.quad) });
  }, [reduce, zoom]);
  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));

  const mode = useScreenState();
  const canEdit = useCan('pets.edit');
  const canRoutine = useCan('routine.edit');
  const routine = useRoutine(profile?.pet.id ?? '');
  const passport = useApi(() => api.getPassport(petId), [petId]);
  if (profile === undefined || mode === 'loading') return <ScreenSkeleton variant="pets" />;
  if (mode === 'empty') {
    return (
      <View style={[styles.root, { padding: 24, paddingTop: 80, gap: 12 }]}>
        {showBack ? <BackButton fallback="/" /> : null}
        <EmptyState title="No pets yet" body="Add your first pet to start their passport." action="Add a pet" onAction={() => go('/pets/new')} />
      </View>
    );
  }
  if (profile === null) {
    return (
      <View style={[styles.root, { padding: 24, paddingTop: 80, gap: 12 }]}>
        <BackButton fallback="/pets" />
        <Text style={type.h1}>Pet not found</Text>
      </View>
    );
  }
  const { pet } = profile;
  const quiet = !!farewellPets[pet.id];
  // Everything the shared stores logged for this pet (visits, vet records, homework, check-ins) joins the timeline.
  const TAGS: Record<string, string> = { visit: 'Visit', health: 'Health', lesson: 'Lesson', chat: 'Message', ops: 'Care team', care: 'Care', weather: 'Weather', request: 'Request', wellness: 'Check-in' };
  const extra: TimelineEvent[] = live.filter((e) => e.petId === pet.id).map((e) => ({ id: e.id, tag: TAGS[e.kind] ?? 'Update', tone: e.kind === 'health' || e.kind === 'visit' ? 'sage' : e.kind === 'weather' ? 'gold' : 'neutral', date: e.at.replace(`${TODAY_LABEL} · `, 'Today · '), title: e.text, note: e.actor }));
  const timeline = [...extra, ...profile.timeline];
  const weights = WEIGHT_HISTORY[pet.id];
  const milestone = MILESTONES[pet.id];
  const stageIdx = STAGES.indexOf(pet.stage);
  // Young pets see only the past, the current stage and the next one; Farewell shows only for seniors and pets in farewell care.
  const stages: ('young' | 'adult' | 'senior' | 'farewell')[] = quiet ? ['young', 'adult', 'senior', 'farewell'] : pet.stage === 'senior' ? ['adult', 'senior', 'farewell'] : [...STAGES].slice(0, Math.min(stageIdx + 2, 3));
  const curIdx = quiet ? 3 : Math.max(0, stages.indexOf(pet.stage));
  const progress = `${Math.round(((curIdx + 0.5) / stages.length) * 100) - 8}%`;

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]}>
            <Image source={petImages[pet.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`${pet.name}, ${pet.breed}`} />
          </Animated.View>
          {showBack ? <BackButton translucent fallback="/" style={{ position: 'absolute', left: 16, top: 52 }} /> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Edit ${pet.name}`}
            onPress={() => (canEdit ? go(`/pets/${pet.id}/edit`) : openAskOwner(`edit ${pet.name}’s profile`))}
            style={styles.addPet}
          >
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>Edit</Text>
          </Pressable>
        </View>

        <View style={styles.sheet}>
          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={{ flexDirection: winW < 400 ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
            <View style={{ gap: 4, flex: winW < 400 ? undefined : 1 }}>
              <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{pet.name}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>{profile.subtitle.replace(/(\d) (lbs|months?|years?|weeks?)/g, (_m, n: string, u: string) => `${n}\u00A0${u}`)}</Text>
            </View>
            <Animated.View entering={ZoomIn.duration(500).delay(300)}><Badge label={`${STAGE_LABEL[pet.stage]} stage`} tone="gold" /></Animated.View>
          </Animated.View>

          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(80)} style={styles.journey}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{pet.name}’s life journey</Text>
            <View style={{ height: 68 }}>
              <View style={{ position: 'absolute', left: 14, right: 14, top: 13, height: 3, borderRadius: 3, backgroundColor: colors.border }} />
              <View style={{ position: 'absolute', left: 14, top: 13, width: progress as `${number}%`, height: 3, borderRadius: 3, backgroundColor: colors.coralFill }} />
              <View style={{ ...StyleSheet.absoluteFill, flexDirection: 'row' }}>
                {stages.map((s, i, arr) => {
                  const current = quiet ? s === 'farewell' : s === pet.stage;
                  const done = quiet ? s !== 'farewell' : s !== 'farewell' && stages.indexOf(s) < curIdx;
                  return (
                    <View key={s} style={{ flex: 1, gap: 8, alignItems: i === 0 ? 'flex-start' : i === arr.length - 1 ? 'flex-end' : 'center' }}>
                      <View
                        style={[
                          styles.node,
                          current
                            ? { backgroundColor: colors.coralFill, borderWidth: 4, borderColor: colors.pinkTint }
                            : done
                              ? { backgroundColor: colors.coralFill, borderWidth: 3, borderColor: colors.coral }
                              : { backgroundColor: colors.card, borderWidth: 3, borderColor: colors.borderStrong },
                        ]}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`About ${s === 'farewell' ? 'Farewell' : STAGE_LABEL[s]} stage`}
                        accessibilityState={{ expanded: stageInfo === s }}
                        onPress={() => setStageInfo(stageInfo === s ? null : s)}
                        style={{ minHeight: 44, minWidth: 44, justifyContent: 'flex-start', alignItems: i === 0 ? 'flex-start' : i === arr.length - 1 ? 'flex-end' : 'center' }}
                      >
                        <Text style={{ fontFamily: current ? fonts.bodyXBold : fonts.bodySemi, fontSize: 13, color: current ? colors.charcoal : colors.text3, textDecorationLine: 'underline' }}>
                          {s === 'farewell' ? 'Farewell' : STAGE_LABEL[s]}
                        </Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
            {stageInfo ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19.5, color: colors.text2 }}>{stageInfo === pet.stage && !quiet ? profile.stageNote : STAGE_EXPLAIN[stageInfo]}</Text> : <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Tap a stage to learn more</Text>}
          </Animated.View>

          {quiet ? null : (
            <View style={styles.journey}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Care routine</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>
                {routine?.feed ? `${routine.feed.amount} ${routine.feed.unit} · ${routine.feed.food} · ${routine.feed.times.map(fmtTime).join(', ')}` : 'Not set up'}
              </Text>
              {routine ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.leafInk }}>{routineSource(routine, actorName())}</Text> : null}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={routine ? 'Edit routine' : 'Set up routine'}
                onPress={() => (canRoutine ? go(`/pets/${pet.id}/routine`) : openAskOwner('change the care routine'))}
                style={{ minHeight: 44, justifyContent: 'center' }}
              >
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.coral }}>{routine ? 'Edit routine' : 'Set up'}</Text>
              </Pressable>
            </View>
          )}

          {weights ? (
            <View style={styles.journey} accessible={false}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Weight</Text>
              <LineChart label={`${pet.name}'s weight in pounds`} data={weights.map((w) => ({ label: w.label, value: w.lbs }))} width={300} height={140} color={colors.coral} />
              <Text numberOfLines={1} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{`Latest ${weights[weights.length - 1].lbs}\u00A0lbs`}</Text>
            </View>
          ) : null}

          {milestone && !quiet ? (
            <View style={[styles.journey, { backgroundColor: colors.goldTint }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.goldDark }}>{milestone.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.goldDark }}>{milestone.body}</Text>
            </View>
          ) : null}

          {pet.stage === 'senior' ? (
            <View style={[styles.journey, { backgroundColor: colors.sageLight }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.sageDark }}>Weekly check-in</Text>
              <Pressable accessibilityRole="link" accessibilityLabel="Start the weekly check-in" onPress={() => go('/wellness')} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>Start check-in</Text>
              </Pressable>
              <Pressable accessibilityRole="link" accessibilityLabel="When you’re ready, we’re here. Farewell care." onPress={() => go('/pets/pepper/farewell')} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark }}>When you’re ready, we’re here.</Text>
              </Pressable>
            </View>
          ) : null}

          <View style={styles.journey}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{pet.name}’s passport</Text>
            {passport ? (
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>
                {passport.stamps.filter((x) => x.earned).length === 0
                  ? 'Stamps appear here as real milestones happen, like a first visit report or a finished lesson.'
                  : `${passport.stamps.filter((x) => x.earned).length} of ${passport.stamps.length} stamps earned: ${passport.stamps.filter((x) => x.earned).slice(0, 3).map((x) => x.title).join(', ')}`}
              </Text>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Pressable accessibilityRole="link" accessibilityLabel={`Open ${pet.name}’s passport stamps`} onPress={() => go(`/passport?pet=${pet.id}`)} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.coral }}>See stamps</Text>
              </Pressable>
              {quiet || (passport && passport.recap.visits === 0) ? null : (
                <Pressable accessibilityRole="link" accessibilityLabel={`Play ${pet.name}’s monthly recap`} onPress={() => go('/recap')} style={{ minHeight: 44, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.coral }}>Monthly recap</Text>
                </Pressable>
              )}
            </View>
          </View>

          <PetIdCard petId={pet.id} image={pet.image} breed={pet.breed} />
          <GuidanceSections petId={pet.id} petName={pet.name} />

          <View accessibilityRole="tablist" style={styles.tabs}>
            {(['timeline', 'about'] as const).map((t) => {
              const on = tab === t;
              return (
                <Pressable
                  key={t}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTab(t)}
                  style={[styles.tab, on ? styles.tabOn : null]}
                >
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: on ? colors.charcoal : colors.text3 }}>
                    {t === 'timeline' ? 'Timeline' : `About ${pet.name}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {tab === 'timeline' ? (
            <View style={{ paddingLeft: 28, gap: 14 }}>
              <View style={styles.rail} />
              {timeline.map((e, i) => (
                <Animated.View key={e.id} entering={FadeInDown.springify().damping(10).stiffness(170).delay(200 + i * 35)}>
                  <View style={[styles.railDot, { backgroundColor: TONE[e.tone].dot }]} />
                  <View style={styles.eventCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 0.7, textTransform: 'uppercase', color: TONE[e.tone].text }}>{e.tag}</Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{e.date}</Text>
                    </View>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{e.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>{e.note}</Text>
                  </View>
                </Animated.View>
              ))}
            </View>
          ) : (
            <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={{ gap: 14 }}>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Temperament</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {profile.temperament.length === 0 ? (
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>Personality to come</Text>
                  ) : (
                    profile.temperament.map((t) => (
                      <Badge key={t.label} label={t.label} tone={t.tone === 'gold' ? 'gold' : 'sage'} />
                    ))
                  )}
                </View>
              </View>
              <View style={[styles.box, { gap: 8 }]}>
                <Text style={styles.boxTitle}>Notes for your Care Pro</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 }}>{profile.careNotes}</Text>
              </View>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Household</Text>
                {profile.household.map((h) => (
                  <View key={h.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>{h.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>{h.role}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          )}

          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(500)} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <LinkCard title="Health & records" sub="" onPress={() => go(healthHref(pet.id))} />
              <LinkCard title="Pet resume" sub="" onPress={() => go(`/pets/${pet.id}/resume`)} />
              <LinkCard title="Farewell care" sub="" onPress={() => go(`/pets/${pet.id}/farewell`)} />
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

function LinkCard({ title, onPress }: { title: string; sub?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={title} onPress={onPress} style={styles.linkCard}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  hero: { height: 300, overflow: 'hidden' },
  addPet: { position: 'absolute', right: 16, top: 52, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.overlay, justifyContent: 'center' },
  sheet: { marginTop: -36, backgroundColor: colors.cream, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40, gap: 20 },
  stageChip: { backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  journey: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 18, gap: 14, ...cardEdge },
  node: { width: 28, height: 28, borderRadius: 14 },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 16, padding: 4 },
  tab: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.card },
  rail: { position: 'absolute', left: 9, top: 8, bottom: 8, width: 2, backgroundColor: colors.border },
  railDot: { position: 'absolute', left: -26, top: 18, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: colors.cream, zIndex: 1 },
  eventCard: { backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, gap: 4, ...cardEdge },
  box: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 10, ...cardEdge },
  boxTitle: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  linkCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, gap: 4, minHeight: 44, ...cardEdge },
});
