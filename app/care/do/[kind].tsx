import React, { useState } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { DropGame, WeightGame } from '../../../src/components/care/MiniGames';
import { DuplicateNotice, ChoiceRow, DurationInput, Option, SourceTap, WhenRow, WhoRow } from '../../../src/components/care/LogControls';
import { Button } from '../../../src/components/Button';
import { Chip } from '../../../src/components/Chip';
import { Text } from '../../../src/components/ScaledText';
import { KIBBLE } from '../../../src/components/illustrations';
import { MiniFrame, useOnce } from '../../../src/components/care/MiniFrame';
import { api } from '../../../src/data/api';
import { isFarewell } from '../../../src/data/appState';
import {
  actorName, addEntry, dueMeds, duplicateOf, entriesOf, fmtMin, fmtTime, GroomJob, householdMembers, logHomeWeight, logMedicine, medEntryToday, nowMinutes, routineOf, routineSource, Eaten, PottyKind,
} from '../../../src/data/careLog';
import { activityPhotos } from '../../../src/data/images';
import { useT } from '../../../src/data/i18n';
import { Household } from '../../../src/data/types';
import { useApi } from '../../../src/data/useApi';
import { useCan } from '../../../src/data/session';
import { openAskOwner } from '../../../src/data/ui';
import { go } from '../../../src/nav';
import { colors, fonts } from '../../../src/theme';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';
import { CARE_COLORS } from '../../../src/theme/careColors';
import { TODAY_ISO, weightsOf } from '../../../src/data/petRecords';

const PHOTO = (kind: string, species: 'dog' | 'cat'): number | undefined => {
  const cat = species === 'cat';
  return ({ feed: activityPhotos.feed, water: activityPhotos.water, walk: activityPhotos.walk, meds: activityPhotos.pill, play: cat ? activityPhotos.playCat : activityPhotos.playDog, weight: activityPhotos.weigh, brush: cat ? activityPhotos.brushCat : activityPhotos.brushDog } as Record<string, number>)[kind];
};

export const MINI_KINDS = ['feed', 'water', 'walk', 'potty', 'litter', 'meds', 'brush', 'play', 'weight', 'treat'] as const;
export type MiniKind = (typeof MINI_KINDS)[number];
const TITLE: Record<MiniKind, string> = { feed: 'Meal time', water: 'Water bowl', walk: 'Walk', potty: 'Potty', litter: 'Litter check', meds: 'Medicine', brush: 'Grooming', play: 'Play', weight: 'Weigh in', treat: 'Treat' };
const TONE: Record<MiniKind, string> = { feed: CARE_COLORS.feed.tint, water: CARE_COLORS.water.tint, walk: CARE_COLORS.walk.tint, potty: colors.leafTint, litter: colors.skyTint, meds: CARE_COLORS.meds.tint, brush: colors.skyTint, play: colors.sunnyTint, weight: colors.leafTint, treat: colors.sunnyTint };

/** One mini log per screen: /care/do/feed?pet=bella&slot=feed@07:00. Every save records who, when and what, and nothing completes by itself. */
export default function MiniInteraction() {
  const { kind, pet: petId, slot } = useLocalSearchParams<{ kind: string; pet?: string; slot?: string }>();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const reduce = useReduceMotion();
  const can = useCan('care.log');
  const k = MINI_KINDS.find((x) => x === kind);
  if (!k) return <Redirect href="/" />;
  if (!household) return <View style={{ flex: 1, backgroundColor: colors.cream }} />;
  const pet = household.pets.find((p) => p.id === petId) ?? household.pets[0];
  // farewell mode is quiet: no games, no mascot
  if (!pet || isFarewell(pet.id) || !can) return <Redirect href="/" />;
  return <Log key={`${k}-${pet.id}`} kind={k} pet={pet} slot={slot ? String(slot) : undefined} reduce={reduce} />;
}

const EATEN: Option<Eaten>[] = [{ id: 'all', label: 'Ate all', art: 'bowl', dim: 0 }, { id: 'some', label: 'Ate some', art: 'bowl', dim: 0.5 }, { id: 'none', label: 'Ate none', art: 'bowl', dim: 1 }];
const POTTY: Option<PottyKind>[] = [{ id: 'outside', label: 'Outside', art: 'yard' }, { id: 'inside', label: 'Inside', art: 'house' }, { id: 'accident', label: 'Accident', art: 'poopBag' }];
const LITTER: Option<'normal' | 'unusual'>[] = [{ id: 'normal', label: 'Normal', art: 'litterBox' }, { id: 'unusual', label: 'Unusual', art: 'stethoscope' }];
const GROOM: Option<GroomJob>[] = [{ id: 'brush', label: 'Brushed', art: 'brush' }, { id: 'nails', label: 'Nails', art: 'nailClipper' }, { id: 'bath', label: 'Bath', art: 'water' }, { id: 'teeth', label: 'Teeth', art: 'tooth' }, { id: 'ears', label: 'Ears', art: 'ear' }];

