import React, { useEffect, useRef } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import { SERVICE_COLOR } from '../../data/servicesContent';
import { OpsVisit, VDate, WEEK_DATES, dateLabel, dowOf, isToday, sameDate, serviceName, visitsOnDay } from '../../data/schedule';
import { STAFF, Staff } from '../../data/staff';
import { colors, fonts, radius } from '../../theme';

const LABEL_W = 132;
const CELL_W = 128;

type DropFn = (visitId: string, proId: Staff['id'], date: VDate) => void;
type DomNode = {
  setAttribute: (k: string, v: string) => void;
  addEventListener: (t: string, f: (e: DomEvent) => void) => void;
  removeEventListener: (t: string, f: (e: DomEvent) => void) => void;
  style: Record<string, string>;
};
type DomEvent = { preventDefault: () => void; dataTransfer?: { setData: (k: string, v: string) => void; getData: (k: string) => string; effectAllowed: string; dropEffect: string } };

/** A visit block. On the web it can be dragged to another Pro or day; everywhere it opens the Reassign sheet. */
function VisitBlock({ visit, onOpen }: { visit: OpsVisit; onOpen: (v: OpsVisit) => void }) {
  const ref = useRef<React.ElementRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = ref.current as unknown as DomNode | null;
    if (!el) return;
    el.setAttribute('draggable', visit.status === 'done' ? 'false' : 'true');
    const start = (e: DomEvent) => {
      e.dataTransfer?.setData('text/plain', visit.id);
      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
      el.style.opacity = '0.6'; el.style.boxShadow = '0 12px 28px rgba(0,0,0,.28)'; el.style.transform = 'scale(1.04) rotate(-1deg)';
    };
    const end = () => { el.style.opacity = '1'; el.style.boxShadow = ''; el.style.transform = ''; };
    el.addEventListener('dragstart', start);
    el.addEventListener('dragend', end);
    return () => {
      el.removeEventListener('dragstart', start);
      el.removeEventListener('dragend', end);
    };
  }, [visit.id, visit.status]);
  const color = SERVICE_COLOR[visit.service];
  return (
    <Pressable
      ref={ref as never}
      accessibilityRole="button"
      accessibilityLabel={`${visit.time} ${serviceName(visit.service)}, ${visit.who}${visit.status === 'done' ? ', completed' : ''}. Opens reassign.`}
      onPress={() => onOpen(visit)}
      style={[s.block, { borderLeftColor: color, opacity: visit.status === 'done' ? 0.6 : 1 }]}
    >
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.charcoal }}>{visit.time} · {serviceName(visit.service).split(' ')[0]}</Text>
      <Text numberOfLines={1} style={{ fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.text2 }}>{visit.who.split(' · ')[0]}</Text>
    </Pressable>
  );
}

/** A day cell for one Pro. Accepts dropped visits on the web. */
function DayCell({ staff, date, visits, onDrop, onOpen }: { staff: Staff; date: VDate; visits: OpsVisit[]; onDrop: DropFn; onOpen: (v: OpsVisit) => void }) {
  const ref = useRef<React.ElementRef<typeof View>>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = ref.current as unknown as DomNode | null;
    if (!el) return;
    const over = (e: DomEvent) => { e.preventDefault(); if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'; el.style.backgroundColor = colors.sageLight; };
    const leave = () => { el.style.backgroundColor = ''; };
    const dropIt = (e: DomEvent) => {
      e.preventDefault();
      el.style.backgroundColor = '';
      const id = e.dataTransfer?.getData('text/plain');
      if (id) drop.current(id, staff.id, date);
    };
    el.addEventListener('dragover', over);
    el.addEventListener('dragleave', leave);
    el.addEventListener('drop', dropIt);
    return () => {
      el.removeEventListener('dragover', over);
      el.removeEventListener('dragleave', leave);
      el.removeEventListener('drop', dropIt);
    };
  }, [staff.id, date]);
  return (
    <View ref={ref} accessibilityLabel={`${staff.label}, ${dateLabel(date)}, ${visits.length} visits`} style={[s.cell, isToday(date) ? { backgroundColor: '#FFFDF6' } : null]}>
      {visits.map((v) => <VisitBlock key={v.id} visit={v} onOpen={onOpen} />)}
    </View>
  );
}

/** Week view: Care team rows by day columns. */
export function ScheduleGrid({ visits, onDrop, onOpen, onStaff }: { visits: OpsVisit[]; onDrop: DropFn; onOpen: (v: OpsVisit) => void; onStaff: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={{ paddingBottom: 6 }}>
      <View accessibilityRole="none" style={{ minWidth: LABEL_W + CELL_W * WEEK_DATES.length }}>
        <View style={s.row}>
          <View style={[s.label, { borderBottomWidth: 0 }]} />
          {WEEK_DATES.map((d) => (
            <View key={`${d.m}-${d.d}`} style={[s.head, isToday(d) ? { backgroundColor: colors.goldTint } : null]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12.5, color: colors.charcoal }}>{dowOf(d)} {d.d}{isToday(d) ? ' · today' : ''}</Text>
            </View>
          ))}
        </View>
        {STAFF.map((st) => (
          <View key={st.id} style={s.row}>
            <Pressable accessibilityRole="link" accessibilityLabel={`${st.label}, ${st.role}. Open profile.`} onPress={() => onStaff(st.id)} style={s.label}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{st.label}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.text3 }}>{st.role}</Text>
            </Pressable>
            {WEEK_DATES.map((d) => (
              <DayCell key={`${st.id}-${d.m}-${d.d}`} staff={st} date={d} onDrop={onDrop} onOpen={onOpen} visits={visitsOnDay(visits, d).filter((v) => v.proId === st.id)} />
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

export const sameDay = sameDate;

const s = StyleSheet.create({
  row: { flexDirection: 'row' },
  label: { width: LABEL_W, minHeight: 64, padding: 8, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: colors.border },
  head: { width: CELL_W, padding: 8, borderBottomWidth: 1, borderBottomColor: colors.border, justifyContent: 'center' },
  cell: { width: CELL_W, minHeight: 64, padding: 4, gap: 4, borderBottomWidth: 1, borderLeftWidth: 1, borderColor: colors.border },
  block: { minHeight: 44, backgroundColor: colors.surface, borderRadius: radius.sm, borderLeftWidth: 4, paddingHorizontal: 6, paddingVertical: 4, justifyContent: 'center' },
});
