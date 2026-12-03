import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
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
import { Image } from 'expo-image';
import { BackButton } from '../../src/components/BackButton';
import { Button } from '../../src/components/Button';
import { Chip } from '../../src/components/Chip';
import { BirthdayField, BreedField, NameField, PhotoField, TraitsField, WeightField } from '../../src/components/PetFormFields';
import { NEW_PET_PHOTOS, PetPhoto, petFormErrors } from '../../src/data/petForm';
import { api } from '../../src/data/api';
import { petImages } from '../../src/data/images';
import { STAGE_LABEL, ageText, lifeStage, monthsSince } from '../../src/data/petUtils';
import { planStore } from '../../src/data/planStore';
import { Pet, Species } from '../../src/data/types';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { Badge } from '../../src/components/Badge';

export default function AddPet() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [photo, setPhoto] = useState<PetPhoto | null>(null);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<Species>('dog');
    const [breed, setBreed] = useState<string | null>(null);
  const [year, setYear] = useState(2023);
  const [month, setMonth] = useState(5);
  const [weight, setWeight] = useState(26);
  const [traits, setTraits] = useState<string[]>([]);
  const [saved, setSaved] = useState<Pet | null>(null);

  const shownName = name.trim() || 'your pet';
  const months = monthsSince(year, month);
  const stage = lifeStage(months, kind);
  const errs = petFormErrors({ photo, name, breed, year, month, weight, traits });

  const blocked = (step === 0 && !!(errs.photo || errs.name)) || (step === 1 && !!errs.breed) || (step === 2 && !!(errs.birthday || errs.weight));
  const goTo = (n: number) => {
    setDir(n > step ? 1 : -1);
    setStep(n);
  };

  const finish = async () => {
    if (!photo || !breed) return;
    const pet = await api.addPet({ name: name.trim(), species: kind, breed, image: photo, birthYear: year, birthMonth: month, weightLbs: weight, traits });
    const p = planStore.get();
    planStore.set(kind === 'dog' ? { dogs: Math.min(4, p.dogs + 1) } : { cats: Math.min(4, p.cats + 1) });
    setSaved(pet);
  };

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
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 }}>{step + 1}/4</Text>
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
              <PhotoField photo={photo} onChange={setPhoto} options={NEW_PET_PHOTOS} reduce={reduce} />
              <NameField value={name} onChange={setName} />
            </>
          )}

          {step === 1 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>What kind of pet is {shownName}?</Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['dog', 'cat'] as Species[]).map((k) => (
                  <Chip key={k} label={k === 'dog' ? 'Dog' : 'Cat'} flex height={56} selected={kind === k} onPress={() => { setKind(k); setBreed(null); }} />
                ))}
              </View>
              <BreedField key={kind} kind={kind} breed={breed} onChange={setBreed} />
            </>
          )}

          {step === 2 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>A few details</Text>
              <BirthdayField year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m); }} />
              <WeightField weight={weight} onChange={setWeight} />
              <View style={styles.stageNote}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark }}>
                  {shownName.charAt(0).toUpperCase() + shownName.slice(1)} is {ageText(months)} old: we’ll start in {STAGE_LABEL[stage]} mode, with lessons to match.
                </Text>
              </View>
            </>
          )}

          {step === 3 && (
            <>
              <Text accessibilityRole="header" style={type.h1}>What’s {shownName} like?</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.text3 }}>Pick any. Your Care Pros see these before every visit.</Text>
              <TraitsField traits={traits} onChange={setTraits} />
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

function PassportDone({ pet, photo, months, weight, traits, stage, reduce, top }: {
  pet: Pet; photo: PetPhoto; months: number; weight: number; traits: string[]; stage: keyof typeof STAGE_LABEL; reduce: boolean; top: number;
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
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1.5, color: colors.pink }}>PAWKEEP PET PASSPORT</Text>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Image source={petImages[photo]} style={{ width: 76, height: 76, borderRadius: 20 }} accessibilityLabel="" />
          <View style={{ gap: 3, flex: 1 }}>
            <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.onFill }}>{pet.name}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>{pet.breed} · {ageText(months)} · {weight} lbs</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingRight: 70 }}>
          {shown.map((t) => (
            <Badge key={t} label={t} tone="light" small />
          ))}
        </View>
        <Animated.View style={[styles.stamp, stampStyle]}>
          <Text style={{ fontFamily: fonts.headingBold, fontSize: 13, color: colors.pink }}>HELLO!</Text>
        </Animated.View>
      </Animated.View>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(500)} accessibilityRole="header" style={[type.h1, { textAlign: 'center' }]}>
        Welcome to the family, {pet.name}
      </Animated.Text>
      <Animated.Text entering={FadeInDown.springify().damping(10).stiffness(170).delay(600)} style={{ fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 23, color: colors.text2, textAlign: 'center' }}>
        {STAGE_LABEL[stage]} lessons are unlocked, and {pet.name} has a first passport stamp. Add services for {pet.name} whenever you’re ready.
      </Animated.Text>
      <View style={{ marginTop: 'auto', width: '100%', flexDirection: 'row', gap: 10 }}>
        <Button label="Update plan" variant="outline" flex fontSize={16} onPress={() => go('/plan')} />
        <Button label="Go to Home" flex fontSize={16} onPress={() => go('/')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  progress: { flex: 1, height: 8, borderRadius: 8, backgroundColor: colors.border, overflow: 'hidden' },
  progressFill: { height: 8, borderRadius: 8, backgroundColor: colors.coralFill },
  stageNote: { backgroundColor: colors.sageLight, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, marginTop: 4 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  passport: { width: 300, backgroundColor: colors.inverse, borderRadius: 26, padding: 18, gap: 14, minHeight: 190 },
  stamp: { position: 'absolute', right: 14, bottom: 12, width: 64, height: 64, borderRadius: 32, borderWidth: 2.5, borderColor: colors.pink, alignItems: 'center', justifyContent: 'center' },
});
