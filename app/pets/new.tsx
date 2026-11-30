import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, {
  FadeInDown,
  SlideInRight,
  SlideInLeft,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { ChevronLeft, ChevronRight } from '../../src/components/Icons';
import { api } from '../../src/data/api';
import { petImages } from '../../src/data/images';
import { DEMO_TODAY, STAGE_LABEL, ageText, lifeStage, monthsSince } from '../../src/data/petUtils';
import { planStore } from '../../src/data/planStore';
import { Pet, Species } from '../../src/data/types';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

type Photo = 'rosie' | 'scout' | 'pepper';
const ROLL: [Photo, string][] = [['rosie', 'Corgi photo'], ['scout', 'Australian shepherd photo'], ['pepper', 'Beagle photo']];
const BREEDS: Record<Species, string[]> = {
  dog: ['Mixed breed', 'Labrador Retriever', 'Golden Retriever', 'French Bulldog', 'German Shepherd', 'Poodle', 'Pembroke Welsh Corgi', 'Australian Shepherd', 'Beagle'],
  cat: ['Domestic Shorthair', 'Domestic Longhair', 'Maine Coon', 'Ragdoll', 'Siamese', 'Mixed breed'],
};
const TRAITS = ['Friendly with people', 'Shy with strangers', 'Escape artist', 'Food motivated', 'Nervous with dryers', 'Reactive to other dogs', 'Loves water', 'Jumps when excited'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function AddPet() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Species>('dog');
  const [breedQ, setBreedQ] = useState('');
  const [breed, setBreed] = useState<string | null>(null);
  const [year, setYear] = useState(2023);
  const [month, setMonth] = useState(5);
  const [weight, setWeight] = useState(26);
  const [traits, setTraits] = useState<string[]>([]);
  const [saved, setSaved] = useState<Pet | null>(null);

  const shownName = name.trim() || 'your pet';
  const months = monthsSince(year, month);
  const stage = lifeStage(months, kind);
  const futureDate = year > DEMO_TODAY.year || (year === DEMO_TODAY.year && month > DEMO_TODAY.month);

  const blocked = (step === 0 && (!photo || !name.trim())) || (step === 1 && !breed) || (step === 2 && futureDate);
  const goTo = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };

  const shownBreeds = useMemo(() => {
    const q = breedQ.trim().toLowerCase();
    return BREEDS[kind].filter((b) => !q || b.toLowerCase().includes(q)).slice(0, 8);
  }, [kind, breedQ]);

  const finish = async () => {
    if (!photo || !breed) return;
    const pet = await api.addPet({ name: name.trim(), species: kind, breed, image: photo, birthYear: year, birthMonth: month, weightLbs: weight, traits });
    const p = planStore.get();
    planStore.set(kind === 'dog' ? { dogs: Math.min(4, p.dogs + 1) } : { cats: Math.min(4, p.cats + 1) });
    setSaved(pet);
  };

  const toggleTrait = (t: string) => setTraits((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t]));
  const enter = reduce ? undefined : dir === 1 ? SlideInRight.duration(450) : SlideInLeft.duration(450);

  if (saved) {
    return (
      <PassportDone
        pet={saved}
        photo={photo!}
        months={months}
        weight={weight}
        traits={traits}
        stage={stage}
        reduce={reduce}
        top={top}
      />
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        {step === 0 ? <BackButton variant="close" fallback="/pets" /> : <BackButton onPress={() => goTo(step - 1)} />}
        <View style={styles.progress}>
          <View style={[styles.progressFill, { width: `${(step + 1) * 25}%` }]} />
        </View>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{step + 1}/4</Text>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        style={{ marginTop: top + 60 }}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 130 }}
      >
        <Animated.View key={step} entering={enter} style={{ gap: 12 }}>
          {step === 0 && (
            <>
              <Text accessibilityRole="header" style={[type.h1]}>Say hello to your new pet</Text>
              <View style={styles.photoBox}>
                {photo ? <CroppedPhoto key={photo} image={photo} reduce={reduce} /> : (
                  <View style={styles.noPhoto}>
                    <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={colors.text3} strokeWidth={1.8}>
                      <Rect x={3} y={7} width={18} height={13} rx={3} />
                      <Circle cx={12} cy={13.5} r={3.5} />
                      <Path d="M9 7l1.5-3h3L15 7" />
                    </Svg>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>Add a photo</Text>
                  </View>
                )}
              </View>
              <Text style={styles.label}>From your photos</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {ROLL.map(([id, aria]) => (
                  <Pressable
                    key={id}
                    accessibilityRole="button"
                    accessibilityLabel={aria}
                    accessibilityState={{ selected: photo === id }}
                    onPress={() => setPhoto(id)}
                    style={[styles.roll, { borderColor: photo === id ? colors.coral : 'transparent' }]}
                  >
                    <Image source={petImages[id]} style={{ flex: 1, borderRadius: 12 }} contentFit="cover" accessibilityLabel="" />
                  </Pressable>
                ))}
              </View>
              <Text style={styles.label}>Name</Text>
              <TextInput accessibilityLabel="Name" value={name} onChangeText={(t) => setName(t.slice(0, 14))} maxLength={14} placeholder="e.g. Rosie" placeholderTextColor="#8A858C" style={styles.input} />
            </>
          )}

          {step === 1 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>What kind of pet is {shownName}?</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['dog', 'cat'] as Species[]).map((k) => (
                  <Chip key={k} label={k === 'dog' ? 'Dog' : 'Cat'} flex height={56} selected={kind === k} onPress={() => { setKind(k); setBreed(null); setBreedQ(''); }} />
                ))}
              </View>
              <Text style={styles.label}>Breed</Text>
              <TextInput accessibilityLabel="Search breeds" value={breedQ} onChangeText={setBreedQ} placeholder="Search breeds" placeholderTextColor="#8A858C" autoCorrect={false} style={[styles.input, { height: 52, fontFamily: fonts.bodyMedium, fontSize: 16 }]} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {shownBreeds.map((b) => (
                  <Chip key={b} label={b} selected={breed === b} onPress={() => setBreed(b)} />
                ))}
              </View>
            </>
          )}

          {step === 2 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>A few details</Text>
              <Text style={styles.label}>Birthday (month and year is fine)</Text>
              <View style={styles.dateRow}>
                <Stepper label="Previous month" onPress={() => { if (month === 1) { setMonth(12); setYear(year - 1); } else setMonth(month - 1); }}>
                  <ChevronLeft size={20} />
                </Stepper>
                <Text accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>
                  {MONTHS[month - 1]} {year}
                </Text>
                <Stepper label="Next month" onPress={() => { if (month === 12) { setMonth(1); setYear(year + 1); } else setMonth(month + 1); }}>
                  <ChevronRight size={20} />
                </Stepper>
              </View>
              {futureDate ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.coralPressed }}>Birthday can’t be in the future.</Text> : null}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
                <Text style={styles.label}>Weight</Text>
                <Text style={{ fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal }}>{weight} lbs</Text>
              </View>
              <Slider
                accessibilityLabel="Weight in pounds"
                style={{ width: '100%', height: 44 }}
                minimumValue={2}
                maximumValue={150}
                step={1}
                value={weight}
                onValueChange={(v) => setWeight(Math.round(v))}
                minimumTrackTintColor={colors.coral}
                maximumTrackTintColor={colors.border}
                thumbTintColor={colors.coral}
              />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                {['Toy', 'Small', 'Medium', 'Large', 'Giant'].map((l) => (
                  <Text key={l} style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{l}</Text>
                ))}
              </View>
              <View style={styles.stageNote}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sageDark }}>
                  {shownName.charAt(0).toUpperCase() + shownName.slice(1)} is {ageText(months)} old: we’ll start in {STAGE_LABEL[stage]} mode, with lessons to match.
                </Text>
              </View>
            </>
          )}

          {step === 3 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>What’s {shownName} like?</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>Pick any. Your Care Pros see these before every visit.</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {TRAITS.map((t) => (
                  <Chip key={t} label={t} selected={traits.includes(t)} onPress={() => toggleTrait(t)} />
                ))}
              </View>
            </>
          )}
        </Animated.View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          label={step === 3 ? `Create ${shownName}’s passport` : 'Continue'}
          disabled={blocked}
          onPress={() => (step === 3 ? finish() : goTo(step + 1))}
          style={blocked ? { backgroundColor: colors.border } : null}
          textStyle={blocked ? { color: colors.text3 } : null}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Stepper({ children, label, onPress }: { children: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.stepper}>
      {children}
    </Pressable>
  );
}

