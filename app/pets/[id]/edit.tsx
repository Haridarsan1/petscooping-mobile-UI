import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Text } from '../../../src/components/ScaledText';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { BirthdayField, BreedField, CareNotesField, FieldLabel, NameField, PhotoField, TraitsField, WeightField } from '../../../src/components/PetFormFields';
import { api } from '../../../src/data/api';
import { isFarewell } from '../../../src/data/appState';
import { birthdayOf, petFormErrors, photosFor, PetPhoto } from '../../../src/data/petForm';
import { PetProfile } from '../../../src/data/types';
import { useApi } from '../../../src/data/useApi';
import { useCan } from '../../../src/data/session';
import { openAskOwner, pushToast } from '../../../src/data/ui';
import { back, useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

const PLACEHOLDER_NOTES = /^No notes yet/;

/** Edit pet: every field on one page, same components and rules as Add pet. Farewell mode only shows photo and notes. */
export default function EditPet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useApi<PetProfile | null>(() => api.getPetProfile(String(id)), [id]);
  if (profile === undefined) return <ScreenSkeleton variant="pets" />;
  if (profile === null) {
    return (
      <View style={[styles.root, { padding: 24, paddingTop: 80, gap: 12 }]}>
        <BackButton fallback="/pets" />
        <Text style={type.h1}>Pet not found</Text>
      </View>
    );
  }
  return <EditForm profile={profile} />;
}

function EditForm({ profile }: { profile: PetProfile }) {
  const { pet } = profile;
  const top = useTopPad();
  const reduce = useReduceMotion();
  const canEdit = useCan('pets.edit');
  const quiet = isFarewell(pet.id);
  const start = birthdayOf(pet);

  const [photo, setPhoto] = useState<PetPhoto | null>(pet.image);
  const [name, setName] = useState(pet.name);
  const [breed, setBreed] = useState<string | null>(pet.breed);
  const [year, setYear] = useState(start.year);
  const [month, setMonth] = useState(start.month);
  const [weight, setWeight] = useState(pet.weightLbs ?? 20);
  const [traits, setTraits] = useState<string[]>(profile.temperament.map((t) => t.label));
  const [notes, setNotes] = useState(PLACEHOLDER_NOTES.test(profile.careNotes) ? '' : profile.careNotes);
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);

  // Household members cannot edit. The route guard normally keeps them out; this is the fallback.
  useEffect(() => {
    if (!canEdit) {
      openAskOwner(`edit ${pet.name}’s profile`);
      back(`/pets/${pet.id}`);
    }
  }, [canEdit, pet.id, pet.name]);
  if (!canEdit) return null;

  const errs = petFormErrors({ photo, name, breed, year, month, weight, traits, notes });
  const shown = quiet ? (({ photo: p, notes: n }) => ({ photo: p, notes: n }))(errs) : errs;
  const invalid = Object.keys(shown).length > 0;

  const save = async () => {
    setTried(true);
    if (invalid || !photo || !breed || saving) return;
    setSaving(true);
    await api.updatePet(pet.id, { name, breed, image: photo, birthYear: year, birthMonth: month, weightLbs: weight, traits, careNotes: notes });
    pushToast(`${quiet ? pet.name : name.trim()}’s profile is updated`);
    back(`/pets/${pet.id}`);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        <BackButton variant="close" fallback={`/pets/${pet.id}`} />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>Edit {pet.name}</Text>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ marginTop: top + 60 }} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 130, gap: 12 }}>
        {quiet ? (
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 }}>
            In farewell mode you can change {pet.name}’s photo and notes. Everything else stays as it is.
          </Text>
        ) : null}
        <PhotoField photo={photo} onChange={setPhoto} options={photosFor(pet.image)} reduce={reduce} />
        {!quiet ? (
          <>
            <NameField value={name} onChange={setName} error={tried ? errs.name : undefined} />
            <BreedField kind={pet.species} breed={breed} onChange={setBreed} error={tried ? errs.breed : undefined} />
            <BirthdayField year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m); }} />
            <WeightField weight={weight} onChange={setWeight} />
            <FieldLabel>Temperament</FieldLabel>
            <TraitsField traits={traits} onChange={setTraits} />
          </>
        ) : null}
        <CareNotesField value={notes} onChange={setNotes} error={errs.notes} />
      </ScrollView>
      <View style={styles.footer}>
        <Button label={saving ? 'Saving…' : 'Save changes'} disabled={saving || (tried && invalid)} onPress={save} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
});
