import { EmptyState } from '../../src/components/EmptyState';
import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { PullToRefresh } from '../../src/components/motion/PullToRefresh';
import { SwipeRow, swipeColors } from '../../src/components/motion/SwipeRow';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { ChevronRight } from '../../src/components/Icons';
import { MonthDots } from '../../src/components/MonthDots';
import { Text } from '../../src/components/ScaledText';
import { sendFromCustomer } from '../../src/data/chatStore';
import { DEMO_SLOT_DAYS, DEMO_WINDOWS } from '../../src/data/demo';
import { useT } from '../../src/data/i18n';
import { useScreenState } from '../../src/data/demoState';
import { CustomerVisit, customerVisits, pendingOf, requestChange, scheduleStore, serviceName } from '../../src/data/schedule';
import { SERVICE_COLOR } from '../../src/data/servicesContent';
import { ServiceIcon } from '../../src/components/service/ServiceIcon';
import { farewellStore } from '../../src/data/appState';
import { STATUS_TONE, serviceColor, visitStateOf } from '../../src/theme/serviceColors';
import { Illustration, IllustrationName } from '../../src/components/illustrations';

import { staffLabel } from '../../src/data/staff';
import { useAccount, useCan, useHouseholdId } from '../../src/data/session';
import { openAskOwner, pushToast } from '../../src/data/ui';
import { go, useTopPad } from '../../src/nav';
import { TODAY_DAY, TODAY_MONTH, TODAY_YEAR, monthName } from '../../src/data/today';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';
import { Chip } from '../../src/components/Chip';
import { Badge } from '../../src/components/Badge';
import { VerifiedBadge } from '../../src/components/CareTeamSheet';

const SERVICE_ART: Record<'yard' | 'litter' | 'groom' | 'vet' | 'train', IllustrationName> = { yard: 'yard', litter: 'litterBox', groom: 'brush', vet: 'stethoscope', train: 'treat' };

type Sheet = { kind: 'reschedule' | 'skip' | 'message' | 'more'; visit: CustomerVisit } | null;

