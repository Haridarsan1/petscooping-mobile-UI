import React, { useState } from 'react';
import { View } from 'react-native';
import { AdminShell } from '../../src/components/AdminShell';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { DemoTag, KV, Panel, Pill } from '../../src/components/admin/kit';
import { Note } from '../../src/components/health/kit';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import { MONEY_CONFIG, MONEY_NOTE, SHARES, SHARE_LABEL, Share, fmt, monthSummary, splitPayment } from '../../src/data/money';
import { DemoPayment, demoPayments } from '../../src/data/moneyDemo';
import { referralFor } from '../../src/data/partners';
import { useSchedule } from '../../src/data/schedule';
import { colors, fonts, type } from '../../src/theme';

const SHARE_COLOR: Record<Share, string> = { pro: colors.leaf, cardFee: colors.borderStrong, referral: colors.purple, firstmeta: colors.sky, partner: colors.coralFill };

/** A horizontal bar for one amount out of a total, drawn with plain views (accessible and cheap). */
function Bar({ label, value, total, color, sub }: { label: string; value: number; total: number; color: string; sub?: string }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (value / total) * 100)) : 0;
  return (
    <View accessible accessibilityLabel={`${label}: ${fmt(value)}${sub ? `, ${sub}` : ''}`} style={{ gap: 3 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.charcoal, flexShrink: 1 }}>{label}</Text>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{fmt(value)}</Text>
      </View>
      <View style={{ height: 10, borderRadius: 5, backgroundColor: colors.surface }}>
        <View style={{ height: 10, borderRadius: 5, width: `${Math.max(pct > 0 ? 2 : 0, pct)}%`, backgroundColor: color }} />
      </View>
    </View>
  );
}

/** Admin Money (Owner and Finance only): the month summary, and the split of each payment. Demo rates; nothing moves money. */
export default function AdminMoney() {
  useSchedule();
  const [sel, setSel] = useState<DemoPayment | null>(null);
  const payments = demoPayments((h) => referralFor(h));
  const m = monthSummary(payments);
  const split = sel ? splitPayment(sel) : null;
  const rows: { label: string; value: number; color: string; sub?: string }[] = [
    { label: 'Paid to Pros', value: m.pros, color: colors.leaf }, { label: 'Vet pass-through', value: m.vetPass, color: colors.sky, sub: 'independent vets, in full' },
    { label: 'Card fees', value: m.cardFees, color: colors.borderStrong }, { label: 'Partner-shop rewards', value: m.rewards, color: colors.purple, sub: 'pending' },
    { label: 'Firstmeta platform fee', value: m.firstmeta, color: colors.sunny }, { label: 'PawKeep margin', value: m.margin, color: colors.coralFill },
  ];
  return (
    <AdminShell active="money">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 28 }]}>Money</Text>
        <DemoTag />
        <Pill text={MONEY_NOTE} tone="gold" />
      </View>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text3, maxWidth: 720 }}>
        What this month’s plans and bookings would collect, and where each dollar goes. Every payment is pending: no money moves in this demo.
      </Text>

      <Panel title="This month">
        <Bar label="Collected · demo" value={m.collected} total={m.collected} color={colors.charcoal} sub={`${m.count} payments`} />
        {rows.map((r) => <Bar key={r.label} label={r.label} value={r.value} total={m.collected} color={r.color} sub={r.sub} />)}
        <Note>Collected = Pros + vet pass-through + card fees + rewards + Firstmeta fee + margin. Rewards are owed once, when a referred customer reaches paid month {MONEY_CONFIG.rewardAtPaidMonth}.</Note>
      </Panel>

      <Panel title={`Payments (${payments.length})`}>
        {payments.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.label}, ${fmt(p.amount)}, pending. Show the split`} onPress={() => setSel(p)} style={{ minHeight: 52, justifyContent: 'center', borderTopWidth: 1, borderTopColor: colors.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{p.label}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{p.who}{p.referral ? ' · referred by a partner shop' : ''}</Text>
              </View>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{fmt(p.amount)}</Text>
              <Pill text="Pending" tone="gold" />
            </View>
          </Pressable>
        ))}
      </Panel>

      <BottomSheet visible={!!sel} onClose={() => setSel(null)} title="Where this payment goes" snap="full">
        {sel && split ? (
          <View style={{ gap: 10 }}>
            <KV k="Payment" v={sel.label} sub={`${fmt(split.total)} · pending · ${MONEY_NOTE}`} />
            <View accessibilityRole="image" accessibilityLabel={SHARES.map((k) => `${SHARE_LABEL[k]} ${fmt(split[k])}`).join(', ')} style={{ flexDirection: 'row', height: 18, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.surface }}>
              {SHARES.filter((k) => split[k] > 0).map((k) => <View key={k} style={{ flex: split[k], backgroundColor: SHARE_COLOR[k] }} />)}
            </View>
            {SHARES.map((k) => <Bar key={k} label={k === 'pro' ? (split.vet ? 'Independent vet (pass-through)' : sel.source === 'tip' ? 'Pro (tip, 100%)' : sel.kind === 'yard' || sel.kind === 'litter' ? 'Pro (per stop, payroll)' : 'Pro') : SHARE_LABEL[k]} value={split[k]} total={split.total} color={SHARE_COLOR[k]} />)}
            {sel.referral ? <Note>Referred by a partner shop. The reward is paid once, at paid month {MONEY_CONFIG.rewardAtPaidMonth}; this is paid month {sel.referral.monthNumber}.</Note> : null}
            <Note>{MONEY_NOTE}. Shares add up to the amount paid.</Note>
            <Button label="Close" variant="ghost" height={44} fontSize={15} onPress={() => setSel(null)} />
          </View>
        ) : null}
      </BottomSheet>
    </AdminShell>
  );
}
