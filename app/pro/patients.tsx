import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { BackButton } from '../../src/components/BackButton';
import { Badge } from '../../src/components/Badge';
import { Text } from '../../src/components/ScaledText';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { EmptyState } from '../../src/components/EmptyState';
import { Card, Note, Row, Strong, Sub } from '../../src/components/health/kit';
import { petImages } from '../../src/data/images';
import { needsAttentionForPet, questionsOf, useRecords } from '../../src/data/petRecords';
import { patientsFor } from '../../src/data/vetPatients';
import { useAccount } from '../../src/data/session';
import { go, useTopPad } from '../../src/nav';
import { colors, type } from '../../src/theme';

/** Independent vet: the patient list. Only pets on this vet's own visits appear. */
export default function Patients() {
  const top = useTopPad();
  const me = useAccount();
  useRecords();
  const list = patientsFor(me?.id ?? 'vet-v03');
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 12 }} showsVerticalScrollIndicator={false}>
        <Row><BackButton label="Back to today" fallback="/pro" /><Text accessibilityRole="header" style={[type.h1, { fontSize: 26, flex: 1 }]}>Patients</Text></Row>
        <Note>Pets on your own visits. Independent licensed vets provide the clinical care.</Note>
        {list.length === 0 ? <EmptyState title="No patients yet" body="Pets appear here once a visit is assigned to you." /> : list.map((p) => {
          const att = needsAttentionForPet(p.petId).length;
          const open = questionsOf(p.petId).filter((q) => !q.answer).length;
          return (
            <Pressable key={p.petId} accessibilityRole="link" accessibilityLabel={`${p.name}, ${p.subtitle}. Open chart`} onPress={() => go(`/pro/patient/${p.petId}`)}>
              <Card>
                <Row>
                  {p.image ? <Image source={petImages[p.image]} style={{ width: 56, height: 56, borderRadius: 18 }} accessibilityLabel="" /> : null}
                  <View style={{ flex: 1, gap: 2 }}><Strong>{p.name}</Strong><Sub>{p.subtitle}</Sub></View>
                </Row>
                <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                  {att ? <Badge small tone="gold" label={`${att} due`} /> : <Badge small tone="sage" label="All current" />}
                  {open ? <Badge small tone="coral" label={`${open} owner question${open > 1 ? 's' : ''}`} /> : null}
                </Row>
              </Card>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
const s = StyleSheet.create({ root: { flex: 1, backgroundColor: colors.surface } });
