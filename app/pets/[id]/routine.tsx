import { monthsSince } from '../../../src/data/petUtils';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { Text } from '../../../src/components/ScaledText';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { Chip } from '../../../src/components/Chip';
import { Stepper } from '../../../src/components/care/LogControls';
import { TimePick } from '../../../src/components/care/TimePick';
import { Illustration, IllustrationName } from '../../../src/components/illustrations';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { api } from '../../../src/data/api';
import { isFarewell } from '../../../src/data/appState';
import { FOOD_UNITS, FoodUnit, fmtTime, RoutineInput, routineOf, routineSource, actorName, setRoutine, toHHMM, } from '../../../src/data/careLog';
import { useT } from '../../../src/data/i18n';
import { birthdayOf } from '../../../src/data/petForm';
import { PetProfile } from '../../../src/data/types';
import { useApi } from '../../../src/data/useApi';
import { useCan } from '../../../src/data/session';
import { pushToast } from '../../../src/data/ui';
import { back, useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';

type Step = 'meals' | 'more' | 'water' | 'walks' | 'potty' | 'litter' | 'treats' | 'grooming' | 'review';
const ART: Record<Step, IllustrationName> = { meals: 'bowl', more: 'shield', water: 'water', walks: 'leash', potty: 'yard', litter: 'litterBox', treats: 'treat', grooming: 'brush', review: 'shield' };
const TITLE: Record<Step, string> = { meals: 'Meals', more: 'Add more to track', water: 'Water bowl', walks: 'Walks', potty: 'Potty breaks', litter: 'Litter checks', treats: 'Treats', grooming: 'Grooming', review: 'Your routine' };

/** Guided routine setup for one pet: one picture and one question per screen. Nothing is filled in for you; skip what you do not track. */
export default function RoutineSetup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useApi<PetProfile | null>(() => api.getPetProfile(String(id)), [id]);
  const can = useCan('routine.edit');
  if (profile === undefined) return <ScreenSkeleton variant="pets" />;
  if (profile === null || !can || isFarewell(profile.pet.id)) return <Redirect href="/" />;
  return <Setup profile={profile} />;
}

