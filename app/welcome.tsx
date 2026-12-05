import React, { useEffect, useState } from 'react';
import { ReferralField } from '../src/components/partners/ReferralField';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../src/components/Button';
import { Chip } from '../src/components/Chip';
import { CheckIcon, PawIcon, PinIcon } from '../src/components/Icons';
import { usd } from '../src/data/booking';
import { fromPrice } from '../src/pricing/services';
import { api } from '../src/data/api';
import { petImages } from '../src/data/images';
import { CoverageResult, LifeStage, Species } from '../src/data/types';
import { startTour } from '../src/data/demoActions';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, cardEdge } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';

const STAGES: [LifeStage, string][] = [['young', 'New pet'], ['adult', 'Adult'], ['senior', 'Senior']];

function Hero({ img, alt, children }: { img: 'bella' | 'milo' | 'rosie'; alt: string; children?: React.ReactNode }) {
  const reduce = useReduceMotion();
  const { height } = useWindowDimensions();
  const s = useSharedValue(reduce ? 1 : 1.12);
  useEffect(() => {
    s.value = reduce ? 1 : withTiming(1, { duration: 6000, easing: Easing.out(Easing.quad) });
  }, [reduce, s]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <View style={[styles.hero, { height: Math.max(170, Math.min(470, height - 374)) }]}>
      <Animated.View style={[StyleSheet.absoluteFill, st]}>
        <Image source={petImages[img]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={alt} />
      </Animated.View>
      {children}
    </View>
  );
}

function Copy({ eyebrow, title, body }: { eyebrow: string; title: string; body: string }) {
  const { height } = useWindowDimensions();
  const compact = height < 700;
  return (
    <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170).delay(150)} style={[styles.copy, compact ? { paddingTop: 16, gap: 8 } : null]}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text accessibilityRole="header" style={[styles.h1, compact ? { fontSize: 22, lineHeight: 27 } : null]}>{title}</Text>
      <Text style={[styles.p, compact ? { fontSize: 15, lineHeight: 20 } : null]}>{body}</Text>
    </Animated.View>
  );
}

function TimelineCard() {
  const reduce = useReduceMotion();
  const w = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    w.value = reduce ? 1 : withDelay(600, withTiming(1, { duration: 2400, easing: Easing.out(Easing.exp) }));
  }, [reduce, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  const labels = ['New pet', 'Adult', 'Senior', 'Farewell'];
  return (
    <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170).delay(300)} style={styles.timeline}>
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, fill]} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {labels.map((l, i) => (
          <Animated.Text
            key={l}
            entering={FadeInDown.springify().damping(14).stiffness(170).delay(700 + i * 500)}
            style={[styles.stageLbl, i === 3 ? { color: colors.text3 } : null]}
          >
            {l}
          </Animated.Text>
        ))}
      </View>
    </Animated.View>
  );
}

/** The free care plan a new owner gets on day one: what is due and when. Reminders only; no visit is booked. */
type CareItem = { title: string; note: string };
function firstYearPlan(kind: Species, stage: LifeStage): CareItem[] {
  const dog = kind === 'dog';
  const parasites = { title: dog ? 'Flea, tick and heartworm' : 'Flea and parasite prevention', note: 'Monthly reminder' };
  if (stage === 'young') return [
    { title: dog ? 'Puppy vaccine schedule' : 'Kitten vaccine schedule', note: 'Boosters every 3–4 weeks until 16 weeks' },
    { title: 'First vet check', note: 'Within the first two weeks home' },
    parasites,
    { title: dog ? 'Puppy basics' : 'Kitten basics', note: 'Short lessons, free' },
  ];
  if (stage === 'senior') return [
    { title: 'Check-up twice a year', note: 'We remind you a month ahead' },
    { title: 'Weight and mobility log', note: 'Spot changes early' },
    parasites,
    { title: 'Medicine reminders', note: 'Add any daily medicine' },
  ];
  return [
    { title: 'Yearly check-up', note: 'We remind you a month ahead' },
    { title: 'Vaccines', note: 'Upload records once, we track the dates' },
    parasites,
    { title: 'Dental check', note: 'Once a year' },
  ];
}

