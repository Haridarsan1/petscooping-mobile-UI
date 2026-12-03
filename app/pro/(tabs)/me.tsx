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
import { PAYOUT_NOTE, earnings } from '../../../src/data/payouts';
import { useProOps } from '../../../src/data/proOps';
import { useSchedule } from '../../../src/data/schedule';
import { withAccountKey } from '../../../src/components/withAccountKey';
import { VET_NOTE } from '../../../src/data/servicesContent';
import { useAccount } from '../../../src/data/session';
import { confirmSignOut, openSwitcher } from '../../../src/data/ui';
import { ExpiryBanner } from '../../../src/components/pro/ExpiryBanner';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type } from '../../../src/theme';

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
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Earnings per visit</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={styles.stat} accessible accessibilityLabel={`Today ${pay.today} dollars`}><Text style={styles.statV}>{money(pay.today)}</Text><Text style={styles.statL}>Today</Text></View>
            <View style={styles.stat} accessible accessibilityLabel={`This week ${pay.week} dollars`}><Text style={styles.statV}>{money(pay.week)}</Text><Text style={styles.statL}>This week</Text></View>
          </View>
          {pay.lines.map((l) => (
            <View key={l.visitId} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6 }}>
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 }}>{l.date} · {l.label}</Text>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{me.role === 'vet' ? 'n/a' : money(l.amount)}</Text>
            </View>
          ))}
          {pay.lines.length === 0 ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>No completed visits yet.</Text> : null}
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

const money = (n: number) => '$' + String(n);

const styles = StyleSheet.create({
  stat: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, padding: 12, gap: 2 },
  statV: { fontFamily: fonts.heading, fontSize: 22, color: colors.charcoal },
  statL: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 16, gap: 6 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.pinkTint, alignItems: 'center', justifyContent: 'center' },
});
