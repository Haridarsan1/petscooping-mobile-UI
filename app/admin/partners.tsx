import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../src/components/AdminShell';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { DemoTag, KV, Panel, Pill } from '../../src/components/admin/kit';
import { Note } from '../../src/components/health/kit';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { QRCode } from '../../src/components/partners/QRCode';
import { copyPartnerCode, printPartnerQr } from '../../src/components/partners/qrActions';
import { Text } from '../../src/components/ScaledText';
import { MONEY_CONFIG, fmt } from '../../src/data/money';
import { KIND_LABEL, PARTNER_NOTE, PartnerStats, WELCOME_OFFER, allStats, totalsOf, usePartners } from '../../src/data/partners';
import { can } from '../../src/data/permissions';
import { useAccount } from '../../src/data/session';
import { colors, fonts, type } from '../../src/theme';

const pct = (r: number | null) => (r === null ? 'No paying customers yet' : `${Math.round(r * 100)}%`);

/** Admin Partners (Owner and Finance): each partner's signups, paying customers, 2nd-month retention and rewards owed (pending). */
export default function AdminPartners() {
  const { referrals } = usePartners();
  const me = useAccount();
  const readOnly = !can(me, 'money.view'); // Operations sees Partners read-only; Owner and Finance also see Money
  const [sel, setSel] = useState<PartnerStats | null>(null);
  const stats = allStats(referrals);
  const tot = totalsOf(stats);
  return (
    <AdminShell active="partners">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Partners</Text>
        <DemoTag />
        <Pill text="Rewards pending" tone="gold" />
        {readOnly ? <Pill text="Read-only" tone="gold" /> : null}
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text3, maxWidth: 720 }}>
        Pet shops, shelters, apartment managers and realtors send customers with a code or a QR. A new customer gets “{WELCOME_OFFER}”. A partner earns {fmt(MONEY_CONFIG.partnerReward)} once, when that customer reaches paid month {MONEY_CONFIG.rewardAtPaidMonth}. {PARTNER_NOTE}
      </Text>

      <Panel title="All partners">
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 24 }}>
          <KV k="Signups" v={String(tot.signups)} />
          <KV k="Paying customers" v={String(tot.paying)} />
          <KV k="Rewards owed" v={fmt(tot.rewardsOwed)} sub={`${tot.rewardCount} rewards · pending`} />
        </View>
      </Panel>

      <Panel title={`Partners (${stats.length})`}>
        {stats.map((s) => (
          <Pressable key={s.partner.id} accessibilityRole="button" accessibilityLabel={`${s.partner.name}, ${s.signups} signups, ${s.paying} paying, rewards owed ${fmt(s.rewardsOwed)}, pending. Open`} onPress={() => setSel(s)} style={{ minHeight: 64, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <View style={{ flex: 1, minWidth: 200 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{s.partner.name}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{KIND_LABEL[s.partner.kind]} · {s.partner.code} · {s.partner.zip}</Text>
              </View>
              <Cell k="Signups" v={String(s.signups)} />
              <Cell k="Paying" v={String(s.paying)} />
              <Cell k="2nd month" v={pct(s.retention)} />
              <Cell k="Owed" v={fmt(s.rewardsOwed)} />
              <Pill text="Pending" tone="gold" />
            </View>
          </Pressable>
        ))}
      </Panel>

      <BottomSheet visible={!!sel} onClose={() => setSel(null)} title={sel?.partner.name ?? 'Partner'} snap="full">
        {sel ? (
          <View style={{ gap: 12 }}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <QRCode code={sel.partner.code} size={180} />
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, letterSpacing: 1.2, color: colors.charcoal }}>{sel.partner.code}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{KIND_LABEL[sel.partner.kind]} · {sel.partner.blurb}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Copy code" variant="outline" height={48} fontSize={15} flex onPress={() => copyPartnerCode(sel.partner)} />
              <Button label="Print QR" variant="dark" height={48} fontSize={15} flex onPress={() => printPartnerQr(sel.partner)} />
            </View>
            <KV k="Signups" v={String(sel.signups)} />
            <KV k="Paying customers" v={String(sel.paying)} />
            <KV k="2nd-month retention" v={pct(sel.retention)} sub={`${sel.reached2} of ${sel.paying} paying customers paid a 2nd month`} />
            <KV k="Rewards owed" v={fmt(sel.rewardsOwed)} sub={`${sel.rewardCount} × ${fmt(MONEY_CONFIG.partnerReward)} · pending, nothing is paid in this demo`} />
            <Note>{PARTNER_NOTE}</Note>
            <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={() => setSel(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </AdminShell>
  );
}

function Cell({ k, v }: { k: string; v: string }) {
  return (
    <View style={{ minWidth: 64, alignItems: 'flex-end' }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{v}</Text>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{k}</Text>
    </View>
  );
}
