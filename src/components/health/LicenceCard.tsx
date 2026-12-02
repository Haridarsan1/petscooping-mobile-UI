import React, { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Card, H, Note, Row, StatusBadge, Strong, Sub } from './kit';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { LICENSE_NOTE, fmtDate, licenceCheck, licenceOf, petName, renewLicence, useRecords } from '../../data/petRecords';
import { can } from '../../data/permissions';
import { useAccount } from '../../data/session';
import { openAskOwner, pushToast } from '../../data/ui';
import { colors, fonts } from '../../theme';

const CHECKLIST = ['A current rabies vaccine on record, if your area asks for one', 'Your last license or tag number', 'Microchip number (in Pet ID)', 'Payment for the fee your area sets'];

/** License tracker: current license, renewal reminder, the rabies check and a renew checklist. Rules vary by place, so we never state them. */
export function LicenceCard({ petId }: { petId: string }) {
  useRecords();
  const me = useAccount();
  const [open, setOpen] = useState(false);
  const l = licenceOf(petId);
  const lc = licenceCheck(petId);
  if (!l || !lc) return null;
  const search = `https://www.google.com/search?q=${encodeURIComponent('dog or cat license renewal in my city or county')}`;
  const openSearch = () => (Platform.OS === 'web' ? (globalThis as { open?: (u: string, t: string, f: string) => void }).open?.(search, '_blank', 'noopener') : Linking.openURL(search).catch(() => {}));
  return (
    <Card>
      <Row>
        <H style={{ flex: 1 }}>{petName(petId)}’s license</H>
        <StatusBadge status={lc.status} label={lc.blocked ? 'Rabies check' : undefined} />
      </Row>
      <Sub>{l.number} · {l.issuer}</Sub>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: lc.blocked ? colors.coral : colors.charcoal }}>{lc.message}</Text>
      <Note>Issued {fmtDate(l.issuedOn)} · expires {fmtDate(l.expiresOn)}. {LICENSE_NOTE}</Note>
      <Button label={lc.status === 'ok' && !lc.blocked ? 'Renewal checklist' : 'Renew'} variant="dark" height={48} fontSize={15} onPress={() => setOpen(true)} />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title="Renew the license">
        <Sub>{LICENSE_NOTE}</Sub>
        {CHECKLIST.map((c, i) => (
          <Row key={c} style={{ gap: 10 }}>
            <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: i === 0 ? (lc.blocked ? colors.pinkTint : colors.leafTint) : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: i === 0 ? (lc.blocked ? colors.coral : colors.leafInk) : colors.text3 }}>{i === 0 ? (lc.blocked ? '!' : '✓') : i + 1}</Text>
            </View>
            <Strong style={{ flex: 1, fontSize: 15 }}>{c}</Strong>
          </Row>
        ))}
        {lc.blocked ? <Note>Your vet needs to record a current rabies vaccine first. Message the care team or contact your vet.</Note> : null}
        <Pressable accessibilityRole="link" onPress={openSearch} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.coral }}>Find your city’s licensing page</Text>
        </Pressable>
        <Button label="Mark as renewed (demo)" height={52} fontSize={16} disabled={lc.blocked} onPress={() => {
          if (!can(me, 'documents.manage')) { setOpen(false); openAskOwner('renew the license'); return; }
          if (renewLicence(petId)) { pushToast('License renewed (demo)'); setOpen(false); }
        }} />
        <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={() => setOpen(false)} />
      </BottomSheet>
    </Card>
  );
}
