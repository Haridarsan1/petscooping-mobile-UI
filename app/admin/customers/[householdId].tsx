import React, { useState } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { useLocalSearchParams } from 'expo-router';
import { AdminShell } from '../../../src/components/AdminShell';
import { DemoTag, Field, KV, LinkRow, Panel, Pill } from '../../../src/components/admin/kit';
import { Button } from '../../../src/components/Button';
import { Text } from '../../../src/components/ScaledText';
import { CHAT_ROLES, ChatRole } from '../../../src/data/appContent';
import { addCareNote, notesStore } from '../../../src/data/careNotes';
import { caseStore, openCase } from '../../../src/data/caseStore';
import { chatStore, coordinatorReply } from '../../../src/data/chatStore';
import { hasFarewellCase, issuesFor, membersFor, planStatus, quoteFor, timelineFor } from '../../../src/data/customerView';
import { directoryFor } from '../../../src/data/households';
import { proStore } from '../../../src/data/proStore';
import { WEEK_DATES, dateLabel, customerVisits, reassign, scheduleStore, serviceName, sameDate } from '../../../src/data/schedule';
import { profileStore } from '../../../src/data/profileStore';
import { staffLabel } from '../../../src/data/staff';
import { timelineStore } from '../../../src/data/timeline';
import { planStore } from '../../../src/data/planStore';
import { useAccount, useCan } from '../../../src/data/session';
import { HouseholdId } from '../../../src/data/accounts';
import { complianceFor, flaggedSymptoms, licenceOf, profileOf, useRecords } from '../../../src/data/petRecords';
import { BackButton } from '../../../src/components/BackButton';
import { colors, fonts, type } from '../../../src/theme';

