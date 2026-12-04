import React from 'react';
import { View } from 'react-native';
import { Card, CredBadge, DemoVerified, H, Note, Row, Strong, Sub } from './kit';
import { Text } from '../ScaledText';
import { CRED_KIND_LABEL, credDisplay, credentialsFor, fmtDate, useRecords } from '../../data/petRecords';
import { colors, fonts } from '../../theme';

/** Own profile: state veterinary license (vet), voluntary certifications with CE hours (trainer), background check (Care Pro). */
export function CredentialCards({ staffId, role }: { staffId: string; role: 'vet' | 'trainer' | 'pro' | string }) {
  useRecords();
  const list = credentialsFor(staffId);
  const lic = list.filter((c) => c.kind === 'vet-license');
  const certs = list.filter((c) => c.kind === 'trainer-cert' || c.kind === 'groomer-cert');
  const bg = list.filter((c) => c.kind === 'background');
  const block = (title: string, items: typeof list, note: string) => items.length ? (
    <Card>
      <Row><H style={{ flex: 1 }}>{title}</H><DemoVerified small /></Row>
      {items.map((c) => (
        <View key={c.id} style={{ gap: 3 }}>
          <Row><Strong style={{ flex: 1, fontSize: 15 }}>{c.credential}</Strong><CredBadge display={credDisplay(c)} small /></Row>
          <Sub>{CRED_KIND_LABEL[c.kind]} · {c.issuer}</Sub>
          <Note>{c.number}{c.expiresOn ? ` · expires ${fmtDate(c.expiresOn)}` : ' · no expiry listed'}</Note>
          {c.ceHours ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>CE hours {c.ceHours.done}/{c.ceHours.need}</Text> : null}
          {c.reason ? <Note>Ops note: {c.reason}</Note> : null}
        </View>
      ))}
      <Note>{note}</Note>
    </Card>
  ) : null;
  return (
    <View style={{ gap: 12 }}>
      {role === 'vet' ? block('State veterinary license', lic, 'Demo verification. Vet licenses are issued by a state board; this app never looks one up.') : null}
      {role === 'trainer' ? block('Voluntary certifications', certs, 'Voluntary certifications (such as CCPDT, IAABC or KPA), not a government license. Demo verification.') : null}
      {certs.length && role !== 'trainer' ? block('Certificates (voluntary)', certs, 'Texas does not license groomers, so these are voluntary certificates, not a government license. Demo verification.') : null}
      {block('Background check', bg, 'Demo verification, no real screening is run.')}
    </View>
  );
}
