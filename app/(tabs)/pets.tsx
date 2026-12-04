import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { SlidingSegmentedControl } from '../../src/components/motion/SlidingSegmentedControl';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { ChevronRight } from '../../src/components/Icons';
import { Illustration } from '../../src/components/illustrations';
import { PetPhotos } from '../../src/components/home/PetPhotos';
import { DueToday } from '../../src/components/home/DueToday';
import { FirstStep, FirstWeek } from '../../src/components/home/FirstWeek';
import { QuickLog } from '../../src/components/home/QuickLog';
import { RoutineCard } from '../../src/components/care/RoutineCard';
import { NeedsAttentionCard } from '../../src/components/health/NeedsAttentionCard';
import { TrainingPlanCard } from '../../src/components/health/TrainingPlanCard';
import { useCurrentPet } from '../../src/components/PetSwitcher';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { Text } from '../../src/components/ScaledText';
import { VerifiedBadge } from '../../src/components/CareTeamSheet';
import { withAccountKey } from '../../src/components/withAccountKey';
import { farewellStore } from '../../src/data/appState';
import { careLogStore, hasRoutine, progressOf, routineOf, useTodayItems } from '../../src/data/careLog';
import { useT } from '../../src/data/i18n';
import { suggestionFor } from '../../src/data/lessonSuggest';
import { useHomework } from '../../src/data/moments';
import { healthSummary, useRecords, vaccinesOf } from '../../src/data/petRecords';
import { customerVisits } from '../../src/data/schedule';
import { useCan, useHouseholdId } from '../../src/data/session';
import { programProgress, usePrograms } from '../../src/data/programs';
import { healthHref, lessonsHref } from '../../src/data/healthLinks';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';
import { accentHue } from '../../src/theme/serviceColors';

type Section = 'today' | 'training' | 'records';
const SECTIONS: [Section, string][] = [['today', 'Today'], ['training', 'Training'], ['records', 'Records']];

/**
 * Pets: one page per pet with Today, Training and Records. It replaces the separate Care and Health tabs; those routes still
 * open (/care, /health) and the sections below link into them for the full lesson path and the full records hub.
 */
export default withAccountKey(Pets);