/** One page for everything about a household, with actions limited by permission. */
export default function AdminCustomer() {
  const { householdId } = useLocalSearchParams<{ householdId: string }>();
  const dir = directoryFor(String(householdId));
  const { width } = useWindowDimensions();
  const me = useAccount();
  const canMsg = useCan('customers.message');
  const canNote = useCan('customers.note');
  const canMove = useCan('customers.reschedule');
  const canCase = useCan('farewell.cases');
  const [msg, setMsg] = useState('');
  const [note, setNote] = useState('');
  const [pickVisit, setPickVisit] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  useRecords(); scheduleStore.use(); chatStore.use(); notesStore.use(); caseStore.use(); proStore.use(); timelineStore.use(); profileStore.use(); planStore.get();

  if (!dir) {
    return (
      <AdminShell active="customers">
        <BackButton label="Back to customers" fallback="/admin/customers" />
        <Text accessibilityRole="header" style={type.h1}>Household not found</Text>
      </AdminShell>
    );
  }
  const key = dir.key;
  const wide = width >= 1100;
  const quote = quoteFor(key);
  const visits = customerVisits(key);
  const hasChat = key === 'rivera' || key === 'lee';
  const thread = hasChat ? chatStore.get().threads[key as HouseholdId] : [];
  const issues = issuesFor(key);
  const notes = notesStore.get().notes.filter((n) => n.household === key);
  const move = [...visits.today, ...visits.upcoming].find((v) => v.id === pickVisit);
  const by = me?.name ?? 'Care team';

  return (
    <AdminShell active="customers">
      <BackButton label="Back to customers" fallback="/admin/customers" />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>{dir.label}</Text>
        <Pill text={planStatus(key)} tone={hasFarewellCase(key) ? 'sage' : 'grey'} />
        {issues.length ? <Pill text={`${issues.length} open ${issues.length === 1 ? 'issue' : 'issues'}`} tone="pink" /> : null}
        <DemoTag />
      </View>
      {flash ? <View accessibilityLiveRegion="polite" accessibilityRole="alert" style={{ backgroundColor: colors.sageLight, borderRadius: 14, padding: 12 }}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>{flash}</Text></View> : null}

      <View style={{ flexDirection: wide ? 'row' : 'column', gap: 18, alignItems: 'flex-start' }}>
        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', gap: 18 }}>
          <Panel title="Members and roles">
            {membersFor(key).map((m) => <KV key={m.name} k={m.role} v={m.name} sub={[m.email, m.status].filter(Boolean).join(' · ') || undefined} />)}
            <KV k="Address" v={dir.address} sub={`ZIP ${dir.zip} · customer since ${dir.since}`} />
          </Panel>

          <Panel title="Pets">
            {dir.pets.map((p) => <KV key={p.id} k={p.stage === 'senior' ? 'Senior' : p.stage === 'young' ? 'New pet' : 'Adult'} v={`${p.name} · ${p.breed}`} sub={p.note} />)}
          </Panel>

          <Panel title="Pet compliance" right={<Pill text="Demo data" tone="gold" />}>
            {dir.pets.filter((p) => profileOf(p.id)).length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No health records for this household in the demo.</Text> : null}
            {dir.pets.filter((p) => profileOf(p.id)).map((p) => {
              const issues = complianceFor(p.id);
              return <KV key={p.id} k={p.name} v={issues.length ? issues.map((i) => i.label).join(' · ') : 'Rabies and license current'} sub={licenceOf(p.id) ? `License ${licenceOf(p.id)!.number} · rules vary by city or county` : 'No license on file'} />;
            })}
            {flaggedSymptoms().filter((f) => dir.pets.some((p) => p.id === f.petId)).map((f) => <KV key={f.id} k="Flagged" v={`${f.kinds.join(', ')}${f.note ? `: ${f.note}` : ''}`} sub="Owner symptom log · not medical advice" />)}
          </Panel>

          <Panel title="Current plan" right={<Pill text="Demonstration pricing" tone="gold" />}>
            <KV k="Monthly" v={`$${quote.total}/month`} sub={`${quote.serviceCount} ${quote.serviceCount === 1 ? 'service' : 'services'}`} />
            {quote.lines.map((l) => <KV key={l.key} k={l.name} v={`$${l.amount}`} sub={l.detail} />)}
          </Panel>

          <Panel title="Visits">
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>Today and upcoming</Text>
            {[...visits.today, ...visits.upcoming].length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>None scheduled.</Text> : null}
            {[...visits.today, ...visits.upcoming].map((v) => (
              <LinkRow key={v.id} label={v.title} sub={`${v.when} · ${v.time} · ${staffLabel(v.proId)}${v.status === 'done' ? ' · completed' : ''}`}
                right={canMove && v.status !== 'done' ? <Button label="Reschedule" variant="outline" height={44} fontSize={13} onPress={() => setPickVisit(pickVisit === v.id ? null : v.id)} /> : undefined} />
            ))}
            {move ? (
              <View style={{ gap: 8, backgroundColor: colors.surface, borderRadius: 14, padding: 12 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Move “{move.title}” to:</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {WEEK_DATES.filter((d) => !sameDate(d, move.date) && !(d.m === 11 && d.d === 27)).map((d) => (
                    <Pressable key={`${d.m}-${d.d}`} accessibilityRole="button" accessibilityLabel={`Move to ${dateLabel(d)}`} onPress={() => { const r = reassign(move.id, { date: d, actor: by }); setFlash(r.ok ? `Moved to ${dateLabel(d)}. The household gets one notification.` : r.conflict ?? ''); setPickVisit(null); }} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{dateLabel(d)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : null}
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, marginTop: 6 }}>Past</Text>
            {visits.past.map((v) => <LinkRow key={v.id} label={v.title} sub={`${v.when} · completed`} />)}
          </Panel>
        </View>

        <View style={{ flex: wide ? 1 : undefined, width: wide ? undefined : '100%', gap: 18 }}>
          <Panel title="Chat">
            {hasChat ? thread.slice(-5).map((m) => (
              <View key={m.id} style={{ gap: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{m.from === 'me' ? 'Customer' : (m.by ?? CHAT_ROLES[m.from as ChatRole].label)} · {m.time}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.charcoal }}>{m.text}</Text>
              </View>
            )) : <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>This example household has no chat in the demo.</Text>}
            {hasChat ? (
              <>
                <Field accessibilityLabel={`Message ${dir.label}`} value={msg} onChangeText={setMsg} editable={canMsg} placeholder={canMsg ? 'Message the household as Care Coordinator' : 'Your role cannot message'} />
                <Button label="Message household" height={48} fontSize={14} disabled={!canMsg || !msg.trim()} onPress={() => { coordinatorReply(key as HouseholdId, msg); setMsg(''); setFlash('Message sent as Care Coordinator.'); }} />
              </>
            ) : null}
          </Panel>

          <Panel title="Issues">
            {issues.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No open issues.</Text> : null}
            {issues.map((i) => <LinkRow key={i.title + i.body} label={i.title} sub={i.body} href="/admin/inbox" />)}
          </Panel>

          <Panel title="Notes for the care team" right={<Pill text="Internal" tone="grey" />}>
            {notes.map((n) => <KV key={n.id} k={`${n.at} · ${n.by}`} v={n.text} />)}
            <Field accessibilityLabel="Add an internal note" value={note} onChangeText={setNote} multiline editable={canNote} placeholder={canNote ? 'Internal note, never shown to the household' : 'Your role cannot add notes'} />
            <Button label="Add internal note" variant="dark" height={48} fontSize={14} disabled={!canNote || !note.trim()} onPress={() => { addCareNote(key, note, by); setNote(''); setFlash('Internal note added.'); }} />
          </Panel>

          <Panel title="Farewell care">
            {hasFarewellCase(key) ? <LinkRow label="Farewell case is open" sub="Open the checklist" href="/admin/farewell" /> : <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No farewell case. A case is opened only when the household and the care team decide together.</Text>}
            {!hasFarewellCase(key) ? (
              <Button label="Open farewell case" variant="outline" height={44} fontSize={13} disabled={!canCase} onPress={() => { const p = dir.pets[0]; openCase(key, p.id, p.name, by); setFlash(`Farewell case opened for ${p.name}, with care.`); }} />
            ) : null}
          </Panel>

          <Panel title="Timeline">
            {timelineFor(key).slice(0, 14).map((t) => (
              <View key={t.id} style={{ gap: 1, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>{t.at} · {t.actor}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 19, color: colors.charcoal }}>{t.text}</Text>
              </View>
            ))}
          </Panel>
        </View>
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demonstration pricing and data. {serviceName('vet')} is provided by independent licensed veterinarians.</Text>
    </AdminShell>
  );
}