/** Visits: month calendar plus today, upcoming and past. Reflects admin reassignments and Pro completions. */
export default function Visits() {
  const top = useTopPad();
  const t = useT();
  const me = useAccount();
  const hh = useHouseholdId();
  const farewell = farewellStore.use().pets;
  const canManage = useCan('visits.manage');
  scheduleStore.use();
  const nextMonth = TODAY_MONTH === 12 ? 1 : TODAY_MONTH + 1;
  const [month, setMonth] = useState<number>(TODAY_MONTH);
  const year = month < TODAY_MONTH ? TODAY_YEAR + 1 : TODAY_YEAR;
  const [sheet, setSheet] = useState<Sheet>(null);
  const [slot, setSlot] = useState<{ day: string; win: string } | null>(null);
  const [text, setText] = useState('');
  const [done, setDone] = useState<string | null>(null);

  const emptyMode = useScreenState() === 'empty';
  const v = emptyMode ? { today: [], upcoming: [], past: [] } : customerVisits(hh);
  const all = [...v.today, ...v.upcoming, ...v.past];
  const marks: Record<number, { color: string; label: string }[]> = {};
  for (const x of all.filter((y) => y.date.m === month)) (marks[x.date.d] ||= []).push({ color: SERVICE_COLOR[x.service], label: x.title });

  const refresh = () => new Promise<void>((res) => setTimeout(() => { pushToast('Visits are up to date'); res(); }, 900));
  const close = () => { setSheet(null); setSlot(null); setText(''); setDone(null); };
  const manage = (kind: 'reschedule' | 'skip', visit: CustomerVisit) => {
    if (!canManage) return openAskOwner(kind === 'skip' ? `skip ${visit.title}` : `reschedule ${visit.title}`);
    setSheet({ kind, visit });
  };

  const row = (x: CustomerVisit, past?: boolean) => {
    const pend = pendingOf(x.id);
    const live = x.customerVisitId;
    const quietPet = !!farewell[x.petId ?? ''];
    const card = (
      <View style={[s.card, { borderLeftWidth: 6, borderLeftColor: serviceColor(x.service, quietPet).fill }]}>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <ServiceIcon service={x.service} size={38} quiet={quietPet} />
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={s.title}>{x.title}</Text>
            <Text style={s.sub}>{x.when.includes(x.time) ? x.when : `${x.when} · ${x.time}`}{x.status === 'done' ? ' · completed' : x.status === 'onway' ? ' · on the way' : x.status === 'arrived' ? ' · arrived' : x.status === 'soon' ? ' · on the way soon' : ''}</Text>
            <Text style={s.sub}>{x.service === 'vet' ? 'Independent vet' : staffLabel(x.proId)}</Text>
          </View>
        </View>
        {x.status !== 'scheduled' && x.status !== 'soon' ? <Badge small label={x.status === 'done' ? 'Done' : x.status === 'onway' ? 'On the way' : 'Arrived'} tone={quietPet ? 'sage' : STATUS_TONE[visitStateOf(x.status, x.flag)]} /> : null}
        {pend ? <Badge label={pend.label} tone="sand" /> : <VerifiedBadge staffId={x.service === 'vet' ? 'vet-v03' : x.proId} />}
        {x.booking ? <Badge label={`Requested · payment pending${x.booking.uses === 'included' ? ' · included' : ''}`} tone="sand" /> : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {past ? <Button label="Open report" variant="outline" height={44} fontSize={14} onPress={() => go(`/visits/pv_${x.id}`)} /> : null}
          {!past && live ? <Button label="Track visit" variant="dark" height={44} fontSize={14} onPress={() => go(`/visits/${live}`)} /> : null}
          {!past && x.status !== 'done' ? <Button label={t('More')} variant="outline" height={44} fontSize={14} onPress={() => setSheet({ kind: 'more', visit: x })} /> : null}
        </View>
      </View>
    );
    const swipeable = !past && x.status !== 'done';
    return swipeable ? (
      <SwipeRow right={{ label: t('Skip'), color: swipeColors.skip, onAction: () => manage('skip', x) }} left={{ label: t('Reschedule'), color: swipeColors.reschedule, onAction: () => manage('reschedule', x) }}>
        {card}
      </SwipeRow>
    ) : card;
  };

  return (
    <View style={s.root}>
      <PullToRefresh onRefresh={refresh} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Text accessibilityRole="header" style={type.h1}>{t('Visits')}</Text>
        </View>

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {[TODAY_MONTH, nextMonth].map((m) => (
              <Chip key={m} label={monthName(m)} selected={month === m} onPress={() => setMonth(m)} />
            ))}
          </View>
          <MonthDots year={year} month={month} marks={marks} today={month === TODAY_MONTH ? TODAY_DAY : undefined} animateKey={`${hh}-${month}`} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {(['yard', 'litter', 'groom', 'vet', 'train'] as const).filter((sv) => all.some((x) => x.service === sv)).map((sv) => (
              <View key={sv} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: SERVICE_COLOR[sv] }} />
                <Illustration name={SERVICE_ART[sv]} size={30} label={serviceName(sv)} />
              </View>
            ))}
          </View>
        </View>

        <Pressable accessibilityRole="link" accessibilityLabel={`${t('Add a service')}. ${t('Yard, litter, grooming, training or a vet visit.')}`} onPress={() => go('/services')} style={s.addCard}>
          <Illustration name="van" size={40} />
          <View style={{ flex: 1 }}>
            <Text style={s.addTitle}>{t('Add a service')}</Text>
            <Text style={s.sub} numberOfLines={2}>{t('Yard, litter, grooming, training or a vet visit.')}</Text>
          </View>
          <ChevronRight size={18} color={colors.text3} />
        </Pressable>

        {v.today.length ? <><Text accessibilityRole="header" style={s.h2}>Today</Text>{v.today.map((x) => <React.Fragment key={x.id}>{row(x)}</React.Fragment>)}</> : null}
        <Text accessibilityRole="header" style={s.h2}>{t('Upcoming')}</Text>
        {v.upcoming.length === 0 && v.today.length === 0 ? <EmptyState title="Nothing coming up" body="Visits you book will appear here." action="Browse services" onAction={() => go('/services')} /> : v.upcoming.map((x) => <React.Fragment key={x.id}>{row(x)}</React.Fragment>)}
        {v.past.length ? <Text accessibilityRole="header" style={s.h2}>{t('Past')}</Text> : null}
        {v.past.map((x) => <React.Fragment key={x.id}>{row(x, true)}</React.Fragment>)}
        <Text style={s.sub}>Demo data. Changes are requests the care team confirms. Vet visits are by independent licensed vets.</Text>
      </PullToRefresh>

      <BottomSheet visible={sheet?.kind === 'more'} onClose={close} title={sheet?.visit.title ?? ''}>
        <Button label={t('Reschedule')} variant="outline" height={52} fontSize={16} onPress={() => { const v0 = sheet!.visit; setSheet(null); manage('reschedule', v0); }} />
        <Button label={t('Skip')} variant="outline" height={52} fontSize={16} onPress={() => { const v0 = sheet!.visit; setSheet(null); manage('skip', v0); }} />
        <Button label={t('Message Care Pro')} variant="outline" height={52} fontSize={16} onPress={() => setSheet({ kind: 'message', visit: sheet!.visit })} />
      </BottomSheet>

      <BottomSheet visible={sheet?.kind === 'reschedule'} onClose={close} title="Reschedule">
        {done ? (
          <>
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{done}</Text>
            <Button label={t('Done')} variant="dark" height={52} fontSize={16} onPress={close} />
          </>
        ) : (
          <>
            <Text style={s.sub}>{sheet?.visit.title} · pick a new day and window</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {DEMO_SLOT_DAYS.map((d) => <Chip key={d.id} square label={d.label} selected={slot?.day === d.label} onPress={() => setSlot({ day: d.label, win: slot?.win ?? DEMO_WINDOWS[0].label })} />)}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {DEMO_WINDOWS.map((w) => <Chip key={w.id} square label={`${w.label} · ${w.time}`} selected={slot?.win === w.label} onPress={() => setSlot({ day: slot?.day ?? DEMO_SLOT_DAYS[0].label, win: w.label })} />)}
            </View>
            <Button label="Request this slot" height={52} fontSize={16} disabled={!slot} onPress={() => { if (sheet && slot && requestChange(sheet.visit.id, 'reschedule', `${slot.day}, ${slot.win.toLowerCase()}`, me?.name ?? 'Customer')) setDone(`${t('Pending confirmation')} · ${slot.day}, ${slot.win.toLowerCase()}. Nothing changes until the care team confirms.`); }} />
          </>
        )}
      </BottomSheet>

      <BottomSheet visible={sheet?.kind === 'skip'} onClose={close} title="Skip this visit?">
        {done ? (
          <>
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{done}</Text>
            <Button label={t('Done')} variant="dark" height={52} fontSize={16} onPress={close} />
          </>
        ) : (
          <>
            <Text style={s.sub}>{sheet?.visit.title} · {sheet?.visit.when}. How skips affect billing is set by the service agreement.</Text>
            <Button label="Request skip" variant="dark" height={52} fontSize={16} onPress={() => { if (sheet && requestChange(sheet.visit.id, 'skip', '', me?.name ?? 'Customer')) setDone(`${t('Pending confirmation')}. We’ll confirm the skip with you.`); }} />
            <Button label={t('Cancel')} variant="ghost" height={44} fontSize={15} onPress={close} />
          </>
        )}
      </BottomSheet>

      <BottomSheet visible={sheet?.kind === 'message'} onClose={close} title={t('Message Care Pro')}>
        {done ? (
          <>
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{done}</Text>
            <Button label="Open chat" variant="dark" height={52} fontSize={16} onPress={() => { close(); go('/chat'); }} />
          </>
        ) : (
          <>
            <Text style={s.sub}>Goes to your care team’s chat, so your Care Pro and coordinator both see it.</Text>
            <TextInput accessibilityLabel="Message" value={text} onChangeText={setText} placeholder="e.g. The gate code changed" placeholderTextColor={colors.placeholder} style={s.input} />
            <Button label="Send" height={52} fontSize={16} disabled={!text.trim()} onPress={() => { if (sheet) { sendFromCustomer(hh, `For ${staffLabel(sheet.visit.proId)} (${sheet.visit.title}, ${sheet.visit.when}): ${text.trim()}`); setDone('Sent to your care team.'); } }} />
          </>
        )}
      </BottomSheet>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 10, ...cardEdge },
  addCard: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.xl, padding: 12, borderWidth: 2, borderColor: colors.border },
  addTitle: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  title: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  pend: { backgroundColor: colors.goldTint, borderRadius: 12, padding: 10 },
  tab: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border },
  chip: { minHeight: 44, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.inverse, borderColor: colors.charcoal },
  chipTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  input: { height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 16, fontFamily: fonts.bodyMedium, fontSize: 16, color: colors.charcoal },
});
