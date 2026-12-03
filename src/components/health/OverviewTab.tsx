import React, { useState } from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Button } from '../Button';
import { ChevronRight } from '../Icons';
import { Card, H, Row, StatusBadge, Strong, Sub } from './kit';
import { BodyMap, HealthShield, VaccineStamps } from './BodyMap';
import { Illustration, IllustrationName } from '../illustrations';
import { shieldItems } from '../../data/bodyMap';
import { isFarewell } from '../../data/appState';
import type { Pet } from '../../data/types';
import { LicenceCard } from './LicenceCard';
import { Text } from '../ScaledText';
import { AttentionItem, needsAttentionForPet, useRecords } from '../../data/petRecords';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';
import type { HealthTab } from './useHealthPet';

/** Overview: a health shield, the tappable body map, vaccine stamps and the top attention items. Few words, big visuals. */
export function OverviewTab({ pet, setTab, onShareProof, onPetId, onEmergencyCard }: { pet: Pick<Pet, 'id' | 'name' | 'image'>; setTab: (t: HealthTab) => void; onShareProof: () => void; onPetId: () => void; onEmergencyCard: () => void }) {
  useRecords();
  const [shieldOpen, setShieldOpen] = useState(false);
  const petId = pet.id;
  const petName = pet.name;
  const quiet = isFarewell(petId);
  const items = needsAttentionForPet(petId).slice(0, 3);
  return (
    <View style={{ gap: 14 }}>
      {quiet ? null : (
        <>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: shieldOpen }} accessibilityLabel="What the shield counts" onPress={() => setShieldOpen((o) => !o)}>
                <HealthShield petId={petId} />
              </Pressable>
              <View style={{ flex: 1 }}><VaccineStamps petId={petId} onOpen={() => setTab('vaccines')} /></View>
            </View>
            {shieldOpen ? (
              <View style={{ gap: 6, marginTop: 10 }} accessibilityLiveRegion="polite">
                {shieldItems(petId).map((it) => (
                  <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 36 }}>
                    <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: it.ok ? colors.leaf : colors.gold }} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{it.label}</Text>
                      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text2 }}>{it.detail} · {it.source}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </Card>
          <Card>
            <BodyMap pet={pet} onWeight={() => go(`/care/do/weight?pet=${petId}`)} onLog={() => setTab('monitoring')} />
          </Card>
        </>
      )}
      <Card>
        <Row><Illustration name="shield" size={28} /><H>Needs attention</H></Row>
        {items.length === 0 ? <Row><Illustration name="shield" size={36} /><Sub>All clear</Sub></Row> : items.map((it) => <AttentionRow key={it.id} item={it} onOpen={() => (it.href.includes('tab=') ? setTab(it.href.split('tab=')[1] as HealthTab) : go(it.href))} />)}
      </Card>
      <LicenceCard petId={petId} />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Button label="Pet ID" variant="dark" flex height={52} fontSize={15} onPress={onPetId} />
        <Button label="Emergency card" variant="outline" flex height={52} fontSize={15} onPress={onEmergencyCard} />
      </View>
      <Button label="Share vaccine proof" variant="outline" height={52} fontSize={15} onPress={onShareProof} />
      <Button label={`${petName}’s resume`} variant="outline" height={52} fontSize={15} onPress={() => go(`/pets/${petId}/resume`)} />
    </View>
  );
}

const ATTENTION_ART: Record<AttentionItem['kind'], IllustrationName> = { vaccine: 'syringe', med: 'pill', license: 'shield', 'rabies-license': 'shield' };

export function AttentionRow({ item, onOpen }: { item: AttentionItem; onOpen: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${item.title}. ${item.sub}. ${item.action}`} onPress={onOpen} style={{ minHeight: 56, justifyContent: 'center' }}>
      <Row>
        <Illustration name={ATTENTION_ART[item.kind]} size={36} />
        <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{item.short}</Text>
        <StatusBadge status={item.status} small />
        <ChevronRight size={16} color={colors.text3} />
      </Row>
    </Pressable>
  );
}
void Strong;
