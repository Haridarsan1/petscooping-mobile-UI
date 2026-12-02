import React, { useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from '../src/components/Icons';
import { BackButton } from '../src/components/BackButton';
import { BottomSheet } from '../src/components/BottomSheet';
import { Button } from '../src/components/Button';
import { Chip } from '../src/components/Chip';
import { EmptyState } from '../src/components/EmptyState';
import { ScreenSkeleton } from '../src/components/ScreenSkeleton';
import { Text } from '../src/components/ScaledText';
import { SlidingSegmentedControl } from '../src/components/motion/SlidingSegmentedControl';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { DocumentsTab } from '../src/components/health/DocumentsTab';
import { Card, Note, Row, Strong, Sub } from '../src/components/health/kit';
import { MedsTab } from '../src/components/health/MedsTab';
import { MonitoringTab } from '../src/components/health/MonitoringTab';
import { OverviewTab } from '../src/components/health/OverviewTab';
import { EmergencyCardSheet, PetIdCard } from '../src/components/health/PetIdCard';
import { VaccinesTab } from '../src/components/health/VaccinesTab';
import { HEALTH_TABS, HealthTab, isHealthTab } from '../src/components/health/useHealthPet';
import { api } from '../src/data/api';
import { HOUSEHOLD_PETS } from '../src/data/accounts';
import { useScreenState } from '../src/data/demoState';
import { useT } from '../src/data/i18n';
import { petImages } from '../src/data/images';
import { searchRecords, useRecords } from '../src/data/petRecords';
import { useCan, useHouseholdId } from '../src/data/session';
import { useApi } from '../src/data/useApi';
import { openEmergency } from '../src/data/ui';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, type } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';
import { DemoQr } from '../src/components/health/kit';

/**
 * Health hub: Overview, Vaccines, Meds, Monitoring and Documents for each pet. Due dates and healthy ranges are
 * only what a vet entered. Nothing here is medical advice.
 */
export default function HealthHub() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const hh = useHouseholdId();
  const tr = useT();
  const params = useLocalSearchParams<{ tab?: string; pet?: string }>();
  const household = useApi(() => api.getHousehold(), []);
  const mode = useScreenState();
  const winW = useWindowDimensions().width;
  const narrow = winW < 360;
  const canLog = useCan('health.view');
  useRecords();
  const petIds = HOUSEHOLD_PETS[hh];
  const [petId, setPetId] = useState(petIds.includes(String(params.pet)) ? String(params.pet) : petIds[0]);
  const [tab, setTab] = useState<HealthTab>(isHealthTab(params.tab) ? params.tab : 'overview');
  const [q, setQ] = useState('');
  const tabScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [tabBox, setTabBox] = useState({ view: 0, content: 0, x: 0 });
  const tabsMore = tabBox.content > tabBox.view + 2 && tabBox.x < tabBox.content - tabBox.view - 6;
  const [proof, setProof] = useState(false);
  const [idSheet, setIdSheet] = useState(false);
  const [emg, setEmg] = useState(false);
  // follow the ?tab= and ?pet= links (Needs attention, search, scenarios) when they change while the screen is open
  const [seen, setSeen] = useState({ tab: params.tab, pet: params.pet });
  if (seen.tab !== params.tab || seen.pet !== params.pet) {
    setSeen({ tab: params.tab, pet: params.pet });
    if (isHealthTab(params.tab)) setTab(params.tab);
    if (params.pet && petIds.includes(String(params.pet))) setPetId(String(params.pet));
  }

  if (!household || mode === 'loading') return <ScreenSkeleton variant="health" />;
  const pet = household.pets.find((p) => p.id === petId) ?? household.pets[0];
  const hits = searchRecords(petId, q);
  const stageLabel = pet.stage === 'young' ? 'New pet stage' : pet.stage === 'senior' ? 'Senior stage' : 'Adult stage';

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 48, gap: 14 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Row>
          <BackButton label="Back to Home" fallback="/" />
          <Text accessibilityRole="header" style={[type.h1, { flex: 1 }]}>{tr('Health')}</Text>
          <Chip label={narrow ? tr('Help') : tr('Emergency')} onPress={openEmergency} />
        </Row>

        {petIds.length > 1 ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {household.pets.filter((p) => petIds.includes(p.id)).map((p) => <Chip key={p.id} role="radio" label={p.name} selected={p.id === petId} onPress={() => { setPetId(p.id); setQ(''); }} left={<Image source={petImages[p.image]} style={{ width: 28, height: 28, borderRadius: 14 }} accessibilityLabel="" />} />)}
          </View>
        ) : null}

        <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)}>
          <Card tone="dark">
            <Row>
              <Image source={petImages[pet.image]} style={{ width: 52, height: 52, borderRadius: 16 }} accessibilityLabel={pet.name} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.onFill }}>{pet.name}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>{pet.breed}{pet.ageLabel ? ` · ${pet.ageLabel}` : ''}</Text>
              </View>
            </Row>
          </Card>
        </Animated.View>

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
            {tab === 'overview' ? <OverviewTab petId={petId} petName={pet.name} setTab={setTab} onShareProof={() => setProof(true)} onPetId={() => setIdSheet(true)} onEmergencyCard={() => setEmg(true)} /> : null}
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