function VisitChip() {
  return (
    <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170).delay(350)} style={styles.lessonChip}>
      <View style={styles.playBox}><CheckIcon size={18} color={colors.onFill} /></View>
      <View style={{ gap: 2 }}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>Yard care · done 10:42</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Gate closed · 3 photos · verified pro</Text>
      </View>
    </Animated.View>
  );
}

export default function Welcome() {
  const top = useTopPad();
  const [step, setStep] = useState(0);
  const [zip, setZip] = useState('78704');
  const [coverage, setCoverage] = useState<CoverageResult | null>(null);
  const [kind, setKind] = useState<Species>('dog');
  const [name, setName] = useState('Bella');
  const [stage, setStage] = useState<LifeStage>('young');
  const displayName = name.trim() || 'Your pet';
  const previewImg = kind === 'dog' ? 'bella' : 'milo';

  const plan = firstYearPlan(kind, stage);
  const memberFrom = fromPrice(kind === 'dog' ? 'yard' : 'litter');

  const inStory = step < 3;

  const pickKind = (k: Species) => {
    setKind(k);
    if (name === 'Bella' || name === 'Milo') setName(k === 'dog' ? 'Bella' : 'Milo');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      {step === 0 && (
        <View style={styles.fill}>
          <Hero img="bella" alt="Golden retriever puppy running across a sunny lawn">
            <View style={[styles.logo, { top: 56 }]}>
              <PawIcon size={20} />
              <Text style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>PawKeep</Text>
            </View>
          </Hero>
          <Copy eyebrow="Free for every pet owner" title="Your pet’s whole life, in one app." body="Records, vaccines and reminders in one calm place, from the day they come home to the very end." />
        </View>
      )}
      {step === 1 && (
        <View style={styles.fill}>
          <Hero img="milo" alt="Tabby cat relaxing on a sofa"><TimelineCard /></Hero>
          <Copy eyebrow="Always know what’s due" title="Nothing slips through." body="Vaccines, medicine, check-ups and grooming on one timeline. We remind you before anything is late." />
        </View>
      )}
      {step === 2 && (
        <View style={styles.fill}>
          <Hero img="rosie" alt="Corgi puppy looking up in a clean backyard">
            <VisitChip />
          </Hero>
          <Copy eyebrow="PawKeep Members" title="Trusted help, at your door." body="Where we operate, one tap brings a vetted scooper, groomer or trainer to your door at member prices. Home vet visits come from independent licensed veterinarians." />
        </View>
      )}

      {step === 3 && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 20, paddingHorizontal: 28, paddingBottom: 32, gap: 20 }}>
          <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170)} style={{ gap: 20 }}>
            <View style={styles.pinBox}><PinIcon /></View>
            <Text accessibilityRole="header" style={[styles.h1, { fontSize: 26, lineHeight: 31 }]}>Where do you live?</Text>
            <Text style={styles.p}>The app works everywhere in the US. Your ZIP tells us whether member visits are available near you too.</Text>
            <View style={{ gap: 8 }}>
              <Text style={styles.label}>ZIP code</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <TextInput
                  accessibilityLabel="ZIP code"
                  value={zip}
                  onChangeText={(t) => { setZip(t.replace(/\D/g, '').slice(0, 5)); setCoverage(null); }}
                  keyboardType="number-pad"
                  maxLength={5}
                  style={styles.zip}
                />
                <Button label="Check" variant="dark" height={56} fontSize={16} radius={16} onPress={async () => setCoverage(await api.checkCoverage(zip))} />
              </View>
              <Text style={styles.hint}>Try 78704 (visits available) or 10001 (app only). Demonstration data.</Text>
            </View>
            {coverage?.covered && (
              <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170)} style={{ gap: 16 }}>
                <View style={styles.okCard} accessibilityLiveRegion="polite">
                  <View style={styles.okDot}><CheckIcon size={18} color={colors.onFill} /></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.charcoal }}>Member visits are available in {coverage.city}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>Scooping, grooming, training and home vet visits, whenever you want them.</Text>
                  </View>
                </View>
                <ReferralField />
                <Button label="Tell us about your pet" onPress={() => setStep(4)} />
              </Animated.View>
            )}
            {coverage && !coverage.covered && (
              <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170)} style={styles.noCard} accessibilityLiveRegion="polite">
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.charcoal }}>Visits aren’t in your area yet</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text3 }}>
                  Everything else works today: records, reminders and lessons. We’ll tell you the day visits arrive.
                </Text>
                <Button label="Continue with the free app" height={48} fontSize={16} onPress={() => setStep(4)} />
                <Button label="Notify me when visits arrive" variant="outline" height={48} fontSize={16} />
              </Animated.View>
            )}
          </Animated.View>
        </ScrollView>
      )}

      {step === 4 && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 24, paddingBottom: 32, gap: 16, flexGrow: 1 }}>
          <View style={styles.progress}><View style={[styles.progressFill, { width: '66%' }]} /></View>
          <Text accessibilityRole="header" style={[styles.h1, { fontSize: 24 }]}>Who are we caring for?</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(['dog', 'cat'] as Species[]).map((k) => {
              const on = kind === k;
              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={k === 'dog' ? 'Dog' : 'Cat'}
                  onPress={() => pickKind(k)}
                  style={[styles.species, { borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.card : colors.surface, transform: [{ scale: on ? 1.03 : 0.97 }] }]}
                >
                  <Image source={petImages[k === 'dog' ? 'bella' : 'milo']} style={[styles.speciesImg, on ? null : { opacity: 0.45 }]} accessibilityLabel="" />
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{k === 'dog' ? 'Dog' : 'Cat'}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={styles.label}>Their name</Text>
          <TextInput accessibilityLabel="Their name" value={name} onChangeText={(t) => setName(t.slice(0, 14))} maxLength={14} style={styles.nameInput} />
          <Text style={styles.label}>Life stage</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {STAGES.map(([id, label]) => (
              <Chip key={id} label={label} square flex height={46} selected={stage === id} onPress={() => setStage(id)} />
            ))}
          </View>
          <View style={styles.preview}>
            <Image source={petImages[previewImg]} style={{ width: 56, height: 56, borderRadius: 16 }} accessibilityLabel="" />
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.onFill }}>{displayName}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>
                {kind === 'dog' ? 'Dog' : 'Cat'} · {STAGES.find(([id]) => id === stage)?.[1]}
              </Text>
            </View>
          </View>
          <Button label={`Set up ${displayName}’s care plan`} onPress={() => setStep(5)} />
        </ScrollView>
      )}

      {step === 5 && (
        <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 24, paddingBottom: 32, gap: 14, flexGrow: 1 }}>
          <View style={styles.progress}><View style={[styles.progressFill, { width: '100%' }]} /></View>
          <View style={styles.avatarBox}>
            <Image source={petImages[previewImg]} style={styles.avatar} accessibilityLabel="" />
          </View>
          <Animated.Text entering={FadeInDown.springify().damping(14).stiffness(170).delay(150)} accessibilityRole="header" style={[styles.h1, { fontSize: 22, textAlign: 'center', lineHeight: 28 }]}>
            {displayName}’s care plan is ready
          </Animated.Text>
          <Text style={[styles.hint, { textAlign: 'center', marginTop: -6 }]}>Free · reminders are on · edit any time</Text>
          <View style={styles.planList}>
            {plan.map((p, i) => (
              <Animated.View key={p.title} entering={FadeInDown.springify().damping(14).stiffness(170).delay(300 + i * 120)} style={[styles.planItem, i > 0 ? styles.planDivider : null]}>
                <View style={styles.planCheck}><CheckIcon size={16} color={colors.sageDark} /></View>
                <View style={{ flex: 1, gap: 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{p.title}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{p.note}</Text>
                </View>
              </Animated.View>
            ))}
          </View>
          {coverage?.covered ? (
            <Animated.View entering={FadeInDown.springify().damping(14).stiffness(170).delay(900)} style={styles.memberCard}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Optional: PawKeep Weekly</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>
                A {kind === 'dog' ? 'yard' : 'litter'} visit every week, a health note each time, and member prices on grooming and home vet visits. From {usd(memberFrom)}/mo (demo pricing). Add it later from Home.
              </Text>
            </Animated.View>
          ) : null}
          <View style={{ marginTop: 'auto' }}>
            <Button label="Create my free account" onPress={() => go('/sign-in')} />
          </View>
        </ScrollView>
      )}

      {inStory && (
        <View style={styles.storyNav}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityLabel={`Slide ${step + 1} of 3`}>
            {[0, 1, 2].map((i) => (
              <View key={i} style={{ height: 8, borderRadius: 8, width: i === step ? 28 : 8, backgroundColor: i === step ? colors.coralFill : colors.borderStrong }} />
            ))}
          </View>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Button label="Skip" variant="ghost" fontSize={16} onPress={() => setStep(3)} />
            <Button label={step === 2 ? 'Get started' : 'Next'} flex onPress={() => setStep(step + 1)} />
          </View>
          <Button label="Take the tour" variant="outline" height={48} fontSize={15} onPress={startTour} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  fill: { flex: 1 },
  hero: { height: 470, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden' },
  logo: { position: 'absolute', left: 20, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.overlay, borderRadius: 999, paddingVertical: 8, paddingLeft: 10, paddingRight: 14 },
  copy: { paddingHorizontal: 28, paddingTop: 28, gap: 12 },
  eyebrow: { fontFamily: fonts.bodyBold, fontSize: 13, letterSpacing: 1.4, textTransform: 'uppercase', color: colors.coral },
  h1: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 33, color: colors.charcoal },
  p: { fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text3 },
  timeline: { position: 'absolute', left: 20, right: 20, bottom: 20, backgroundColor: colors.overlay, borderRadius: 20, padding: 16 },
  track: { height: 4, backgroundColor: colors.border, borderRadius: 4, marginHorizontal: 8, marginTop: 6, marginBottom: 14 },
  trackFill: { height: 4, backgroundColor: colors.coralFill, borderRadius: 4 },
  stageLbl: { flex: 1, textAlign: 'center', fontFamily: fonts.bodyBold, fontSize: 13, color: colors.charcoal },
  lessonChip: { position: 'absolute', left: 20, bottom: 20, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.overlay, borderRadius: 18, paddingVertical: 12, paddingLeft: 12, paddingRight: 16 },
  playBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center' },
  storyNav: { position: 'absolute', left: 28, right: 28, bottom: 24, gap: 12 },
  pinBox: { width: 56, height: 56, borderRadius: 18, backgroundColor: colors.pinkTint, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  hint: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  zip: { flex: 1, minWidth: 0, height: 56, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 18, fontFamily: fonts.bodyBold, fontSize: 18, letterSpacing: 1.4, color: colors.charcoal },
  okCard: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: colors.sageLight, borderRadius: 18, padding: 16 },
  okDot: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  noCard: { gap: 14, backgroundColor: colors.card, borderRadius: 18, padding: 18, ...cardEdge },
  progress: { height: 8, borderRadius: 8, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 8, backgroundColor: colors.coralFill },
  species: { flex: 1, height: 150, borderRadius: 22, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10 },
  speciesImg: { width: 84, height: 84, borderRadius: 42 },
  nameInput: { height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 18, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.charcoal },
  preview: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.inverse, borderRadius: 22, padding: 14 },
  avatarBox: { alignSelf: 'center', width: 112, height: 112, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 104, height: 104, borderRadius: 52 },
  planList: { backgroundColor: colors.card, borderRadius: 20, ...cardEdge },
  planItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14 },
  planDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  planCheck: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  memberCard: { backgroundColor: colors.surface, borderRadius: 18, padding: 16, gap: 6 },
});
