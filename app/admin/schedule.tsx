import React, { useState } from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { AdminShell } from '../../src/components/AdminShell';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { ScheduleGrid } from '../../src/components/admin/ScheduleGrid';
import { DemoTag, Panel, Pill } from '../../src/components/admin/kit';
import { Text } from '../../src/components/ScaledText';
import { SERVICE_COLOR } from '../../src/data/servicesContent';
import { pushToast } from '../../src/data/ui';
import { OpsVisit, VDate, WEEK_DATES, conflictFor, dateLabel, reassign, sameDate, serviceName, useSchedule, whenLabel } from '../../src/data/schedule';
import { STAFF, StaffId, canPerform } from '../../src/data/staff';
import { useAccount, useCan } from '../../src/data/session';
import { go } from '../../src/nav';
import { colors, fonts, type } from '../../src/theme';
import { TODAY_LABEL } from '../../src/data/today';

/** Week schedule: Care Pros by day. Drag a visit (web) or tap it to reassign. Changes the shared schedule. */
export default function AdminSchedule() {
  const { visits } = useSchedule();
  const me = useAccount();
  const canMove = useCan('schedule.reassign');
  const [open, setOpen] = useState<OpsVisit | null>(null);
  const [pro, setPro] = useState<StaffId | null>(null);
  const [date, setDate] = useState<VDate | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const by = me?.name ?? 'Ops';

  const apply = (id: string, proId: StaffId | undefined, d: VDate | undefined) => {
    const v = visits.find((x) => x.id === id);
    if (!v) return;
    const before = { proId: v.proId, date: v.date };
    const r = reassign(id, { proId, date: d, actor: by });
    if (r.ok && (proId !== v.proId || (d && !sameDate(d, v.date)))) {
      pushToast(`${serviceName(v.service)} moved`, { label: 'Undo', onPress: () => { reassign(id, { ...before, actor: by }); } });
    }
    setMsg(r.ok ? { ok: true, text: `${serviceName(v.service)} · ${v.who.split(' · ')[0]} updated. That Pro’s route and the household’s visit time follow; the household gets one notification.` } : { ok: false, text: `Conflict: ${r.conflict}` });
    return r.ok;
  };
  const onDrop = (id: string, proId: StaffId, d: VDate) => {
    if (canMove) apply(id, proId, d);
  };
  const openSheet = (v: OpsVisit) => {
    setOpen(v);
    setPro(v.proId);
    setDate(v.date);
  };
  const conflict = open && pro && pro !== open.proId ? conflictFor(open, pro) : null;

  const sheet = (
    <BottomSheet visible={!!open} onClose={() => setOpen(null)} title="Reassign visit">
      {open ? (
        <>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text2 }}>
            {serviceName(open.service)} · {open.who} · {whenLabel(open)} · {open.time}
          </Text>
          {!canMove ? <Pill text="View only: reassigning needs the Operations admin" tone="gold" /> : null}
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Care team</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
            {STAFF.map((st) => {
              const on = pro === st.id;
              const bad = !canPerform(st.id, open.service);
              return (
                <Pressable key={st.id} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !canMove }} accessibilityLabel={`${st.label}${bad ? ', cannot perform this service' : ''}`} disabled={!canMove} onPress={() => setPro(st.id)} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card, justifyContent: 'center', opacity: bad ? 0.55 : 1 }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.onFill : colors.charcoal }}>{st.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Day</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup">
            {WEEK_DATES.map((d) => {
              const on = !!date && sameDate(date, d);
              return (
                <Pressable key={`${d.m}-${d.d}`} accessibilityRole="radio" accessibilityState={{ checked: on, disabled: !canMove }} accessibilityLabel={dateLabel(d)} disabled={!canMove} onPress={() => setDate(d)} style={{ minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: on ? colors.charcoal : colors.border, backgroundColor: on ? colors.inverse : colors.card, justifyContent: 'center' }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.onFill : colors.charcoal }}>{dateLabel(d)}</Text>
                </Pressable>
              );
            })}
          </View>
          {conflict ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: colors.pinkTint, borderRadius: 14, padding: 12 }}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coralPressed }}>Conflict: {conflict}</Text></View> : null}
          <Button label="Reassign" height={52} fontSize={15} disabled={!canMove || !!conflict} onPress={() => { if (apply(open.id, pro ?? undefined, date ?? undefined)) setOpen(null); }} />
          <Button label="Open customer" variant="ghost" height={44} fontSize={14} onPress={() => { const h = open.household; setOpen(null); go(`/admin/customers/${h}`); }} />
        </>
      ) : null}
    </BottomSheet>
  );

  return (
    <AdminShell active="schedule" overlay={sheet}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Schedule</Text>
        <DemoTag />
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2, maxWidth: 720 }}>
        Week of {TODAY_LABEL}. {canMove ? 'Drag a visit to another Pro or day, or tap it to reassign.' : 'View only: reassigning needs the Operations admin.'} Changes update the Pro’s route, the old Pro’s route and the household’s visit time.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {(['yard', 'litter', 'groom', 'vet', 'train'] as const).map((sv) => (
          <View key={sv} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: SERVICE_COLOR[sv] }} />
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{serviceName(sv)}</Text>
          </View>
        ))}
      </View>
      {msg ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: msg.ok ? colors.sageLight : colors.pinkTint, borderRadius: 14, padding: 12 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: msg.ok ? colors.sageDark : colors.coralPressed }}>{msg.text}</Text>
        </View>
      ) : null}
      <Panel style={{ padding: 10 }}>
        <ScheduleGrid visits={visits} onDrop={onDrop} onOpen={openSheet} onStaff={(id) => go(`/admin/staff/${id}`)} />
      </Panel>
    </AdminShell>
  );
}