function TimesField({ times, onChange }: { times: string[]; onChange: (t: string[]) => void }) {
  const t = useT();
  const [draft, setDraft] = useState(8 * 60);
  const add = () => { const v = toHHMM(draft); if (!times.includes(v)) onChange([...times, v].sort()); };
  return (
    <View style={{ gap: 10, alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
        {times.map((x) => <Chip key={x} label={`${fmtTime(x)} ✕`} selected onPress={() => onChange(times.filter((y) => y !== x))} />)}
      </View>
      <TimePick label={t('Time')} minutes={draft} onChange={setDraft} />
      <Button label={t('Add time')} variant="light" height={48} onPress={add} />
    </View>
  );
}

function Setup({ profile }: { profile: PetProfile }) {
  const { pet } = profile;
  const t = useT();
  const top = useTopPad();
  const prev = routineOf(pet.id);
  const b = birthdayOf(pet);
  const puppy = pet.species === 'dog' && monthsSince(b.year, b.month) < 12;
  type Extra = Exclude<Step, 'meals' | 'more' | 'review'>;
  const offered: Extra[] = ['water', ...(pet.species === 'dog' ? ['walks' as Extra] : []), ...(puppy ? ['potty' as Extra] : []), ...(pet.species === 'cat' ? ['litter' as Extra] : []), 'treats', 'grooming'];
  // Meals and the vet's medicines are the default. Everything else is opt-in; already-tracked extras start switched on.
  const [extras, setExtras] = useState<Extra[]>(() => offered.filter((e) => e === 'water' ? !!prev?.water : e === 'walks' ? !!prev?.walk : e === 'potty' ? !!prev?.potty : e === 'litter' ? !!prev?.litter : e === 'treats' ? !!prev?.treats : !!prev?.groom));
  const steps: Step[] = ['meals', 'more', ...offered.filter((e) => extras.includes(e)), 'review'];
  const [i, setI] = useState(0);
  const step = steps[i];
  const [food, setFood] = useState(prev?.feed?.food ?? '');
  const [amount, setAmount] = useState<number | null>(prev?.feed?.amount ?? null);
  const [unit, setUnit] = useState<FoodUnit>(prev?.feed?.unit ?? 'cups');
  const [meals, setMeals] = useState<string[]>(prev?.feed?.times ?? []);
  const [water, setWater] = useState<string[]>(prev?.water?.times ?? []);
  const [walks, setWalks] = useState<string[]>(prev?.walk?.times ?? []);
  const [goal, setGoal] = useState<number | null>(prev?.walk?.goalMin ?? null);
  const [potty, setPotty] = useState<string[]>(prev?.potty?.times ?? []);
  const [litter, setLitter] = useState<string[]>(prev?.litter?.times ?? []);
  const [limit, setLimit] = useState<number | null>(prev?.treats?.limit ?? null);
  const [brush, setBrush] = useState<number | null>(prev?.groom?.brush ?? null);
  const [nails, setNails] = useState<number | null>(prev?.groom?.nails ?? null);
  const [bath, setBath] = useState<number | null>(prev?.groom?.bath ?? null);
  const [tried, setTried] = useState(false);

  const mealsOk = food.trim().length > 0 && amount !== null && meals.length > 0;
  const mealsStarted = food.trim().length > 0 || amount !== null || meals.length > 0;
  const draft = (): RoutineInput => ({
    feed: mealsOk ? { food: food.trim(), amount: amount as number, unit, times: meals } : undefined,
    water: extras.includes('water') && water.length ? { times: water } : undefined,
    walk: pet.species === 'dog' && extras.includes('walks') ? { times: walks, goalMin: goal ?? undefined } : undefined,
    potty: extras.includes('potty') && potty.length ? { times: potty } : undefined,
    litter: extras.includes('litter') && litter.length ? { times: litter } : undefined,
    treats: extras.includes('treats') && limit ? { limit } : undefined,
    groom: extras.includes('grooming') && (brush || nails || bath) ? { brush: brush ?? undefined, nails: nails ?? undefined, bath: bath ?? undefined } : undefined,
  });
  const next = () => {
    if (step === 'meals' && mealsStarted && !mealsOk) { setTried(true); return; }
    setTried(false);
    setI((n) => Math.min(steps.length - 1, n + 1));
  };
  const save = () => { setRoutine(pet.id, draft(), actorName()); pushToast(`${pet.name}’s routine is saved`); back(`/pets/${pet.id}`); };
  const num = (label: string, v: number | null, set: (n: number | null) => void, stepBy: number, unitTxt: string, max: number) => (
    <Stepper label={label} big value={v === null ? '—' : `${v} ${unitTxt}`} minusLabel={`${label}: less`} plusLabel={`${label}: more`} onMinus={() => set(v === null ? null : v - stepBy <= 0 ? null : v - stepBy)} onPlus={() => set(Math.min(max, (v ?? 0) + stepBy))} />
  );
  const d = draft();
  const summary: string[] = [
    d.feed ? `${t('Meals')}: ${d.feed.amount} ${d.feed.unit} · ${d.feed.food} · ${d.feed.times.map(fmtTime).join(', ')}` : '',
    d.water ? `${t('Water bowl')}: ${d.water.times.map(fmtTime).join(', ')}` : '',
    d.walk ? `${t('Walks')}: ${d.walk.times.map(fmtTime).join(', ') || t('any time')}${d.walk.goalMin ? ` · ${d.walk.goalMin} min` : ''}` : '',
    d.potty ? `${t('Potty breaks')}: ${d.potty.times.map(fmtTime).join(', ')}` : '',
    d.litter ? `${t('Litter checks')}: ${d.litter.times.map(fmtTime).join(', ')}` : '',
    d.treats ? `${t('Treats')}: ${t('limit')} ${d.treats.limit}` : '',
    d.groom ? `${t('Grooming')}: ${[d.groom.brush && `${t('brush')} /${d.groom.brush}d`, d.groom.nails && `${t('nails')} /${d.groom.nails}d`, d.groom.bath && `${t('bath')} /${d.groom.bath}d`].filter(Boolean).join(', ')}` : '',
  ].filter(Boolean);

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.topBar, { top }]}>
        <BackButton variant="close" fallback={`/pets/${pet.id}`} />
        <Text accessibilityRole="header" style={[type.h2, { flex: 1 }]}>{t(TITLE[step])}</Text>
        <Text style={styles.stepNo} accessibilityLabel={`${i + 1} ${t('of')} ${steps.length}`}>{i + 1}/{steps.length}</Text>
      </View>
      <ScrollView style={{ marginTop: top + 60 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingBottom: 140, gap: 16, alignItems: 'center' }}>
        <Illustration name={ART[step]} size={96} />
        {step === 'meals' ? (
          <>
            <TextInput accessibilityLabel={t('Food name')} placeholder={t('Food name')} placeholderTextColor={colors.text3} value={food} onChangeText={setFood} maxLength={40} style={styles.input} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {FOOD_UNITS.map((u) => <Chip key={u} label={t(u)} selected={unit === u} onPress={() => setUnit(u)} />)}
            </View>
            {num('Amount', amount, setAmount, unit === 'grams' ? 10 : 0.25, unit, unit === 'grams' ? 1000 : 20)}
            <Text style={styles.hint}>{t('Copy the amount from the food label.')}</Text>
            <TimesField times={meals} onChange={setMeals} />
            {tried && !mealsOk ? <Text accessibilityRole="alert" style={styles.err}>{t('Add a food name, an amount and a time, or skip meals.')}</Text> : null}
          </>
        ) : null}
        {step === 'water' ? (<><Text style={styles.hint}>{t('Optional. When do you refill the bowl?')}</Text><TimesField times={water} onChange={setWater} /></>) : null}
        {step === 'walks' ? (<><TimesField times={walks} onChange={setWalks} />{num('Goal', goal, setGoal, 5, 'min', 240)}<Text style={styles.hint}>{t('Goal is optional.')}</Text></>) : null}
        {step === 'more' ? (
          <>
            <Text style={styles.hint}>{t('Meals and your vet’s medicines are tracked by default. Add anything else you want to log.')}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
              {offered.map((e) => <Chip key={e} label={t(TITLE[e])} selected={extras.includes(e)} onPress={() => setExtras((x) => (x.includes(e) ? x.filter((y) => y !== e) : [...x, e]))} />)}
            </View>
          </>
        ) : null}
        {step === 'potty' ? (<><Text style={styles.hint}>{t('Optional. Set the potty break times.')}</Text><TimesField times={potty} onChange={setPotty} /></>) : null}
        {step === 'litter' ? (<><Text style={styles.hint}>{t('Optional. When do you check the litter?')}</Text><TimesField times={litter} onChange={setLitter} /></>) : null}
        {step === 'treats' ? (<>{num('Limit', limit, setLimit, 1, t('a day'), 30)}<Text style={styles.hint}>{t('Optional. Leave it blank for no limit.')}</Text></>) : null}
        {step === 'grooming' ? (<>{num('Brush every', brush, setBrush, 1, t('days'), 60)}{num('Nails every', nails, setNails, 7, t('days'), 120)}{num('Bath every', bath, setBath, 7, t('days'), 120)}<Text style={styles.hint}>{t('Optional. Leave blank to skip.')}</Text></>) : null}
        {step === 'review' ? (
          <>
            {summary.length === 0 ? <Text style={styles.hint}>{t('Nothing set up yet.')}</Text> : summary.map((s) => <Text key={s} style={styles.sum}>{s}</Text>)}
            <Text style={styles.hint}>{t('Medicine comes from your vet’s records.')}</Text>
            <Text style={styles.hint}>{prev ? t(routineSource(prev, actorName())) : ''}</Text>
          </>
        ) : null}
      </ScrollView>
      <View style={styles.footer}>
        {i > 0 ? <Button label={t('Back')} variant="light" height={52} flex onPress={() => setI((n) => n - 1)} /> : null}
        {step === 'review' ? <Button label={t('Save routine')} variant="green" height={52} flex onPress={save} /> : <Button label={t('Next')} variant="primary" height={52} flex onPress={next} />}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  topBar: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', alignItems: 'center', gap: 12, zIndex: 2 },
  stepNo: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 30 },
  input: { alignSelf: 'stretch', minHeight: 52, borderRadius: 16, borderWidth: 2, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, fontFamily: fonts.bodyBold, fontSize: 17, color: colors.charcoal },
  hint: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2, textAlign: 'center' },
  err: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coral, textAlign: 'center' },
  sum: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal, textAlign: 'center' },
});
