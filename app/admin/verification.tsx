import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../src/components/AdminShell';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { DemoTag, Field, KV, Panel, Pill, Segmented } from '../../src/components/admin/kit';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { DemoVerified, Note } from '../../src/components/health/kit';
import { Text } from '../../src/components/ScaledText';
import { CRED_KIND_LABEL, CRED_LABEL, CredDisplay, QueueItem, expiryAlerts, fmtDate, reviewCredential, useRecords, verificationQueue } from '../../src/data/petRecords';
import { useAccount, useCan } from '../../src/data/session';
import { staffLabel } from '../../src/data/staff';
import { openAskOwner, pushToast } from '../../src/data/ui';
import { colors, fonts, type } from '../../src/theme';

const TONE: Record<CredDisplay, 'sage' | 'gold' | 'pink' | 'grey'> = { verified: 'sage', expiring: 'gold', pending: 'grey', update: 'gold', expired: 'pink', rejected: 'pink' };
type Filter = 'all' | 'pending' | 'expiring' | 'expired';
const FILTERS: [Filter, string][] = [['all', 'All'], ['pending', 'Pending'], ['expiring', 'Expiring'], ['expired', 'Expired']];

/** Ops verification center: vet licenses, trainer certifications and Care Pro background checks. Simulated: no real lookups. Only the Ops admin approves. */
export default function Verification() {
  useRecords();
  const me = useAccount();
  const canApprove = useCan('verification.approve');
  const [filter, setFilter] = useState<Filter>('all');
  const [sel, setSel] = useState<QueueItem | null>(null);
  const [mode, setMode] = useState<null | 'update' | 'reject'>(null);
  const [reason, setReason] = useState('');
  const queue = verificationQueue().filter((q) => filter === 'all' || (filter === 'pending' ? ['pending', 'update'].includes(q.display) : q.display === filter));
  const alerts = expiryAlerts();
  const live = sel ? verificationQueue().find((q) => q.id === sel.id) ?? sel : null;
  const act = (a: 'approve' | 'update' | 'reject') => {
    if (!live) return;
    if (!canApprove) { openAskOwner('approve a credential'); return; }
    if (a === 'approve') { reviewCredential(live.id, 'approve', me?.name ?? 'Ops'); pushToast('Approved (demo verification)'); setSel(null); return; }
    setMode(a);
  };
  const submit = () => {
    if (!live || !mode) return;
    if (reviewCredential(live.id, mode, me?.name ?? 'Ops', reason)) { pushToast(mode === 'update' ? 'Update requested' : 'Rejected'); setMode(null); setReason(''); setSel(null); }
  };
  return (
    <AdminShell active="verification">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Verification</Text>
        <DemoVerified />
        <DemoTag />
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text3, maxWidth: 720 }}>
        Vet licenses, trainer certifications and background checks. Every review here is simulated: no real licensing board or screening service is contacted. {canApprove ? '' : 'You can view the queue; only the Operations admin approves.'}
      </Text>
      {alerts.length ? (
        <Panel title={`Expiry alerts (${alerts.length})`}>
          {alerts.map((a) => <KV key={a.id} k={a.display === 'expired' ? 'Expired' : 'Expiring'} v={`${staffLabel(a.staffId)} · ${a.credential}`} sub={`${a.expiresOn ? fmtDate(a.expiresOn) : ''}`} />)}
        </Panel>
      ) : null}
      <Segmented label="Filter" value={filter} options={FILTERS} onChange={setFilter} />
      <Panel title={`Queue (${queue.length})`}>
        {queue.length === 0 ? <Note>Nothing here.</Note> : queue.map((q) => (
          <Pressable key={q.id} accessibilityRole="button" accessibilityLabel={`${staffLabel(q.staffId)}, ${q.credential}, ${CRED_LABEL[q.display]}. Review`} onPress={() => setSel(q)} style={{ minHeight: 56, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{staffLabel(q.staffId)} · {q.credential}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{CRED_KIND_LABEL[q.kind]} · {q.number}{q.expiresOn ? ` · expires ${fmtDate(q.expiresOn)}` : ''}</Text>
              </View>
              <Pill text={CRED_LABEL[q.display]} tone={TONE[q.display]} />
            </View>
          </Pressable>
        ))}
      </Panel>

      <BottomSheet visible={!!live && !mode} onClose={() => setSel(null)} title="Review document" snap="full">
        {live ? (
          <View style={{ gap: 8 }}>
            <KV k="Person" v={staffLabel(live.staffId)} />
            <KV k="Credential" v={live.credential} sub={CRED_KIND_LABEL[live.kind]} />
            <KV k="Issuer" v={live.issuer} />
            <KV k="Number" v={live.number} sub="Demo value" />
            <KV k="Expires" v={live.expiresOn ? fmtDate(live.expiresOn) : 'No expiry listed'} />
            {live.ceHours ? <KV k="CE hours" v={`${live.ceHours.done} of ${live.ceHours.need}`} /> : null}
            <View style={{ borderRadius: 14, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong, padding: 14, backgroundColor: colors.surface }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 }}>DEMO DOCUMENT · demo-{live.id}.pdf</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text2 }}>A placeholder scan. Trainer credentials are voluntary certifications, not a government license.</Text>
            </View>
            <Pill text={CRED_LABEL[live.display]} tone={TONE[live.display]} />
            {live.reason ? <Note>Last note: {live.reason}{live.reviewedBy ? ` (${live.reviewedBy})` : ''}</Note> : null}
            <Button label="Approve" height={52} fontSize={16} disabled={live.display === 'verified'} onPress={() => act('approve')} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="Request update" variant="outline" flex height={48} fontSize={14} onPress={() => act('update')} />
              <Button label="Reject" variant="outline" flex height={48} fontSize={14} onPress={() => act('reject')} />
            </View>
            {!canApprove ? <Note>View only. Ask the Operations admin to approve or reject.</Note> : null}
            <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={() => setSel(null)} />
          </View>
        ) : null}
      </BottomSheet>
      <BottomSheet visible={!!mode} onClose={() => setMode(null)} title={mode === 'reject' ? 'Reject with a reason' : 'Request an update'}>
        <Field accessibilityLabel="Reason" value={reason} onChangeText={setReason} multiline placeholder="What needs to change?" style={{ height: 96 }} />
        <Button label={mode === 'reject' ? 'Reject' : 'Send request'} height={52} fontSize={16} disabled={!reason.trim()} onPress={submit} />
        <Button label="Cancel" variant="ghost" height={44} fontSize={15} onPress={() => setMode(null)} />
      </BottomSheet>
    </AdminShell>
  );
}