function Pets() {
  const { pet, pets, setPetId } = useCurrentPet();
  const [section, setSection] = useState<Section>('today');
  const top = useTopPad();
  const t = useT();
  const hh = useHouseholdId();
  const canAdd = useCan('pets.add');
  const quiet = !!farewellStore.use().pets[pet?.id ?? ''];
  useRecords();
  usePrograms();
  const log = careLogStore.use();
  const items = useTodayItems(pet?.id ?? '');
  const homework = useHomework(hh);
  if (!pet) return <ScreenSkeleton variant="care" />;

  const lesson = suggestionFor(pet.id, pet.species);
  const prog = progressOf(items);
  const setUp = hasRoutine(routineOf(pet.id, log));
  const newOwner = !quiet && customerVisits(hh).past.length === 0 && !setUp;
  const steps: FirstStep[] = [
    { id: 'routine', label: 'Set up the routine', done: setUp, href: `/pets/${pet.id}/routine` },
    { id: 'records', label: 'Add vet records', done: vaccinesOf(pet.id).length > 0, href: healthHref(pet.id, 'documents') },
    { id: 'lesson', label: 'Try a lesson', done: Object.keys(log.lessons).length > 0, href: lesson.href },
  ];
  const sum = healthSummary(pet.id);
  const accent = accentHue(pet.accent, quiet);

  return (
    <View style={s.root}>
      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 230, backgroundColor: accent.tint }} />
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 32, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{t('Pets')}</Text>
          {canAdd ? <Button label={t('Add pet')} variant="outline" height={44} fontSize={14} onPress={() => go('/pets/new')} /> : null}
        </View>
        <View style={{ paddingHorizontal: 20 }}><PetPhotos pets={pets} current={pet} onPick={setPetId} /></View>
        <Pressable accessibilityRole="link" accessibilityLabel={`${pet.name}, open profile`} onPress={() => go(`/pets/${pet.id}`)} style={s.profile}>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{pet.name}</Text>
            <Text style={s.sub}>{pet.breed}</Text>
          </View>
          <ChevronRight size={18} color={colors.text3} />
        </Pressable>
        <View style={{ paddingHorizontal: 20 }}>
          <SlidingSegmentedControl label="Pet sections" options={SECTIONS} value={section} onChange={setSection} />
        </View>

        {section === 'today' ? (
          <>
            {quiet ? <Text style={s.note}>{t('No reminders. Take all the time you need.')}</Text> : (
              <>
                {newOwner ? <FirstWeek steps={steps} /> : <DueToday petId={pet.id} petName={pet.name} items={items} hasRoutine={setUp} />}
                <QuickLog petId={pet.id} />
                <RoutineCard pet={pet} items={items} />
                {items.length > 0 ? <Text style={s.note}>{prog.done} {t('of')} {prog.total} {t('done today')}</Text> : null}
              </>
            )}
          </>
        ) : null}

        {section === 'training' ? (
          <>
            {quiet ? <Text style={s.note}>{t('No reminders. Take all the time you need.')}</Text> : (
              <>
                <Pressable accessibilityRole="link" accessibilityLabel={`${t('Lesson')}: ${t(lesson.title)}, ${lesson.min} ${t('min')}`} onPress={() => go(lesson.href)} style={s.lesson}>
                  <Illustration name="treat" size={44} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.lessonK}>{t('Up next')} · {lesson.min} {t('min')}</Text>
                    <Text style={s.name}>{t(lesson.title)}</Text>
                  </View>
                  <ChevronRight size={18} color={colors.text3} />
                </Pressable>
                {programProgress(pet.id).map((g) => (
                  <View key={g.program.id} style={s.card}>
                    <Text style={s.h}>{g.program.name}</Text>
                    <Text accessibilityLiveRegion="polite" style={s.sub}>{g.done} of {g.total} sessions done</Text>
                    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: g.total, now: g.done }} style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface }}>
                      <View style={{ height: 10, borderRadius: 5, width: `${(g.done / g.total) * 100}%`, backgroundColor: accent.fill }} />
                    </View>
                    <Text style={s.src}>Each session your Pro finishes moves this forward.</Text>
                  </View>
                ))}
                <TrainingPlanCard petId={pet.id} />
                {homework.length > 0 ? (
                  <View style={{ marginHorizontal: 20, gap: 8 }}>
                    <Text accessibilityRole="header" style={s.h}>{t('Assigned by your trainer')}</Text>
                    <VerifiedBadge staffId="trainer-t01" />
                    {homework.map((h) => (
                      <Pressable key={h.id} accessibilityRole="link" accessibilityLabel={`${h.title}. Homework assigned by your trainer`} onPress={() => go(`/care/lesson/${h.slug}`)} style={s.lesson}>
                        <Text style={[s.name, { flex: 1 }]}>{h.title}</Text>
                        <Badge label="Start" tone="dark" />
                      </Pressable>
                    ))}
                  </View>
                ) : null}
                <View style={{ marginHorizontal: 20 }}><Button label="Open the learning path" variant="outline" height={48} fontSize={15} onPress={() => go(lessonsHref(pet.id))} /></View>
              </>
            )}
          </>
        ) : null}

        {section === 'records' ? (
          <>
            <NeedsAttentionCard householdId={hh} />
            <View style={s.card}>
              <Text accessibilityRole="header" style={s.h}>{t('Records')}</Text>
              <Text style={s.sub}>{sum.vaccines.ok} {t('of')} {sum.vaccines.total} {t('vaccines up to date')}</Text>
              <Text style={s.src}>{t('Dates come from what your vet entered. Not medical advice.')}</Text>
            </View>
            <View style={{ marginHorizontal: 20, gap: 8 }}>
              <Button label="Open health records" variant="dark" height={48} fontSize={15} onPress={() => go(healthHref(pet.id))} />
              <Button label="Pet ID and passport" variant="outline" height={48} fontSize={15} onPress={() => go(`/passport?pet=${pet.id}`)} />
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  profile: { marginHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 14, ...cardEdge },
  name: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  src: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  note: { marginHorizontal: 20, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2 },
  h: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 6, ...cardEdge },
  lesson: { marginHorizontal: 20, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sunnyTint, borderRadius: radius.xl, padding: 14 },
  lessonK: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 },
});
