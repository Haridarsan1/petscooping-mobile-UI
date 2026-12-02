import React, { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Button } from '../Button';
import { BottomSheet } from '../BottomSheet';
import { FlipCard } from '../motion/FlipCard';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Badge } from '../Badge';
import { Note, Row, Strong, Sub } from './kit';
import { ShareSheet } from './ShareSheet';
import { Text } from '../ScaledText';
import { petImages } from '../../data/images';
import { LICENSE_NOTE, fmtDate, licenceOf, medsOf, petName as nameOf, profileOf, rabiesCurrent, shareDocument, useRecords, vaccinesOf } from '../../data/petRecords';
import { pushToast } from '../../data/ui';
import { colors, fonts } from '../../theme';
import type { Pet } from '../../data/types';
import { useTourTarget } from '../demo/useTourTarget';

/** Flippable Pet ID: front has photo, name, microchip and the license and rabies tag; back has the vet, allergies, meds and emergency vet. */
export function PetIdCard({ petId, image, breed }: { petId: string; image: Pet['image']; breed?: string }) {
  useRecords();
  const [flip, setFlip] = useState(false);
  const [share, setShare] = useState(false);
  const tourId = useTourTarget('pet-id');
  const p = profileOf(petId);
  const lic = licenceOf(petId);
  const rab = vaccinesOf(petId).find((v) => v.name === 'Rabies');
  const name = nameOf(petId);
  if (!p) return null;
  const download = () => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const c = document.createElement('canvas'); c.width = 900; c.height = 560;
      const g = c.getContext('2d');
      if (g) {
        g.fillStyle = '#232326'; g.fillRect(0, 0, 900, 560);
        g.fillStyle = '#FFFFFF'; g.font = '700 54px sans-serif'; g.fillText(`${name} · Pet ID`, 48, 110);
        g.font = '500 30px sans-serif';
        [`Microchip ${p.microchip}`, lic ? `License ${lic.number}` : 'No license on file', `Rabies ${rab?.givenOn ? `given ${fmtDate(rab.givenOn)}` : 'not recorded'}`, `Vet: ${p.vetContact}`, `Allergies: ${p.allergies.join(', ')}`, 'DEMO · not valid'].forEach((t, i) => g.fillText(t, 48, 190 + i * 56));
        const a = document.createElement('a'); a.download = `${name.toLowerCase()}-pet-id-demo.png`; a.href = c.toDataURL('image/png'); a.click();
      }
    }
    pushToast('Pet ID image saved (demo)');
  };
  return (
    <View style={{ gap: 10 }} {...(tourId as object)}>
      <Pressable accessibilityRole="button" accessibilityLabel={flip ? `Show the front of ${name}’s Pet ID` : `Flip ${name}’s Pet ID`} onPress={() => setFlip((f) => !f)} scaleTo={0.98}>
        <FlipCard flipped={flip} style={{ height: 244 }}
          front={
            <View style={[s.card, { backgroundColor: colors.inverse }]}>
              <Row style={{ alignItems: 'flex-start' }}>
                <Image source={petImages[image]} style={s.photo} accessibilityLabel={name} contentFit="cover" />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: fonts.headingBold, fontSize: 22, color: colors.onFill }}>{name}</Text>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{breed ?? 'Pet'} · PawKeep Pet ID</Text>
                  <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.onFill }}>Microchip {p.microchip}</Text>
                </View>
              </Row>
              <Row style={{ flexWrap: 'wrap', gap: 6 }}>
                <Badge small tone={lic ? 'light' : 'neutral'} label={lic ? `License ${lic.number}` : 'No license'} />
                <Badge small tone={rabiesCurrent(petId) ? 'leaf' : 'gold'} label={rabiesCurrent(petId) ? `Rabies ${fmtDate(rab?.nextDue)}` : 'Rabies due'} />
                <Badge small tone="sky" label="DEMO · not valid" />
              </Row>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>Tap to flip</Text>
            </View>
          }
          back={
            <View style={[s.card, { backgroundColor: colors.sageLight }]}>
              <Text style={s.k}>Vet</Text><Text style={s.v}>{p.vetContact}</Text>
              <Text style={s.k}>Allergies</Text><Text style={s.v}>{p.allergies.join(', ')}</Text>
              <Text style={s.k}>Medicines</Text><Text style={s.v} numberOfLines={2}>{medsOf(petId).map((m) => m.name).join(', ') || 'None'}</Text>
              <Text style={s.k}>Emergency vet</Text><Text style={s.v}>{p.emergencyVet}</Text>
            </View>
          }
        />
      </Pressable>
      <Row style={{ gap: 8 }}>
        <Button label="Share" variant="dark" flex height={48} fontSize={15} onPress={() => setShare(true)} />
        <Button label="Download image" variant="outline" flex height={48} fontSize={15} onPress={download} />
      </Row>
      <Note>{LICENSE_NOTE} Demo card, not an official ID.</Note>
      <ShareSheet visible={share} onClose={() => setShare(false)} title={`Share ${name}’s Pet ID`} what="A sitter, groomer or daycare can open a read-only demo copy until the link expires." onCreate={() => 'petid'} />
    </View>
  );
}

/** One-tap emergency card for a sitter: vet, emergency vet, allergies, medicines and a PawKeep reminder that it is not an emergency service. */
export function EmergencyCardSheet({ petId, visible, onClose }: { petId: string; visible: boolean; onClose: () => void }) {
  useRecords();
  const [share, setShare] = useState(false);
  const p = profileOf(petId);
  const name = nameOf(petId);
  return (
    <BottomSheet visible={visible} onClose={onClose} title={`${name}’s emergency card`}>
      {p ? (
        <View style={{ gap: 8 }}>
          <View style={{ backgroundColor: colors.goldTint, borderRadius: 14, padding: 12 }}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark }}>PawKeep is not an emergency service. Call your vet or an emergency vet.</Text></View>
          <Strong>Emergency vet</Strong><Sub>{p.emergencyVet}</Sub>
          <Strong>Regular vet</Strong><Sub>{p.vetContact}</Sub>
          <Strong>Allergies</Strong><Sub>{p.allergies.join(', ')}</Sub>
          <Strong>Medicines</Strong><Sub>{medsOf(petId).map((m) => `${m.name} (${m.dose})`).join('; ') || 'None'}</Sub>
          <Strong>Microchip</Strong><Sub>{p.microchip}</Sub>
          <Note>Demo numbers, not real contacts.</Note>
          <Button label="Share with a sitter" variant="dark" height={52} fontSize={16} onPress={() => setShare(true)} />
          <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={onClose} />
          <ShareSheet visible={share} onClose={() => setShare(false)} title="Share the emergency card" what="A sitter gets a read-only demo copy until the link expires." onCreate={() => 'emergency'} />
        </View>
      ) : null}
    </BottomSheet>
  );
}
const s = StyleSheet.create({
  card: { flex: 1, borderRadius: 24, padding: 16, gap: 8, justifyContent: 'space-between', borderBottomWidth: 5, borderBottomColor: colors.lip },
  photo: { width: 72, height: 72, borderRadius: 20 },
  k: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.sageDark },
  v: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.charcoal },
});
void shareDocument;
