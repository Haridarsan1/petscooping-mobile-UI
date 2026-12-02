import React from 'react';
import { View } from 'react-native';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Badge } from './Badge';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { CredBadge, DemoVerified, Note, Row, Strong, Sub } from './health/kit';
import { careTeamStore, closeStaff, openStaff } from '../data/careTeamUi';
import { CRED_KIND_LABEL, credDisplay, credentialsFor, fmtDate, isVerifiedStaff, staffVerification, useRecords } from '../data/petRecords';
import { staffById } from '../data/staff';
import { serviceName } from '../data/schedule';
import { go } from '../nav';
import { colors, fonts } from '../theme';

/** "Verified care team" badge: tap to open the profile sheet. Verification is simulated (Demo verification). */
export function VerifiedBadge({ staffId, small = true }: { staffId: string; small?: boolean }) {
  useRecords();
  const v = staffVerification(staffId);
  const ok = isVerifiedStaff(staffId);
  const s = staffById(staffId);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${s?.label ?? staffId}: ${ok ? 'Verified care team' : 'Verification ' + v}. Demo verification. Opens profile`} onPress={() => openStaff(staffId)} style={{ alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        <Badge small={small} label={ok ? 'Verified care team' : `Verification ${v}`} tone={ok ? 'sage' : 'gold'} />
        <Badge small={small} label="Demo verification" tone="sky" />
      </View>
    </Pressable>
  );
}

/** Role, credentials, verification status and services for one care-team member. Mounted once in PhoneFrame. */
export function CareTeamSheet() {
  const { staffId } = careTeamStore.use();
  useRecords();
  const s = staffId ? staffById(staffId) : null;
  const creds = staffId ? credentialsFor(staffId) : [];
  return (
    <BottomSheet visible={!!s} onClose={closeStaff} title={s?.label ?? ''} snap="half">
      {s ? (
        <View style={{ gap: 12 }}>
          <Row style={{ flexWrap: 'wrap', gap: 8 }}>
            <Badge label={s.role} tone="neutral" />
            <CredBadge display={staffVerification(s.id)} />
            <DemoVerified />
          </Row>
          <Sub>{s.role === 'Independent vet' ? 'Independent licensed veterinarian. Clinical care comes from them, not PawKeep.' : s.org}</Sub>
          <Strong>Services</Strong>
          <Sub>{s.services.map((x) => serviceName(x)).join(' · ')}</Sub>
          <Strong>Credentials</Strong>
          {creds.length === 0 ? <Sub>None on file.</Sub> : creds.map((c) => (
            <View key={c.id} style={{ gap: 2 }}>
              <Row><Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{c.credential}</Text><CredBadge display={credDisplay(c)} small /></Row>
              <Sub>{CRED_KIND_LABEL[c.kind]} · {c.issuer}</Sub>
              <Note>{c.number}{c.expiresOn ? ` · expires ${fmtDate(c.expiresOn)}` : ''}</Note>
            </View>
          ))}
          <Note>Trainer credentials are voluntary certifications, not a government license. Every check here is simulated (Demo verification).</Note>
          <Button label="Message the care team" variant="outline" height={48} fontSize={15} onPress={() => { closeStaff(); go('/chat'); }} />
          <Button label="Close" variant="dark" height={48} fontSize={15} onPress={closeStaff} />
        </View>
      ) : null}
    </BottomSheet>
  );
}
