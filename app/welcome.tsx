import React, { useEffect, useState } from 'react';
import { ReferralField } from '../src/components/partners/ReferralField';
import { Pip } from '../src/components/pip/Pip';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { Button } from '../src/components/Button';
import { Chip } from '../src/components/Chip';
import { CheckIcon, PawIcon, PinIcon, PlayIcon } from '../src/components/Icons';
import { StampBadge } from '../src/components/StampBadge';
import { api } from '../src/data/api';
import { petImages } from '../src/data/images';
import { CoverageResult, LifeStage, Species, StarterPlanItem } from '../src/data/types';
import { startTour } from '../src/data/demoActions';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, type, cardEdge } from '../src/theme';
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
    <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(150)} style={[styles.copy, compact ? { paddingTop: 16, gap: 8 } : null]}>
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
    <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(300)} style={styles.timeline}>
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, fill]} />
      </View>
      <View style={{ flexDirection: 'row' }}>
        {labels.map((l, i) => (
          <Animated.Text
            key={l}
            entering={FadeInDown.springify().damping(10).stiffness(170).delay(700 + i * 500)}
            style={[styles.stageLbl, i === 3 ? { color: colors.text3 } : null]}
          >
            {l}
          </Animated.Text>
        ))}
      </View>
    </Animated.View>
  );
}

function PulsePlay() {
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    p.value = withRepeat(withSequence(withTiming(1, { duration: 1600 }), withTiming(0, { duration: 0 })), -1);
  }, [reduce, p]);
  const ring = useAnimatedStyle(() => ({ opacity: 0.45 * (1 - p.value), transform: [{ scale: 1 + 0.7 * p.value }] }));
  return (
    <View style={styles.playBox}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 12, backgroundColor: colors.coralFill }, ring]} />
      <PlayIcon size={18} />
    </View>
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
  const [plan, setPlan] = useState<StarterPlanItem[]>([]);
  const displayName = name.trim() || 'Your pet';
  const previewImg = kind === 'dog' ? 'bella' : 'milo';

  useEffect(() => {
    if (step === 5) api.getStarterPlan(kind, stage).then(setPlan);
  }, [step, kind, stage]);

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
            <View style={{ position: 'absolute', right: 16, bottom: 16 }}><Pip state="wave" size={84} /></View>
          </Hero>
          <Copy eyebrow="One subscription · One caring team" title="Everything your pet needs." body="Yard care, litter care, grooming, home vet visits and training, coordinated by one team you can actually reach." />
        </View>
      )}
      {step === 1 && (
        <View style={styles.fill}>
          <Hero img="milo" alt="Tabby cat relaxing on a sofa"><TimelineCard /></Hero>
          <Copy eyebrow="Whole-life care" title="From first walk to forever." body="Every visit, record and milestone lives on one timeline. Care adapts as your pet grows, and we stay with you at the end." />
        </View>
      )}
      {step === 2 && (
        <View style={styles.fill}>
          <Hero img="rosie" alt="Corgi puppy looking up attentively">
            <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(350)} style={styles.lessonChip}>
              <PulsePlay />
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>Teach “Sit”</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Animated lesson · 3 min</Text>
              </View>
            </Animated.View>
          </Hero>
          <Copy eyebrow="Learn together" title="We guide you, step by step." body="Short animated lessons show exactly how to train and care for your pet, with gentle help when it isn’t working yet." />
        </View>
      )}

      {step === 3 && (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 20, paddingHorizontal: 28, paddingBottom: 32, gap: 20 }}>
          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={{ gap: 20 }}>
            <View style={styles.pinBox}><PinIcon /></View>
            <Text accessibilityRole="header" style={[styles.h1, { fontSize: 26, lineHeight: 31 }]}>Do we care for pets near you?</Text>
            <Text style={styles.p}>Enter your ZIP code to check coverage.</Text>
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
              <Text style={styles.hint}>Try 78704, 78701 or 78745. Coverage shown is demonstration data.</Text>
            </View>
            {coverage?.covered && (
              <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={{ gap: 16 }}>
                <View style={styles.okCard} accessibilityLiveRegion="polite">
                  <View style={styles.okDot}><CheckIcon size={18} color={colors.onFill} /></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.charcoal }}>Great news, we’re in {coverage.city}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>All six services available in your area.</Text>
                  </View>
                </View>
                <ReferralField />
                <Button label="Tell us about your pet" onPress={() => setStep(4)} />
              </Animated.View>
            )}
            {coverage && !coverage.covered && (
              <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.noCard} accessibilityLiveRegion="polite">
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, color: colors.charcoal }}>We’re not in your area yet</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text3 }}>
                  Join the waitlist and we’ll tell you the day we arrive. Meanwhile, every training lesson is free to explore.
                </Text>
                <Button label="Join the waitlist" variant="outline" height={48} fontSize={16} />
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
            <Text style={styles.passportTag}>PASSPORT</Text>
          </View>
          <Button label={`Build ${displayName}’s plan`} onPress={() => setStep(5)} />
        </ScrollView>
      )}

      {step === 5 && (
        <ScrollView contentContainerStyle={{ paddingTop: top + 12, paddingHorizontal: 24, paddingBottom: 32, gap: 14, flexGrow: 1 }}>
          <View style={styles.progress}><View style={[styles.progressFill, { width: '100%' }]} /></View>
          <View style={styles.avatarBox}>
            <Image source={petImages[previewImg]} style={styles.avatar} accessibilityLabel="" />
          </View>
          <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(200)} accessibilityRole="header" style={[styles.h1, { fontSize: 22, textAlign: 'center', lineHeight: 28 }]}>
            {displayName}’s starter plan is ready
          </Animated.Text>
          {plan.map((p, i) => (
            <Animated.View key={p.title} entering={FadeInDown.springify().damping(10).stiffness(170).delay(400 + i * 200)} style={styles.planItem}>
              <View style={styles.planCheck}><CheckIcon size={16} color={colors.sageDark} /></View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{p.title}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{p.note}</Text>
              </View>
            </Animated.View>
          ))}
          <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(1100)} style={styles.stampCard}>
            <StampBadge text="HELLO" delay={1300} />
            <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.goldDark }}>
              First passport stamp earned: welcome to PawKeep, {displayName}.
            </Text>
          </Animated.View>
          <View style={{ marginTop: 'auto' }}>
            <Button label="Save plan and create account" onPress={() => go('/sign-in')} />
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
  playBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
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
  species: { flex: 1, height: 150, borderRadius: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 10 },
  speciesImg: { width: 84, height: 84, borderRadius: 42 },
  nameInput: { height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 18, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.charcoal },
  preview: { marginTop: 'auto', flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.inverse, borderRadius: 22, padding: 14 },
  passportTag: { position: 'absolute', right: 14, top: 14, fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.pink },
  avatarBox: { alignSelf: 'center', width: 120, height: 120, marginTop: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 60, borderWidth: 3, borderStyle: 'dashed', borderColor: colors.pink },
  avatar: { width: 100, height: 100, borderRadius: 50 },
  planItem: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14 },
  planCheck: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center' },
  stampCard: { backgroundColor: colors.goldTint, borderRadius: 18, paddingVertical: 12, paddingHorizontal: 14, flexDirection: 'row', gap: 10, alignItems: 'center' },
});