/** Photo "crop": scales in from 1.5 and rounds from a squircle to a circle. */
function CroppedPhoto({ image, reduce }: { image: Photo; reduce: boolean }) {
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    p.value = reduce ? 1 : withTiming(1, { duration: 600 });
  }, [reduce, p]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 1.5 - 0.5 * p.value }], borderRadius: 20 + 65 * p.value }));
  return (
    <Animated.View style={[{ width: 170, height: 170, overflow: 'hidden' }, style]}>
      <Image source={petImages[image]} style={{ width: 170, height: 170 }} contentFit="cover" accessibilityLabel="Chosen pet photo" />
    </Animated.View>
  );
}

function PassportDone({ pet, photo, months, weight, traits, stage, reduce, top }: {
  pet: Pet; photo: Photo; months: number; weight: number; traits: string[]; stage: keyof typeof STAGE_LABEL; reduce: boolean; top: number;
}) {
  const flip = useSharedValue(reduce ? 1 : 0);
  const stamp = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    flip.value = withTiming(1, { duration: 800 });
    stamp.value = withDelay(700, withTiming(1, { duration: 600 }));
  }, [reduce, flip, stamp]);
  const cardStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, flip.value * 2),
    transform: [{ perspective: 800 }, { rotateY: `${-80 * (1 - flip.value)}deg` }],
  }));
  const stampStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, stamp.value * 1.6),
    transform: [{ scale: 2.4 - 1.4 * stamp.value }, { rotate: `${8 - 33 * (1 - stamp.value)}deg` }],
  }));
  const shown = traits.length ? traits.slice(0, 3) : ['Personality to come'];
  return (
    <View style={[styles.root, { paddingTop: top + 38, paddingHorizontal: 24, paddingBottom: 32, alignItems: 'center', gap: 16 }]}>
      <Animated.View style={[styles.passport, cardStyle]}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, letterSpacing: 1.5, color: colors.pink }}>PAWKEEP PET PASSPORT</Text>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Image source={petImages[photo]} style={{ width: 76, height: 76, borderRadius: 20 }} accessibilityLabel="" />
          <View style={{ gap: 3, flex: 1 }}>
            <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: '#fff' }}>{pet.name}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{pet.breed} · {ageText(months)} · {weight} lbs</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingRight: 70 }}>
          {shown.map((t) => (
            <View key={t} style={{ backgroundColor: 'rgba(255,255,255,.12)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: '#fff' }}>{t}</Text>
            </View>
          ))}
        </View>
        <Animated.View style={[styles.stamp, stampStyle]}>
          <Text style={{ fontFamily: fonts.headingBold, fontSize: 10, color: colors.pink }}>HELLO!</Text>
        </Animated.View>
      </Animated.View>
      <Animated.Text entering={FadeInDown.duration(500).delay(500)} accessibilityRole="header" style={[type.h1, { textAlign: 'center' }]}>
        Welcome to the family, {pet.name}
      </Animated.Text>
      <Animated.Text entering={FadeInDown.duration(500).delay(600)} style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>
        {STAGE_LABEL[stage]} lessons are unlocked, and {pet.name} has a first passport stamp. Add services for {pet.name} whenever you’re ready.
      </Animated.Text>
      <View style={{ marginTop: 'auto', width: '100%', flexDirection: 'row', gap: 10 }}>
        <Button label="Update plan" variant="outline" flex fontSize={15} onPress={() => go('/plan')} />
        <Button label="Go to Home" flex fontSize={15} onPress={() => go('/')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  progress: { flex: 1, height: 8, borderRadius: 8, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 8, backgroundColor: colors.coralFill },
  photoBox: { alignSelf: 'center', width: 170, height: 170, marginVertical: 6 },
  noPhoto: { width: 170, height: 170, borderRadius: 85, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 6 },
  roll: { flex: 1, height: 100, padding: 3, borderRadius: 15, borderWidth: 3 },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  input: { height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.charcoal },
  dateRow: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card },
  stepper: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  stageNote: { backgroundColor: colors.sageLight, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, marginTop: 4 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  passport: { width: 300, backgroundColor: colors.inverse, borderRadius: 26, padding: 18, gap: 14, minHeight: 190 },
  stamp: { position: 'absolute', right: 14, bottom: 12, width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, borderColor: colors.pink, alignItems: 'center', justifyContent: 'center' },
});
