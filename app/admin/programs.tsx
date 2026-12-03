import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../src/components/AdminShell';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { DemoTag, Field, KV, Panel, Pill, Segmented } from '../../src/components/admin/kit';
import { Note } from '../../src/components/health/kit';
import { Text } from '../../src/components/ScaledText';
import { Program, ProgramStatus, programStore, reviewProgram, usePrograms } from '../../src/data/programs';
import { useAccount, useCan } from '../../src/data/session';
import { staffLabel } from '../../src/data/staff';
import { openAskOwner, pushToast } from '../../src/data/ui';
import { colors, fonts, type } from '../../src/theme';

const TONE: Record<ProgramStatus, 'sage' | 'gold' | 'pink'> = { approved: 'sage', review: 'gold', rejected: 'pink' };
const LABEL: Record<ProgramStatus, string> = { approved: 'Approved', review: 'In review', rejected: 'Rejected' };
type Filter = 'review' | 'approved' | 'rejected' | 'all';

/** Review queue for programs a trainer or vet created (the same sign-off pattern as the lesson studio). Only the Operations admin decides. */
export default function AdminPrograms() {
  usePrograms();
  const me = useAccount();
  const canReview = useCan('programs.review');
  const [filter, setFilter] = useState<Filter>('review');
  const [sel, setSel] = useState<Program | null>(null);
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const all = programStore.get().programs;
  const list = all.filter((p) => filter === 'all' || p.status === filter);
  const live = sel ? all.find((p) => p.id === sel.id) ?? sel : null;
  const close = () => { setSel(null); setRejecting(false); setReason(''); };
  const approve = () => {
    if (!live) return;
    if (!canReview) { openAskOwner('approve a program'); return; }
    if (reviewProgram(live.id, 'approve', me?.name ?? 'Ops')) { pushToast('Approved. It now shows under Book and on the Pro profile.'); close(); }
  };
  const reject = () => { if (live && reviewProgram(live.id, 'reject', me?.name ?? 'Ops', reason)) { pushToast('Not approved'); close(); } };
  return (
    <AdminShell active="programs">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Programs</Text>
        <DemoTag />
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text3, maxWidth: 720 }}>
        Programs trainers and independent vets create. Customers see one only after it is approved here. {canReview ? '' : 'You can view the queue; only the Operations admin decides.'}
      </Text>
      <Segmented<Filter> label="Filter" value={filter} options={[['review', `In review (${all.filter((p) => p.status === 'review').length})`], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All']]} onChange={setFilter} />
      <Panel title={`Programs (${list.length})`}>
        {list.length === 0 ? <Note>Nothing here.</Note> : list.map((p) => (
          <View key={p.id} style={{ gap: 6, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{p.name} · {p.sessions} {p.sessions === 1 ? 'session' : 'sessions'}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{staffLabel(p.proId)} · ${p.price} · demo</Text>
              </View>
              <Pill text={LABEL[p.status]} tone={TONE[p.status]} />
            </View>
            <Button label="Review" variant="outline" height={44} fontSize={14} onPress={() => setSel(p)} />
          </View>
        ))}
      </Panel>

      <BottomSheet visible={!!live && !rejecting} onClose={close} title="Review program" snap="full">
        {live ? (
          <View style={{ gap: 8 }}>
            <KV k="Program" v={live.name} sub={`${live.sessions} sessions`} />
            <KV k="By" v={staffLabel(live.proId)} sub={live.kind === 'vet' ? 'Independent licensed veterinarian' : 'Trainer'} />
            <KV k="For" v={live.audience} />
            <KV k="Goals" v={live.goals.join(' · ')} />
            <KV k="Price" v={`$${live.price}`} sub="Demo price set by the Pro" />
            <Pill text={LABEL[live.status]} tone={TONE[live.status]} />
            {live.reason ? <Note>Reason: {live.reason}</Note> : null}
            <Button label="Approve" height={52} fontSize={16} disabled={live.status !== 'review'} onPress={approve} />
            <Button label="Reject" variant="outline" height={48} fontSize={14} disabled={live.status !== 'review'} onPress={() => (canReview ? setRejecting(true) : openAskOwner('reject a program'))} />
            {!canReview ? <Note>View only. Ask the Operations admin to approve or reject.</Note> : null}
            <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={close} />
          </View>
        ) : null}
      </BottomSheet>
      <BottomSheet visible={rejecting} onClose={() => setRejecting(false)} title="Reject with a reason">
        <Field accessibilityLabel="Reason" value={reason} onChangeText={setReason} multiline placeholder="What needs to change?" style={{ height: 96 }} />
        <Button label="Reject" height={52} fontSize={16} disabled={!reason.trim()} onPress={reject} />
        <Button label="Cancel" variant="ghost" height={44} fontSize={15} onPress={() => setRejecting(false)} />
      </BottomSheet>
    </AdminShell>
  );
}
