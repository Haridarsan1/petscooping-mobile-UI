import React, { useEffect, useState } from 'react';
import { ScreenSkeleton } from './ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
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
import { go } from '../nav';
import { colors, fonts, radius, type } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

const TONE: Record<TimelineEvent['tone'], { text: string; dot: string }> = {
  coral: { text: colors.coral, dot: colors.coral },
  gold: { text: colors.goldDark, dot: colors.gold },
  sage: { text: colors.sageDark, dot: colors.sage },
  neutral: { text: colors.text3, dot: colors.borderStrong },
};

const STAGES = ['young', 'adult', 'senior'] as const;

type Props = { petId: string; showBack?: boolean };

/** Pet profile body, used by the Pets tab (first pet) and /pets/[id]. */
export function PetProfileView({ petId, showBack = true }: Props) {
  const reduce = useReduceMotion();
  const profile = useApi<PetProfile | null>(() => api.getPetProfile(petId), [petId]);
  const [tab, setTab] = useState<'timeline' | 'about'>('timeline');
  const live = useTimeline();
  const { pets: farewellPets } = farewellStore.use();
  const zoom = useSharedValue(reduce ? 1 : 1.12);
  useEffect(() => {
    zoom.value = reduce ? 1 : withTiming(1, { duration: 5000, easing: Easing.out(Easing.quad) });
  }, [reduce, zoom]);
  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));

  if (profile === undefined) return <ScreenSkeleton variant="detail" />;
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
  const extra: TimelineEvent[] = live.filter((e) => e.petId === pet.id).map((e) => ({ id: e.id, tag: TAGS[e.kind] ?? 'Update', tone: e.kind === 'health' || e.kind === 'visit' ? 'sage' : e.kind === 'weather' ? 'gold' : 'neutral', date: e.at.replace('Fri, Nov 27 · ', 'Today · '), title: e.text, note: e.actor }));
  const timeline = [...extra, ...profile.timeline];
  const weights = WEIGHT_HISTORY[pet.id];
  const milestone = MILESTONES[pet.id];
  const stageIdx = STAGES.indexOf(pet.stage);
  const progress = ['18%', '50%', '82%'][stageIdx];

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]}>
            <Image source={petImages[pet.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`${pet.name}, ${pet.breed}`} />
          </Animated.View>
          {showBack ? <BackButton translucent fallback="/" style={{ position: 'absolute', left: 16, top: 52 }} /> : null}
          <Pressable accessibilityRole="button" onPress={() => go('/pets/new')} style={styles.addPet}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.charcoal }}>+ Add pet</Text>
          </Pressable>
        </View>

        <View style={styles.sheet}>
          <Animated.View entering={FadeInDown.duration(500)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ gap: 4, flex: 1 }}>
              <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{pet.name}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{profile.subtitle}</Text>
            </View>
            <Animated.View entering={ZoomIn.duration(500).delay(300)} style={styles.stageChip}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.goldDark }}>{STAGE_LABEL[pet.stage]} stage</Text>
            </Animated.View>
          </Animated.View>

          <Animated.View entering={FadeInDown.duration(500).delay(80)} style={styles.journey}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{pet.name}’s life journey</Text>
            <View style={{ height: 54 }}>
              <View style={{ position: 'absolute', left: 14, right: 14, top: 13, height: 3, borderRadius: 3, backgroundColor: colors.border }} />
              <View style={{ position: 'absolute', left: 14, top: 13, width: progress as `${number}%`, height: 3, borderRadius: 3, backgroundColor: colors.coralFill }} />
              <View style={{ ...StyleSheet.absoluteFill, flexDirection: 'row' }}>
                {(['young', 'adult', 'senior', 'farewell'] as const).map((s, i) => {
                  const current = s === pet.stage;
                  const done = s !== 'farewell' && STAGES.indexOf(s) < stageIdx;
                  return (
                    <View key={s} style={{ flex: 1, gap: 8, alignItems: i === 0 ? 'flex-start' : i === 3 ? 'flex-end' : 'center' }}>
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
                      <Text style={{ fontFamily: current ? fonts.bodyXBold : fonts.bodySemi, fontSize: 12, color: current ? colors.charcoal : colors.text3 }}>
                        {s === 'farewell' ? 'Farewell' : STAGE_LABEL[s]}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19.5, color: colors.text2 }}>{profile.stageNote}</Text>
          </Animated.View>

          {weights ? (
            <View style={styles.journey} accessible={false}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Weight (lbs) · demo history</Text>
              <LineChart label={`${pet.name}'s weight in pounds`} data={weights.map((w) => ({ label: w.label, value: w.lbs }))} width={300} height={140} color={colors.coral} />
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Latest: {weights[weights.length - 1].lbs} lbs. Your independent licensed veterinarian guides what is healthy for {pet.name}.</Text>
            </View>
          ) : null}

          {milestone && !quiet ? (
            <View style={[styles.journey, { backgroundColor: colors.goldTint }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark }}>{milestone.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.goldDark }}>{milestone.body}</Text>
            </View>
          ) : null}

          {pet.stage === 'senior' ? (
            <View style={[styles.journey, { backgroundColor: colors.sageLight }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>Weekly check-in</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.sageDark }}>A minute to tell your care team how {pet.name} is doing.</Text>
              <Pressable accessibilityRole="link" accessibilityLabel="Start the weekly check-in" onPress={() => go('/wellness')} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13.5, color: colors.sageDark }}>Start check-in</Text>
              </Pressable>
              <Pressable accessibilityRole="link" accessibilityLabel="When you’re ready, we’re here. Farewell care." onPress={() => go('/pets/pepper/farewell')} style={{ minHeight: 44, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sageDark }}>When you’re ready, we’re here.</Text>
              </Pressable>
            </View>
          ) : null}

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
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: on ? colors.charcoal : colors.text3 }}>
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
                <Animated.View key={e.id} entering={FadeInDown.duration(500).delay(200 + i * 90)}>
                  <View style={[styles.railDot, { backgroundColor: TONE[e.tone].dot }]} />
                  <View style={styles.eventCard}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 0.7, textTransform: 'uppercase', color: TONE[e.tone].text }}>{e.tag}</Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{e.date}</Text>
                    </View>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{e.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{e.note}</Text>
                  </View>
                </Animated.View>
              ))}
            </View>
          ) : (
            <Animated.View entering={FadeInDown.duration(400)} style={{ gap: 14 }}>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Temperament</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {profile.temperament.length === 0 ? (
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>Personality to come</Text>
                  ) : (
                    profile.temperament.map((t) => (
                      <View key={t.label} style={{ backgroundColor: t.tone === 'gold' ? colors.goldTint : colors.sageLight, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
                        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: t.tone === 'gold' ? colors.goldDark : colors.sageDark }}>{t.label}</Text>
                      </View>
                    ))
                  )}
                </View>
              </View>
              <View style={[styles.box, { gap: 8 }]}>
                <Text style={styles.boxTitle}>Notes for your Care Pro</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>{profile.careNotes}</Text>
              </View>
              <View style={styles.box}>
                <Text style={styles.boxTitle}>Household</Text>
                {profile.household.map((h) => (
                  <View key={h.name} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.charcoal }}>{h.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{h.role}</Text>
                  </View>
                ))}
              </View>
            </Animated.View>
          )}

          <Animated.View entering={FadeInDown.duration(500).delay(500)} style={{ gap: 10 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>Care for every stage</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <LinkCard title="Health wallet" sub="Vaccines, medicines, records" onPress={() => go('/health')} />
              <LinkCard title="Farewell care" sub="Support when the time comes" onPress={() => go(`/pets/${pet.id}/farewell`)} />
            </View>
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

function LinkCard({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${title}. ${sub}`} onPress={onPress} style={styles.linkCard}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{title}</Text>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  hero: { height: 300, overflow: 'hidden' },
  addPet: { position: 'absolute', right: 16, top: 52, minHeight: 44, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.overlay, justifyContent: 'center' },
  sheet: { marginTop: -36, backgroundColor: colors.cream, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40, gap: 20 },
  stageChip: { backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  journey: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 18, gap: 14 },
  node: { width: 28, height: 28, borderRadius: 14 },
  tabs: { flexDirection: 'row', backgroundColor: colors.surface, borderRadius: 16, padding: 4 },
  tab: { flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: colors.card },
  rail: { position: 'absolute', left: 9, top: 8, bottom: 8, width: 2, backgroundColor: colors.border },
  railDot: { position: 'absolute', left: -26, top: 18, width: 16, height: 16, borderRadius: 8, borderWidth: 3, borderColor: colors.cream, zIndex: 1 },
  eventCard: { backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  box: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 10 },
  boxTitle: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  linkCard: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, gap: 4, minHeight: 44 },
});
