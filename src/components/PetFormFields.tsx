import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import Slider from '@react-native-community/slider';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { Chip } from './Chip';
import { ChevronLeft, ChevronRight } from './Icons';
import { petImages } from '../data/images';
import {
  BREEDS, MONTHS, NAME_MAX, NOTES_MAX, PHOTO_LABEL, PetPhoto, TRAITS, WEIGHT_MAX, WEIGHT_MIN, isFutureBirthday,
} from '../data/petForm';
import type { Species } from '../data/types';
import { colors, fonts } from '../theme';

/** Fields shared by Add pet (one step at a time) and Edit pet (all on one page). Validation lives in data/petForm.ts. */

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}
export function FieldError({ children }: { children?: string }) {
  return children ? <Text accessibilityRole="alert" style={styles.error}>{children}</Text> : null;
}

export function PhotoField({ photo, onChange, options, reduce }: { photo: PetPhoto | null; onChange: (p: PetPhoto) => void; options: PetPhoto[]; reduce: boolean }) {
  return (
    <>
      <View style={styles.photoBox}>
        {photo ? <CroppedPhoto key={photo} image={photo} reduce={reduce} /> : (
          <View style={styles.noPhoto}>
            <Svg width={32} height={32} viewBox="0 0 24 24" fill="none" stroke={colors.text3} strokeWidth={1.8}>
              <Rect x={3} y={7} width={18} height={13} rx={3} />
              <Circle cx={12} cy={13.5} r={3.5} />
              <Path d="M9 7l1.5-3h3L15 7" />
            </Svg>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 }}>Add a photo</Text>
          </View>
        )}
      </View>
      <FieldLabel>From your photos</FieldLabel>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {options.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            accessibilityLabel={PHOTO_LABEL[id]}
            accessibilityState={{ selected: photo === id }}
            onPress={() => onChange(id)}
            style={[styles.roll, { borderColor: photo === id ? colors.coral : 'transparent' }]}
          >
            <Image source={petImages[id]} style={{ flex: 1, borderRadius: 12 }} contentFit="cover" accessibilityLabel="" />
          </Pressable>
        ))}
      </View>
    </>
  );
}

export function NameField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <>
      <FieldLabel>Name</FieldLabel>
      <TextInput accessibilityLabel="Name" value={value} onChangeText={(t) => onChange(t.slice(0, NAME_MAX))} maxLength={NAME_MAX} placeholder="e.g. Rosie" placeholderTextColor={colors.placeholder} style={styles.input} />
      <FieldError>{error}</FieldError>
    </>
  );
}

export function BreedField({ kind, breed, onChange, error }: { kind: Species; breed: string | null; onChange: (b: string) => void; error?: string }) {
  const [q, setQ] = useState('');
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = BREEDS[kind].filter((b) => !s || b.toLowerCase().includes(s)).slice(0, 8);
    // an existing breed outside the short list (for example "Golden retriever") stays visible and selected
    const has = breed ? list.some((b) => b.toLowerCase() === breed.toLowerCase()) : true;
    return breed && !has && !s ? [breed, ...list] : list;
  }, [kind, q, breed]);
  return (
    <>
      <FieldLabel>Breed</FieldLabel>
      <TextInput accessibilityLabel="Search breeds" value={q} onChangeText={setQ} placeholder="Search breeds" placeholderTextColor={colors.placeholder} autoCorrect={false} style={[styles.input, { height: 52, fontFamily: fonts.bodyMedium, fontSize: 16 }]} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {shown.map((b) => <Chip key={b} label={b} selected={!!breed && breed.toLowerCase() === b.toLowerCase()} onPress={() => onChange(b)} />)}
      </View>
      <FieldError>{error}</FieldError>
    </>
  );
}

export function BirthdayField({ year, month, onChange }: { year: number; month: number; onChange: (year: number, month: number) => void }) {
  return (
    <>
      <FieldLabel>Birthday (month and year is fine)</FieldLabel>
      <View style={styles.dateRow}>
        <Stepper label="Previous month" onPress={() => (month === 1 ? onChange(year - 1, 12) : onChange(year, month - 1))}>
          <ChevronLeft size={20} />
        </Stepper>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, textAlign: 'center', fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>
          {MONTHS[month - 1]} {year}
        </Text>
        <Stepper label="Next month" onPress={() => (month === 12 ? onChange(year + 1, 1) : onChange(year, month + 1))}>
          <ChevronRight size={20} />
        </Stepper>
      </View>
      <FieldError>{isFutureBirthday(year, month) ? 'Birthday can’t be in the future.' : undefined}</FieldError>
    </>
  );
}

export function WeightField({ weight, onChange }: { weight: number; onChange: (w: number) => void }) {
  return (
    <>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
        <FieldLabel>Weight</FieldLabel>
        <Text style={{ fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal }}>{weight} lbs</Text>
      </View>
      <Slider
        accessibilityLabel="Weight in pounds"
        style={{ width: '100%', height: 44 }}
        minimumValue={WEIGHT_MIN}
        maximumValue={WEIGHT_MAX}
        step={1}
        value={weight}
        onValueChange={(v) => onChange(Math.round(v))}
        minimumTrackTintColor={colors.coral}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.coral}
      />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['Toy', 'Small', 'Medium', 'Large', 'Giant'].map((l) => (
          <Text key={l} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{l}</Text>
        ))}
      </View>
    </>
  );
}

export function TraitsField({ traits, onChange }: { traits: string[]; onChange: (t: string[]) => void }) {
  const toggle = (t: string) => onChange(traits.includes(t) ? traits.filter((x) => x !== t) : [...traits, t]);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {/* traits a pet already has that are not in the standard list stay visible, so saving never drops them silently */}
      {[...TRAITS, ...traits.filter((t) => !TRAITS.includes(t))].map((t) => <Chip key={t} label={t} selected={traits.includes(t)} onPress={() => toggle(t)} />)}
    </View>
  );
}

export function CareNotesField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <>
      <FieldLabel>Notes for your Care Pro</FieldLabel>
      <TextInput
        accessibilityLabel="Care notes"
        value={value}
        onChangeText={onChange}
        multiline
        placeholder="Gate latch, favorite spots, anything to know before a visit"
        placeholderTextColor={colors.placeholder}
        style={[styles.input, { minHeight: 96, height: undefined, paddingTop: 14, textAlignVertical: 'top', fontFamily: fonts.bodyMedium, fontSize: 16, lineHeight: 22 }]}
      />
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3, textAlign: 'right' }}>{value.length}/{NOTES_MAX}</Text>
      <FieldError>{error}</FieldError>
    </>
  );
}

export function Stepper({ children, label, onPress }: { children: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={styles.stepper}>
      {children}
    </Pressable>
  );
}

/** Photo "crop": scales in from 1.5 and rounds from a squircle to a circle. */
export function CroppedPhoto({ image, reduce }: { image: PetPhoto; reduce: boolean }) {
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

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  error: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed },
  photoBox: { alignSelf: 'center', width: 170, height: 170, marginVertical: 6 },
  noPhoto: { width: 170, height: 170, borderRadius: 85, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 6 },
  roll: { flex: 1, height: 100, padding: 3, borderRadius: 15, borderWidth: 3 },
  input: { height: 54, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.charcoal },
  dateRow: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: 16, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card },
  stepper: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
