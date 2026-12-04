import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../../src/components/AdminShell';
import { BottomSheet } from '../../../src/components/BottomSheet';
import { Button } from '../../../src/components/Button';
import { Chip } from '../../../src/components/Chip';
import { DemoTag, Field, LinkRow, Panel, Pill, checkTone } from '../../../src/components/admin/kit';
import { Text } from '../../../src/components/ScaledText';
import { useCan } from '../../../src/data/session';
import { STAFF, StaffRole, inviteStaff, staffStore } from '../../../src/data/staff';
import { serviceName } from '../../../src/data/schedule';
import { colors, fonts, type } from '../../../src/theme';
import { staffCheckLabel, useRecords } from '../../../src/data/petRecords';

/** Staff and partners: the care team by ID, with checks, services, areas and demo ratings. */
export default function AdminStaff() {
  useRecords();
  const canInvite = useCan('staff.invite');
  const [sheet, setSheet] = useState(false);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('Care Pro');
  const [sent, setSent] = useState<string | null>(null);
  const { invites } = staffStore.use();

  const overlay = (
    <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Invite team member">
      {sent ? (
        <>
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{sent}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3 }}>Nothing was sent. In the live app they would get a link to upload documents and start a background check.</Text>
          <Button label="Done" variant="dark" height={52} fontSize={15} onPress={() => setSheet(false)} />
        </>
      ) : (
        <>
          <Field accessibilityLabel="Email" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(['Care Pro', 'Groomer', 'Trainer', 'Independent vet'] as StaffRole[]).map((r) => <Chip key={r} label={r} selected={role === r} onPress={() => setRole(r)} square />)}
          </View>
          <Button label="Send invite" height={52} fontSize={15} disabled={!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)} onPress={() => { setSent(inviteStaff(email, role).note); setEmail(''); }} />
        </>
      )}
    </BottomSheet>
  );

  return (
    <AdminShell active="staff" overlay={overlay}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Staff & partners</Text>
          <DemoTag />
        <Pill text="Demo verification" tone="grey" />
        </View>
        <Button label="Invite team member" variant="outline" height={44} fontSize={14} disabled={!canInvite} onPress={() => { setSent(null); setSheet(true); }} />
      </View>
      {!canInvite ? <Pill text="View only: inviting needs the Operations admin" tone="gold" /> : null}
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3, maxWidth: 720 }}>
        Staff appear as roles or IDs only. Partner entries are demo businesses; the provider model is not decided. Clinical care is provided by independent licensed veterinarians.
      </Text>
      <Panel title={`${STAFF.length + invites.length} team members`}>
        {STAFF.map((s) => (
          <LinkRow
            key={s.id}
            href={`/admin/staff/${s.id}`}
            label={`${s.label} · ${s.role}`}
            sub={`${s.services.map(serviceName).join(', ')} · ZIPs ${s.areas.join(', ')} · ${s.org}\n${s.weeklyVisits} visits a week${s.rating ? ` · rating ${s.rating} (demo)` : ' · no visits yet'}`}
            right={<View style={{ gap: 4, alignItems: 'flex-end' }}><Pill text={`Docs: ${staffCheckLabel(s.id, 'docs', s.docs)}`} tone={checkTone(staffCheckLabel(s.id, 'docs', s.docs))} /><Pill text={`Background: ${staffCheckLabel(s.id, 'background', s.background)}`} tone={checkTone(staffCheckLabel(s.id, 'background', s.background))} /></View>}
          />
        ))}
        {invites.map((i) => <LinkRow key={i.id} label={`${i.email} · ${i.role}`} sub={i.note} right={<Pill text="Invited" tone="gold" />} />)}
      </Panel>
    </AdminShell>
  );
}
