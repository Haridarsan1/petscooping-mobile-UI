import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { BackButton } from '../../../src/components/BackButton';
import { Badge } from '../../../src/components/Badge';
import { Button } from '../../../src/components/Button';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { Text } from '../../../src/components/ScaledText';
import { VerifiedBadge } from '../../../src/components/CareTeamSheet';
import { ShareSheet } from '../../../src/components/health/ShareSheet';
import { Card, H, Note, Row, StatusBadge, Strong, Sub } from '../../../src/components/health/kit';
import { api } from '../../../src/data/api';
import { petImages } from '../../../src/data/images';
import { DEMO_CERT, fmtDate, profileOf, vaccineStatus, vaccinesOf, docsOf, useRecords, licenceOf } from '../../../src/data/petRecords';
import { graduatedFor, useTraining } from '../../../src/data/trainingPlans';
import { useApi } from '../../../src/data/useApi';
import { staffLabel } from '../../../src/data/staff';
import { useTopPad } from '../../../src/nav';
import { colors, fonts, type } from '../../../src/theme';

/**
 * Pet resume for landlords: generated from the records (vaccines, training certificates, temperament, care team).
 * This screen is the preview; sharing opens an expiring link (demo). Nothing here is medical advice.
 */
export default function PetResume() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const petId = String(id);
  const top = useTopPad();
  const profile = useApi(() => api.getPetProfile(petId), [petId]);
  const [share, setShare] = useState(false);
  useRecords();
  useTraining();
  if (profile === undefined) return <ScreenSkeleton variant="detail" />;
  if (!profile) return <View style={{ flex: 1, backgroundColor: colors.cream, padding: 24, paddingTop: 80 }}><BackButton fallback="/pets" /><Text style={type.h1}>Pet not found</Text></View>;
  const { pet } = profile;
  const vs = vaccinesOf(petId).filter((v) => v.givenOn);
  const grads = graduatedFor(petId);
  const trainingDocs = docsOf(petId).filter((d) => d.type === 'training');
  const lic = licenceOf(petId);
  const p = profileOf(petId);
  const team = ['pro-a07', ...(pet.species === 'dog' ? ['trainer-t01'] : []), 'vet-v03'];
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <Row>
          <BackButton label="Back" fallback={`/pets/${petId}`} />
          <Text accessibilityRole="header" style={[type.h1, { flex: 1, fontSize: 26 }]}>Pet resume</Text>
        </Row>
        <Badge tone="gold" small label="Preview · check before sharing" />
        <Card>
          <Row>
            <Image source={petImages[pet.image]} style={{ width: 72, height: 72, borderRadius: 22 }} accessibilityLabel={pet.name} contentFit="cover" />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ fontFamily: fonts.headingBold, fontSize: 24, color: colors.charcoal }}>{pet.name}</Text>
              <Sub>{profile.subtitle}</Sub>
              {p ? <Note>Microchip {p.microchip}{lic ? ` · license ${lic.number}` : ''}</Note> : null}
            </View>
          </Row>
        </Card>
        <Card>
          <H>Vaccines</H>
          {vs.length === 0 ? <Sub>No vaccines recorded.</Sub> : vs.map((v) => <Row key={v.id}><Strong style={{ flex: 1, fontSize: 15 }}>{v.name}</Strong><Sub>{fmtDate(v.givenOn)}</Sub><StatusBadge small status={vaccineStatus(v)} /></Row>)}
          <Note>{DEMO_CERT}. Dates are from your vet’s records.</Note>
        </Card>
        <Card>
          <H>Training</H>
          {grads.length === 0 && trainingDocs.length === 0 ? <Sub>No certificates yet.</Sub> : null}
          {grads.map((g) => <Sub key={g.id}>• Graduated: {g.title}</Sub>)}
          {trainingDocs.map((d) => <Sub key={d.id}>• {d.title}</Sub>)}
        </Card>
        <Card>
          <H>Temperament</H>
          <Row style={{ flexWrap: 'wrap', gap: 6 }}>{profile.temperament.map((t) => <Badge key={t.label} label={t.label} tone={t.tone === 'gold' ? 'gold' : 'sage'} />)}</Row>
          <Sub>{profile.careNotes}</Sub>
        </Card>
        <Card>
          <H>Care team</H>
          {team.map((sid) => <Row key={sid} style={{ gap: 8, flexWrap: 'wrap' }}><Strong style={{ fontSize: 15 }}>{staffLabel(sid)}</Strong><VerifiedBadge staffId={sid} /></Row>)}
          <Note>Demo verification. Vet care is provided by independent licensed vets.</Note>
        </Card>
        <Button label="Share with an expiring link" height={54} fontSize={16} onPress={() => setShare(true)} />
      </ScrollView>
      <ShareSheet visible={share} onClose={() => setShare(false)} title="Share the resume" what={`${pet.name}’s resume for a landlord or property manager. They see a read-only demo copy until the link expires.`} onCreate={() => 'resume'} />
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.cream } });
