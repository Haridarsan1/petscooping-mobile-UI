import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import { AdminShell } from '../../src/components/AdminShell';
import { BarChart, Donut, LineChart } from '../../src/components/admin/Charts';
import { Bars, DemoTag, KV, Panel } from '../../src/components/admin/kit';
import { Text } from '../../src/components/ScaledText';
import { complianceReport, useRecords } from '../../src/data/petRecords';
import { coverageStore } from '../../src/data/coverage';
import { proStore } from '../../src/data/proStore';
import { reportFigures } from '../../src/data/reports';
import { useSchedule } from '../../src/data/schedule';
import { colors, fonts, type } from '../../src/theme';
import { WEEK_RANGE } from '../../src/data/today';

const Stat = ({ label, value, note }: { label: string; value: string; note: string }) => (
  <View style={{ flexGrow: 1, flexBasis: 200, backgroundColor: colors.card, borderRadius: 22, padding: 16, gap: 2 }}>
    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>{label}</Text>
    <Text style={{ fontFamily: fonts.heading, fontSize: 28, color: colors.charcoal }}>{value}</Text>
    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{note} · Demo data</Text>
  </View>
);

/** Reports: figures computed from the demo schedule and stores. Every figure is labeled Demo data. */
export default function AdminReports() {
  useRecords();
  useSchedule();
  proStore.use();
  coverageStore.use();
  const { width } = useWindowDimensions();
  const r = reportFigures();
  const cw = Math.min(360, Math.max(260, width - 96));
  return (
    <AdminShell active="reports">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Reports</Text>
        <DemoTag />
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 20, color: colors.text3, maxWidth: 720 }}>
        Computed from the demo schedule and stores where possible, so they move when visits are completed or reassigned. Not real business figures.
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
        <Stat label="Visits this week" value={String(r.visitsThisWeek)} note={WEEK_RANGE} />
        <Stat label="Completion rate today" value={`${r.completionRate}%`} note={`${r.todayDone} of ${r.todayTotal} visits`} />
        <Stat label="Average rating" value={`${r.avgRating} / 5`} note="Weighted by weekly visits" />
        <Stat label="Lesson completions" value={String(r.lessonsTotal)} note="This week" />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
        <Panel title="Visits by day" style={{ alignSelf: 'flex-start' }}>
          <BarChart label="Visits by day" data={r.week.map((d) => ({ label: d.label.replace(' ', ' '), value: d.count }))} width={cw} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data</Text>
        </Panel>
        <Panel title="Pet compliance" style={{ alignSelf: 'flex-start', maxWidth: 420 }}>
          {complianceReport().length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No pets with expiring rabies or licenses.</Text> : complianceReport().map((r) => <KV key={r.petId} k={r.petId.charAt(0).toUpperCase() + r.petId.slice(1)} v={r.issues.map((i) => i.label).join(' · ')} sub={`${r.household} household`} />)}
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data. Licensing rules vary by city or county.</Text>
        </Panel>
        <Panel title="Completion today" style={{ alignItems: 'flex-start' }}>
          <Donut pct={r.completionRate} label="Completion rate today" />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{r.todayDone} of {r.todayTotal} · Demo data</Text>
        </Panel>
        <Panel title="Lesson completions" style={{ alignSelf: 'flex-start' }}>
          <LineChart label="Lesson completions by day" data={r.lessons.map(([label, value]) => ({ label, value }))} width={cw} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data</Text>
        </Panel>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
        <Panel title="Visits by service" style={{ flexGrow: 1, flexBasis: 280 }}>
          <Bars rows={r.byService.map((s) => ({ label: s.label, value: s.count }))} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data</Text>
        </Panel>
        <Panel title="Issues by type" style={{ flexGrow: 1, flexBasis: 280 }}>
          <Bars color={colors.coralPressed} rows={r.issuesByType.map((s) => ({ label: s.label, value: s.count }))} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Seeded issues plus any a Care Pro reports today · Demo data</Text>
        </Panel>
        <Panel title="Waitlist by ZIP" style={{ flexGrow: 1, flexBasis: 280 }}>
          {r.waitlist.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Every waitlist ZIP is now covered.</Text> : <Bars color={colors.gold} rows={r.waitlist.map((w) => ({ label: `${w.zip} · ${w.city}`, value: w.signups }))} />}
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data</Text>
        </Panel>
      </View>
      <Panel title="Notes">
        <KV k="Ratings" v="Demo ratings per team member, weighted by weekly visits." />
        <KV k="Not shown" v="No revenue or churn: pricing is demonstration only." />
      </Panel>
    </AdminShell>
  );
}
