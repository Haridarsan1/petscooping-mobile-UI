import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from '../Icons';
import { PetSwitcher, useCurrentPet } from '../PetSwitcher';
import { BottomSheet } from '../BottomSheet';
import { BackButton } from '../BackButton';
import { Button } from '../Button';
import { Chip } from '../Chip';
import { EmptyState } from '../EmptyState';
import { ScreenSkeleton } from '../ScreenSkeleton';
import { Text } from '../ScaledText';
import { SlidingSegmentedControl } from '../motion/SlidingSegmentedControl';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { DocumentsTab } from './DocumentsTab';
import { Card, Note, Row, Strong, Sub , DemoQr } from './kit';
import { MedsTab } from './MedsTab';
import { MonitoringTab } from './MonitoringTab';
import { OverviewTab } from './OverviewTab';
import { EmergencyCardSheet, PetIdCard } from './PetIdCard';
import { VaccinesTab } from './VaccinesTab';
import { HEALTH_TABS, HealthTab, isHealthTab } from './useHealthPet';
import { useScreenState } from '../../data/demoState';
import { useT } from '../../data/i18n';
import { searchRecords, useRecords } from '../../data/petRecords';
import { useCan, useHouseholdId } from '../../data/session';
import { openEmergency } from '../../data/ui';
import { healthHref } from '../../data/healthLinks';
import { go, replace, useTopPad } from '../../nav';
import { colors, fonts, type } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

/**
 * Health hub: Overview, Vaccines, Meds, Monitoring and Documents for each pet. Due dates and healthy ranges are
 * only what a vet entered. Nothing here is medical advice.
 */
