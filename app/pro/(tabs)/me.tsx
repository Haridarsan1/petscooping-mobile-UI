import React from 'react';
import { ScreenSkeleton } from '../../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../../../src/components/ScaledText';
import { Button } from '../../../src/components/Button';
import { api } from '../../../src/data/api';
import { proStore } from '../../../src/data/proStore';
import { useApi } from '../../../src/data/useApi';
import { CredentialCards } from '../../../src/components/health/CredentialCards';
import { Avatar, RoleBadge } from '../../../src/components/Avatar';
import { ThemeChoice } from '../../../src/components/ThemeChoice';
import { BadgeStamps } from '../../../src/components/pro/BadgeStamps';
import { fmt } from '../../../src/data/money';
import { PAYOUT_NOTE, earnings } from '../../../src/data/payouts';
import { useProOps } from '../../../src/data/proOps';
import { useSchedule } from '../../../src/data/schedule';
import { withAccountKey } from '../../../src/components/withAccountKey';
import { VET_NOTE } from '../../../src/data/servicesContent';
import { useAccount } from '../../../src/data/session';
import { confirmSignOut, openSwitcher } from '../../../src/data/ui';
import { ExpiryBanner } from '../../../src/components/pro/ExpiryBanner';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../../src/theme';

export default withAccountKey(ProMe);

function ProMe() {
  const top = useTopPad();
  const me = useAccount();
  const data = useApi(() => api.getRoute(), []);
  const { accessLog } = proStore.use();
  useSchedule();
  useProOps();
  if (!data || !me) return <ScreenSkeleton variant="pro" />;
  const pay = earnings(me.id);
  const isPro = me.role === 'pro';
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 24, gap: 12 }}>
        <Text accessibilityRole="header" style={type.h1}>Me</Text>
        <View style={styles.card}>
          <Avatar account={me} size={44} />
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>{me.name}</Text>
          <RoleBadge account={me} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{isPro ? data.profile.route : me.blurb}</Text>
        </View>
        <ExpiryBanner staffId={me.id} />
        {me.permissions.includes('programs.create') ? <Button label="My programs" variant="outline" radius={16} height={52} fontSize={15} onPress={() => go('/pro/programs')} /> : null}
        <CredentialCards staffId={me.id} role={me.role} />
        <View style={styles.card}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Earnings</Text>
          <Text style={styles.sub}>Weekly payout</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={styles.stat} accessible accessibilityLabel={`Payable now ${fmt(pay.payable)}`}><Text style={styles.statV}>{fmt(pay.payable)}</Text><Text style={styles.statL}>Payable now</Text></View>
            {pay.payrollOnly ? null : <View style={styles.stat} accessible accessibilityLabel={`On hold ${fmt(pay.held)}`}><Text style={styles.statV}>{fmt(pay.held)}</Text><Text style={styles.statL}>On hold</Text></View>}
          </View>
          {pay.lines.map((l) => (
            <View key={l.visitId} style={{ gap: 2, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{l.date} · {l.label}</Text>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{me.role === 'vet' ? 'n/a' : fmt(l.amount)}</Text>
              </View>
              {me.role === 'vet' ? null : <Text accessibilityLabel={l.hold.label} style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: l.hold.state === 'released' ? colors.sageDark : l.hold.state === 'complaint' ? colors.coralPressed : colors.goldDark }}>{l.hold.label}</Text>}
            </View>
          ))}
          {pay.lines.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No completed visits yet.</Text> : null}
          <Text style={styles.sub}>Tips</Text>
          {pay.tips.length === 0 ? <Text style={styles.small}>No tips yet.</Text> : pay.tips.map((t) => (
            <View key={t.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{t.label}</Text>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{fmt(t.amount)}</Text>
            </View>
          ))}
          <Text style={styles.small}>Tips go 100% to you and are not held.</Text>
          {pay.lateCancels.length ? <Text style={styles.sub}>Late-cancel fee</Text> : null}
          {pay.lateCancels.map((l) => (
            <View key={l.id} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{l.date} · {l.label}</Text>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{fmt(l.amount)}</Text>
            </View>
          ))}
          <Text style={styles.small}>{pay.payrollOnly ? 'Scooping is paid per stop through payroll, so there is no hold.' : 'Pay for a visit by an independent Pro is on hold until 48 hours after it is done with photos. An open complaint holds it longer.'}</Text>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 17, color: colors.goldDark }}>{PAYOUT_NOTE}{me.role === 'vet' ? ' Independent vets are paid by their own practice.' : ''}</Text>
        </View>
        <View style={styles.card}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>This week’s recognition</Text>
          <BadgeStamps proId={me.id} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo data. Rest days never count against you.</Text>
        </View>
        {isPro ? (
          <View style={styles.card}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Access code views today</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Every time a gate or lockbox code is shown it is logged, so owners can see who had access.</Text>
            {accessLog.length === 0 ? (
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>None yet</Text>
            ) : (
              accessLog.map((l, i) => (
                <Text key={i} style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{i + 1}. {l.label} · stop {l.stopId.slice(1)}</Text>
              ))
            )}
          </View>
        ) : null}
        {me.role === 'vet' ? (
          <View style={[styles.card, { backgroundColor: colors.sageLight }]}>
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 19, color: colors.sageDark }}>{VET_NOTE}</Text>
          </View>
        ) : null}
        <View style={styles.card}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>Appearance</Text>
          <ThemeChoice />
        </View>
        <Button label="Switch account" variant="outline" radius={16} height={52} fontSize={15} onPress={openSwitcher} />
        <Button label="Sign out" variant="dark" radius={16} height={52} fontSize={15} onPress={confirmSignOut} />
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>Demo account, no real passwords. Staff appear as roles or IDs only.</Text>
      </ScrollView>
    </View>
  );
}


const styles = StyleSheet.create({
  sub: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3, marginTop: 6 },
  small: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 17, color: colors.text3 },
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 12, gap: 2 },
  statV: { fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal },
  statL: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 6, ...cardEdge },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pinkTint, alignItems: 'center', justifyContent: 'center' },
});
