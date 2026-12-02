import React from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Button } from '../Button';
import { ChevronRight } from '../Icons';
import { Card, H, MiniRing, Note, Row, StatusBadge, Strong, Sub } from './kit';
import { LicenceCard } from './LicenceCard';
import { Text } from '../ScaledText';
import { AttentionItem, healthSummary, needsAttentionForPet, useRecords } from '../../data/petRecords';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';
import type { HealthTab } from './useHealthPet';

/** Overview: status rings and the top three attention items, plus the license and quick cards. */
export function OverviewTab({ petId, petName, setTab, onShareProof, onPetId, onEmergencyCard }: { petId: string; petName: string; setTab: (t: HealthTab) => void; onShareProof: () => void; onPetId: () => void; onEmergencyCard: () => void }) {
  useRecords();
  const sum = healthSummary(petId);
  const items = needsAttentionForPet(petId).slice(0, 3);
  return (
    <View style={{ gap: 14 }}>
      <Card>
        <H>{petName}’s status</H>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <MiniRing value={sum.vaccines.ok} total={sum.vaccines.total} color={colors.sky} label="Vaccines" />
          <MiniRing value={sum.meds.ok} total={sum.meds.total} color={colors.leaf} label="Meds" />
          <MiniRing value={sum.docs.ok} total={sum.docs.total} color={colors.sunny} label="Documents" />
        </View>
      </Card>
      <Card>
        <H>Needs attention</H>
        {items.length === 0 ? <Sub>All clear. Nothing is due in the next 30 days.</Sub> : items.map((it) => <AttentionRow key={it.id} item={it} onOpen={() => (it.href.includes('tab=') ? setTab(it.href.split('tab=')[1] as HealthTab) : go(it.href))} />)}
        <Note>Due dates come from your vet’s records.</Note>
      </Card>
      <LicenceCard petId={petId} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Pet ID" variant="dark" flex height={52} fontSize={15} onPress={onPetId} />
        <Button label="Emergency card" variant="outline" flex height={52} fontSize={15} onPress={onEmergencyCard} />
      </View>
      <Button label="Share vaccine proof" variant="outline" height={52} fontSize={15} onPress={onShareProof} />
      <Button label={`${petName}’s resume for landlords`} variant="outline" height={52} fontSize={15} onPress={() => go(`/pets/${petId}/resume`)} />
    </View>
  );
}

export function AttentionRow({ item, onOpen }: { item: AttentionItem; onOpen: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${item.title}. ${item.sub}. ${item.action}`} onPress={onOpen} style={{ minHeight: 56, justifyContent: 'center' }}>
      <Row>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{item.title}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{item.sub}</Text>
        </View>
        <StatusBadge status={item.status} small />
        <ChevronRight size={16} color={colors.text3} />
      </Row>
    </Pressable>
  );
}
void Strong;