/** The health hub for one pet. It lives at /pets/[id]/records, with ?tab= naming the section; Back returns to Pets. */
export function HealthHubScreen({ petId: urlPetId, tab: urlTab }: { petId: string; tab?: string }) {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const hh = useHouseholdId();
  const tr = useT();
  const { pets: allPets, setPetId: setCurPet, household } = useCurrentPet();
  const curPet = allPets.find((p) => p.id === urlPetId);
  const mode = useScreenState();
  const winW = useWindowDimensions().width;
  const narrow = winW < 360;
  const canLog = useCan('health.view');
  useRecords();
  const petId = urlPetId;
    const [tab, setTab] = useState<HealthTab>(isHealthTab(urlTab) ? urlTab : 'overview');
  const [q, setQ] = useState('');
  const tabScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [tabBox, setTabBox] = useState({ view: 0, content: 0, x: 0 });
  const tabsMore = tabBox.content > tabBox.view + 2 && tabBox.x < tabBox.content - tabBox.view - 6;
  const [proof, setProof] = useState(false);
  const [idSheet, setIdSheet] = useState(false);
  const [emg, setEmg] = useState(false);
  // follow the ?tab= link when it changes while the screen is open (Needs attention, search, scenarios)
  const [seenTab, setSeenTab] = useState(urlTab);
  if (seenTab !== urlTab) {
    setSeenTab(urlTab);
    if (isHealthTab(urlTab)) setTab(urlTab);
  }

  if (!household || !curPet || mode === 'loading') return <ScreenSkeleton variant="health" />;
  const pet = curPet;
  const hits = searchRecords(petId, q);
  const stageLabel = pet.stage === 'young' ? 'New pet stage' : pet.stage === 'senior' ? 'Senior stage' : 'Adult stage';

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 48, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Row>
          <BackButton label="Back to Pets" fallback="/pets" />
          <Text accessibilityRole="header" style={[type.h1, { flex: 1, fontSize: 24 }]}>{tr('Health')}</Text>
          <PetSwitcher pets={allPets} current={pet} onPick={(id) => { setCurPet(id); setQ(''); replace(healthHref(id, tab)); }} />
        </Row>
        <Row>
          <Chip label={tr('Emergency help')} onPress={openEmergency} />
        </Row>

        <TextInput accessibilityLabel={`Search ${pet.name}'s records`} value={q} onChangeText={setQ} placeholder={`Search ${pet.name}’s records`} placeholderTextColor={colors.placeholder} style={s.search} returnKeyType="search" />
        {q.trim() ? (
          <Card>
            <Strong>{hits.length} result{hits.length === 1 ? '' : 's'}</Strong>
            {hits.length === 0 ? <Sub>Nothing matches “{q}”.</Sub> : hits.map((h) => (
              <Pressable key={h.id} accessibilityRole="link" accessibilityLabel={`${h.group}: ${h.title}. ${h.sub}`} onPress={() => { setTab(h.tab); setQ(''); }} style={{ minHeight: 52, justifyContent: 'center' }}>
                <Strong style={{ fontSize: 15 }}>{h.title}</Strong>
                <Note>{h.group} · {h.sub}</Note>
              </Pressable>
            ))}
          </Card>
        ) : null}

        <View>
          <ScrollView ref={tabScroll} horizontal showsHorizontalScrollIndicator={false} scrollEventThrottle={32}
            onLayout={(e) => setTabBox((t) => ({ ...t, view: e.nativeEvent.layout.width }))}
            onContentSizeChange={(w) => setTabBox((t) => ({ ...t, content: w }))}
            onScroll={(e) => setTabBox((t) => ({ ...t, x: e.nativeEvent.contentOffset.x }))}>
            <View style={{ width: Math.max(winW - 40, 330) }}><SlidingSegmentedControl compact label={tr('Health sections')} options={HEALTH_TABS.map(([id, l]) => [id, winW < 420 && id === 'documents' ? tr('Docs') : tr(l)] as [HealthTab, string])} value={tab} onChange={setTab} /></View>
          </ScrollView>
          {tabsMore ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Show more sections" onPress={() => tabScroll.current?.scrollToEnd({ animated: !reduce })} style={s.tabFade}>
              <LinearGradient pointerEvents="none" colors={['transparent', colors.cream]} start={{ x: 0, y: 0 }} end={{ x: 0.55, y: 0 }} style={StyleSheet.absoluteFill} />
              <ChevronRight size={18} color={colors.text2} strokeWidth={2.6} />
            </Pressable>
          ) : null}
        </View>

        {mode === 'empty' ? (
          <EmptyState title="No health records yet" body="Vaccines and medicine reminders show up here." action="Message the care team" onAction={() => go('/chat')} />
        ) : (
          <Animated.View key={`${tab}-${petId}`} entering={reduce ? undefined : FadeInDown.duration(220)} style={{ gap: 14 }}>
            {tab === 'overview' ? <OverviewTab pet={pet} setTab={setTab} onShareProof={() => setProof(true)} onPetId={() => setIdSheet(true)} onEmergencyCard={() => setEmg(true)} /> : null}
            {tab === 'vaccines' ? <VaccinesTab petId={petId} petName={pet.name} /> : null}
            {tab === 'meds' ? <MedsTab petId={petId} petName={pet.name} /> : null}
            {tab === 'monitoring' ? <MonitoringTab petId={petId} petName={pet.name} stageLabel={stageLabel} ageLabel={pet.ageLabel} canLog={canLog} /> : null}
            {tab === 'documents' ? <DocumentsTab petId={petId} petName={pet.name} /> : null}
          </Animated.View>
        )}

        <Note>{tr('Records come from independent licensed vets. This app does not give medical advice.')}</Note>
        <Button label={tr('Message the care team')} variant="outline" height={48} fontSize={15} onPress={() => go('/chat')} />
      </ScrollView>

      <BottomSheet visible={proof} onClose={() => setProof(false)} title={`${pet.name}’s vaccine proof`}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <Sub style={{ textAlign: 'center' }}>For daycare, boarding or a groomer. The link works for 7 days.</Sub>
          <DemoQr />
          <Button label="Copy share link" height={52} fontSize={16} style={{ alignSelf: 'stretch' }} onPress={() => setProof(false)} />
          <Note>Demo code, not a working link</Note>
        </View>
      </BottomSheet>
      <BottomSheet visible={idSheet} onClose={() => setIdSheet(false)} title={`${pet.name}’s Pet ID`}>
        <PetIdCard petId={petId} image={pet.image} breed={pet.breed} />
      </BottomSheet>
      <EmergencyCardSheet petId={petId} visible={emg} onClose={() => setEmg(false)} />
    </View>
  );
}
void ZoomIn;

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  tabFade: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 56, alignItems: 'flex-end', justifyContent: 'center', paddingRight: 8 },
  search: { height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.card, paddingHorizontal: 18, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal },
});
