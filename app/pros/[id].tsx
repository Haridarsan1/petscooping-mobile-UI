import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Badge } from '../../src/components/Badge';
import { BackButton } from '../../src/components/BackButton';
import { ProPhoto } from '../../src/components/ProChip';
import { Text } from '../../src/components/ScaledText';
import { CHECKS_NOTE, checksFor, isProVerified, proSummary, usePros } from '../../src/data/pros';
import { serviceColor } from '../../src/theme/serviceColors';
import { programsOf, usePrograms } from '../../src/data/programs';
import { usd } from '../../src/data/booking';
import { fmtDate, useRecords } from '../../src/data/petRecords';
import { VET_NOTE } from '../../src/data/servicesContent';
import { useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';

/** A Pro's public profile: the checks they passed with dates, rating, visits and (when they have any) programs. Staff appear by ID. */
export default function ProProfile() {
  const top = useTopPad();
  const { id } = useLocalSearchParams<{ id?: string }>();
  useRecords(); usePros(); usePrograms();
  const sum = id ? proSummary(String(id)) : null;
  if (!sum) {
    return <View style={[s.root, { paddingTop: top, paddingHorizontal: 20 }]}><BackButton /><Text style={s.line}>We could not find that Pro.</Text></View>;
  }
  const checks = checksFor(sum.id);
  const ok = isProVerified(sum.id);
  const progs = programsOf(sum.id);
  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 14 }} showsVerticalScrollIndicator={false}>
        <BackButton />
        <View style={s.head}>
          <ProPhoto staffId={sum.id} size={72} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text accessibilityRole="header" style={[type.h1, { fontSize: 24 }]}>{sum.label}</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Badge label={ok ? 'Verified' : 'Verification pending'} tone={ok ? 'sage' : 'gold'} />
              <Badge label={sum.role} tone="neutral" />
            </View>
          </View>
        </View>
        <View style={s.stats}>
          <View style={s.stat} accessible accessibilityLabel={sum.rating ? `Rating ${sum.rating} out of 5` : 'No rating yet'}><Text style={s.statV}>{sum.rating ? `★ ${sum.rating.toFixed(1)}` : '–'}</Text><Text style={s.statL}>Rating</Text></View>
          <View style={s.stat} accessible accessibilityLabel={`${sum.visits} visits`}><Text style={s.statV}>{sum.visits}</Text><Text style={s.statL}>Visits</Text></View>
        </View>
        <View style={s.card}>
          <Text accessibilityRole="header" style={s.h}>Checks passed</Text>
          {checks.map((c) => (
            <View key={c.id} style={s.check} accessible accessibilityLabel={`${c.label}, ${c.state === 'passed' ? `passed ${fmtDate(c.on)}` : 'pending'}`}>
              <View style={[s.dot, { backgroundColor: c.state === 'passed' ? colors.sage : colors.borderStrong }]}><Text style={{ color: colors.onFill, fontFamily: fonts.bodyXBold, fontSize: 13 }}>{c.state === 'passed' ? '✓' : '·'}</Text></View>
              <View style={{ flex: 1 }}>
                <Text style={s.checkT}>{c.label}</Text>
                <Text style={s.line}>{c.state === 'passed' ? `Passed ${fmtDate(c.on)}${c.expiresOn ? ` · valid to ${fmtDate(c.expiresOn)}` : ''}` : 'Pending review'}</Text>
              </View>
            </View>
          ))}
          <Text style={s.small}>{CHECKS_NOTE}</Text>
        </View>
        {progs.length ? (
          <View style={s.card}>
            <Text accessibilityRole="header" style={s.h}>Programs</Text>
            {progs.map((g) => (
              <View key={g.id} style={{ gap: 2, backgroundColor: serviceColor(g.kind).tint, borderLeftWidth: 5, borderLeftColor: serviceColor(g.kind).fill, borderRadius: radius.md, padding: 10 }}>
                <Text style={[s.checkT, { color: serviceColor(g.kind).ink }]}>{g.name} · {g.sessions} sessions</Text>
                <Text style={[s.line, { color: serviceColor(g.kind).ink }]}>{g.audience} · {usd(g.price)} · demo</Text>
                <Text style={[s.line, { color: serviceColor(g.kind).ink }]}>{g.goals.join(' · ')}</Text>
              </View>
            ))}
          </View>
        ) : null}
        {sum.role === 'Independent vet' ? <View style={[s.card, { backgroundColor: colors.sageLight }]}><Text style={[s.small, { color: colors.sageDark }]}>{VET_NOTE}</Text></View> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, gap: 2, ...cardEdge },
  statV: { fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal },
  statL: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  card: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 10, ...cardEdge },
  h: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  check: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  checkT: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  line: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3 },
});