function Log({ kind, pet, slot, reduce }: { kind: MiniKind; pet: Household['pets'][number]; slot?: string; reduce: boolean }) {
  const t = useT();
  const [finished, finish] = useOnce();
  const max = nowMinutes();
  const [at, setAt] = useState(max);
  const [by, setBy] = useState(actorName());
  const members = householdMembers();
  const [eaten, setEaten] = useState<Eaten | null>(null);
  const [potty, setPotty] = useState<PottyKind | null>(null);
  const [litter, setLitter] = useState<'normal' | 'unusual' | null>(null);
  const [refilled, setRefilled] = useState(false);
  const [drinking, setDrinking] = useState<'more' | 'less' | null>(null);
  const [mins, setMins] = useState<number | null>(null);
  const [timer, setTimer] = useState(false);
  const [jobs, setJobs] = useState<GroomJob[]>([]);
  const [dup, setDup] = useState<string | null>(null);
  const [medKey, setMedKey] = useState(0);
  const [treats, setTreats] = useState(() => entriesOf(pet.id).filter((e) => !e.deleted && e.kind === 'treat' && e.day === TODAY_ISO).reduce((s, e) => s + (e.detail.count ?? 1), 0));
  const canSetup = useCan('routine.edit');
  const routine = routineOf(pet.id);
  const when = <><WhenRow at={at} onChange={setAt} max={max} /><WhoRow members={members} by={by} onChange={setBy} /></>;
  const commit = (fn: () => void) => finish(fn);
  /** Save button. `guard` runs first and can stop the save (the double-feed question). */
  const saveBtn = (ok: boolean, fn: () => void, guard?: () => boolean) => <Button label={t('Save')} variant="green" height={56} disabled={!ok} onPress={() => { if (guard && !guard()) return; commit(fn); }} />;
  const setupHint = (what: string, ok: boolean, text: string) => (ok
    ? <SourceTap source={routineSource(routine, actorName())}>{text}</SourceTap>
    : <Button label={t('Set up')} variant="light" height={44} accessibilityLabel={`${t('Set up')}: ${what}`} onPress={() => (canSetup ? go(`/pets/${pet.id}/routine`) : openAskOwner('set up the care routine'))} />);

  let body: React.ReactNode = null;
  if (kind === 'feed') {
    const f = routine?.feed;
    const sl = slot ?? undefined;
    body = dup ? (
      <DuplicateNotice text={dup} onCancel={() => setDup(null)} onLog={() => commit(() => addEntry({ petId: pet.id, kind: 'feed', at, by, slot: sl, detail: { eaten: eaten ?? 'all' } }))} />
    ) : (
      <>
        {setupHint('meals', !!f, f ? `${f.amount} ${f.unit} · ${f.food}${sl ? ` · ${fmtTime(sl.split('@')[1])}` : ''}` : '')}
        <ChoiceRow options={EATEN} value={eaten} onChange={setEaten} />
        {when}
        {saveBtn(!!eaten, () => { addEntry({ petId: pet.id, kind: 'feed', at, by, slot: sl, detail: { eaten: eaten ?? 'all' } }); }, () => {
          const d = duplicateOf(pet.id, 'feed', at, TODAY_ISO, sl);
          if (!d) return true;
          setDup(`Already fed at ${fmtMin(d.at)} by ${d.by}. Log another?`);
          return false;
        })}
      </>
    );
  }
  if (kind === 'water') {
    body = (
      <>
        {refilled ? null : <DropGame reduce={reduce} art="water" dropColor={colors.sky} label={`Refill ${pet.name}’s water`} onDone={() => setRefilled(true)} />}
        {refilled ? (
          <>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{t('Bowl refilled')}</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label={t('Drinking more')} selected={drinking === 'more'} onPress={() => setDrinking(drinking === 'more' ? null : 'more')} />
              <Chip label={t('Drinking less')} selected={drinking === 'less'} onPress={() => setDrinking(drinking === 'less' ? null : 'less')} />
            </View>
            {when}
            {saveBtn(true, () => { addEntry({ petId: pet.id, kind: 'water', at, by, slot, detail: drinking ? { drinking } : {} }); })}
          </>
        ) : null}
      </>
    );
  }
  if (kind === 'walk' || kind === 'play') {
    const goal = kind === 'walk' ? routine?.walk?.goalMin : undefined;
    body = (
      <>
        {goal ? <SourceTap source={routineSource(routine, actorName())}>{`${goal} min goal`}</SourceTap> : null}
        <DurationInput onChange={(m, tm) => { setMins(m); setTimer(tm); }} />
        {when}
        {saveBtn(mins !== null, () => {
          addEntry({ petId: pet.id, kind, at, by, slot, detail: { minutes: mins ?? 0, timer } });
          if (kind === 'play') void api.logPlay(pet.id, mins ?? 0);
        })}
      </>
    );
  }
  if (kind === 'potty') {
    body = (<><ChoiceRow options={POTTY} value={potty} onChange={setPotty} />{when}{saveBtn(!!potty, () => { addEntry({ petId: pet.id, kind: 'potty', at, by, slot, detail: { potty: potty ?? 'outside' } }); })}</>);
  }
  if (kind === 'litter') {
    body = (
      <>
        <ChoiceRow options={LITTER} value={litter} onChange={setLitter} />
        {litter === 'unusual' ? <Button label={t('Message the care team')} variant="light" height={48} onPress={() => go('/chat')} /> : null}
        {when}
        {saveBtn(!!litter, () => { addEntry({ petId: pet.id, kind: 'litter', at, by, slot, detail: { litter: litter ?? 'normal' } }); })}
      </>
    );
  }
  if (kind === 'brush') {
    body = (
      <>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {GROOM.map((g) => <Chip key={g.id} label={t(g.label)} selected={jobs.includes(g.id)} onPress={() => setJobs((j) => (j.includes(g.id) ? j.filter((x) => x !== g.id) : [...j, g.id]))} />)}
        </View>
        {when}
        {saveBtn(jobs.length > 0, () => { addEntry({ petId: pet.id, kind: 'groom', at, by, detail: { did: jobs } }); })}
      </>
    );
  }
  if (kind === 'treat') {
    const limit = routine?.treats?.limit;
    body = (
      <>
        <Text style={{ fontFamily: fonts.heading, fontSize: 40, color: colors.charcoal }}>{treats}</Text>
        {limit ? <SourceTap source={routineSource(routine, actorName())}>{treats >= limit ? `At your limit of ${limit}` : `Your limit: ${limit}`}</SourceTap> : null}
        <Button label={t('Give a treat')} variant="sunny" height={56} onPress={() => { addEntry({ petId: pet.id, kind: 'treat', detail: { count: 1 } }); setTreats((n) => n + 1); }} />
        <Button label={t('Done')} variant="light" height={48} onPress={() => finish()} />
      </>
    );
  }
  if (kind === 'weight') {
    body = <WeightGame reduce={reduce} start={weightsOf(pet.id).slice(-1)[0]?.lbs ?? pet.weightLbs ?? 20} onDone={(v) => commit(() => { logHomeWeight(pet.id, v ?? 0, by); })} />;
  }
  if (kind === 'meds') {
    const med = dueMeds(pet.id).find((m) => !medEntryToday(pet.id, m.id));
    if (!med) {
      body = <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal, textAlign: 'center' }}>{dueMeds(pet.id).length ? t('All medicine logged') : t('No medicine due')}</Text>;
    } else {
      const next = (fn: () => void) => { fn(); if (dueMeds(pet.id).some((m) => !medEntryToday(pet.id, m.id))) { setAt(nowMinutes()); setMedKey((n) => n + 1); } else finish(); };
      body = (
        <View key={`${med.id}-${medKey}`} style={{ alignItems: 'center', gap: 14 }}>
          <SourceTap source="From your vet">{`${med.name} · ${med.dose}`}</SourceTap>
          {when}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label={t('Missed')} variant="light" height={56} flex onPress={() => next(() => { logMedicine(med.id, pet.id, { status: 'skipped', at, by }); })} />
            <Button label={t('Given')} variant="green" height={56} flex onPress={() => next(() => { logMedicine(med.id, pet.id, { at, by }); })} />
          </View>
        </View>
      );
    }
  }
  return (
    <MiniFrame scroll title={TITLE[kind]} tone={TONE[kind]} pet={pet} finished={finished} doneLabel="Logged" photo={PHOTO(kind, pet.species)}>{body}</MiniFrame>
  );
}
