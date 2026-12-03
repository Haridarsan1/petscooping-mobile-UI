import React from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { AdminShell } from '../../../src/components/AdminShell';
import { BackButton } from '../../../src/components/BackButton';
import { DemoTag, KV, LinkRow, Panel, Pill, checkTone } from '../../../src/components/admin/kit';
import { Text } from '../../../src/components/ScaledText';
import { daysFromToday } from '../../../src/data/today';
import { TODAY, dateLabel, routeFor, serviceName, useSchedule, visitsForPro } from '../../../src/data/schedule';
import { staffById } from '../../../src/data/staff';
import { colors, fonts, type } from '../../../src/theme';
import { staffCheckLabel, useRecords } from '../../../src/data/petRecords';

/** One team member: services, areas, checks, availability and the visits they have this week. */
export default function AdminStaffDetail() {
  useRecords();
  const { id } = useLocalSearchParams<{ id: string }>();
  const st = staffById(String(id));
  const { visits } = useSchedule();
  if (!st) {
    return (
      <AdminShell active="staff">
        <BackButton label="Back to staff" fallback="/admin/staff" />
        <Text accessibilityRole="header" style={type.h1}>Team member not found</Text>
      </AdminShell>
    );
  }
  const today = routeFor(st.id, TODAY, visits);
  const upcoming = visitsForPro(st.id, visits).filter((v) => daysFromToday(v.date) > 0 && v.status !== 'done').slice(0, 8);
  return (
    <AdminShell active="staff">
      <BackButton label="Back to staff" fallback="/admin/staff" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{st.label}</Text>
        <Pill text={st.role} tone="sage" />
        <DemoTag />
        <Pill text="Demo verification" tone="grey" />
      </View>
      <Panel title="Profile">
        <KV k="Provider" v={st.org} sub={st.org.startsWith('Demo partner') ? 'A demo partner business. The provider model is not decided.' : undefined} />
        <KV k="Services" v={st.services.map(serviceName).join(', ')} />
        <KV k="Service areas" v={st.areas.join(', ')} />
        <KV k="Rating" v={st.rating ? `${st.rating} of 5` : 'No visits yet'} sub={`${st.weeklyVisits} visits a week · demo data`} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingTop: 6 }}>
          <Pill text={`Documents: ${staffCheckLabel(st.id, 'docs', st.docs)}`} tone={checkTone(staffCheckLabel(st.id, 'docs', st.docs))} />
          <Pill text={`Background check: ${staffCheckLabel(st.id, 'background', st.background)}`} tone={checkTone(staffCheckLabel(st.id, 'background', st.background))} />
        </View>
      </Panel>
      <Panel title="Availability">
        {st.availability.map(([d, h]) => <KV key={d} k={d} v={h} />)}
      </Panel>
      <Panel title="Route today">
        {today.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No visits today.</Text> : null}
        {today.map((v) => <LinkRow key={v.id} label={`${v.time} · ${serviceName(v.service)}`} sub={`${v.who}${v.status === 'done' ? ' · completed' : ''}`} href={`/admin/customers/${v.household}`} />)}
      </Panel>
      <Panel title="Coming up">
        {upcoming.map((v) => <LinkRow key={v.id} label={`${dateLabel(v.date)} · ${v.time} · ${serviceName(v.service)}`} sub={v.who} href={`/admin/customers/${v.household}`} />)}
      </Panel>
    </AdminShell>
  );
}
