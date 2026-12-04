import React from 'react';
import { ScrollView, View } from 'react-native';
import { Avatar } from '../../src/components/Avatar';
import { Badge } from '../../src/components/Badge';
import { Button } from '../../src/components/Button';
import { Note } from '../../src/components/health/kit';
import { QRCode } from '../../src/components/partners/QRCode';
import { copyPartnerCode, printPartnerQr } from '../../src/components/partners/qrActions';
import { Text } from '../../src/components/ScaledText';
import { MONEY_CONFIG, fmt } from '../../src/data/money';
import { KIND_LABEL, PARTNER_NOTE, WELCOME_OFFER, partnerById, statsFor, usePartners } from '../../src/data/partners';
import { useAccount } from '../../src/data/session';
import { confirmSignOut, openSwitcher } from '../../src/data/ui';
import { useTopPad } from '../../src/nav';
import { colors, fonts, radius, type } from '../../src/theme';

/**
 * Partner store (read-only): one screen with this store's own signups and rewards. Customers are shown as numbers, never
 * by name, and there is no pricing or admin here. Demo partner, pending rewards.
 */
export default function PartnerStore() {
  const top = useTopPad();
  const me = useAccount();
  const { referrals } = usePartners();
  const partner = partnerById(me?.partnerId);
  if (!me || !partner) return null;
  const st = statsFor(partner, referrals);
  const mine = referrals.filter((r) => r.partnerId === partner.id);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Avatar account={me} size={52} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 24, lineHeight: 29 }]}>{partner.name}</Text>
          <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}><Badge label={KIND_LABEL[partner.kind]} tone="neutral" /><Badge label="Read-only · demo" tone="gold" /></View>
        </View>
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 10, alignItems: 'center' }}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text2, textAlign: 'center' }}>Put this at your counter. New customers get “{WELCOME_OFFER}”.</Text>
        <QRCode code={partner.code} size={170} />
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 20, letterSpacing: 1.4, color: colors.charcoal }}>{partner.code}</Text>
        <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
          <Button label="Copy code" variant="outline" height={48} fontSize={15} flex onPress={() => copyPartnerCode(partner)} />
          <Button label="Print QR" variant="dark" height={48} fontSize={15} flex onPress={() => printPartnerQr(partner)} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Stat k="Signups" v={String(st.signups)} />
        <Stat k="Paying" v={String(st.paying)} />
        <Stat k="Rewards" v={fmt(st.rewardsOwed)} sub="pending" />
      </View>

      <View style={{ backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 }}>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal, paddingTop: 12 }}>Your signups</Text>
        {mine.map((r, i) => {
          const earned = r.paidMonths >= MONEY_CONFIG.rewardAtPaidMonth;
          const label = `Customer #${String(i + 1).padStart(3, '0')}`;
          const line = r.paidMonths === 0 ? 'Signed up, not paying yet' : `${r.paidMonths} paid ${r.paidMonths === 1 ? 'month' : 'months'}`;
          return (
            <View key={r.id} accessible accessibilityLabel={`${label}, ${line}${earned ? `, reward ${fmt(MONEY_CONFIG.partnerReward)} pending` : ''}`} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border, paddingVertical: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{label}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{line}</Text>
              </View>
              {earned ? <Badge label={`${fmt(MONEY_CONFIG.partnerReward)} pending`} tone="gold" /> : null}
            </View>
          );
        })}
        <View style={{ height: 8 }} />
      </View>

      <Note>A reward of {fmt(MONEY_CONFIG.partnerReward)} is owed once, when a customer you sent reaches paid month {MONEY_CONFIG.rewardAtPaidMonth}. {PARTNER_NOTE}</Note>
      <Button label="Switch account" variant="outline" height={48} fontSize={15} onPress={openSwitcher} />
      <Button label="Sign out" variant="dark" height={48} fontSize={15} onPress={confirmSignOut} />
    </ScrollView>
  );
}

function Stat({ k, v, sub }: { k: string; v: string; sub?: string }) {
  return (
    <View accessible accessibilityLabel={`${k}: ${v}${sub ? `, ${sub}` : ''}`} style={{ flex: 1, backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: 12, gap: 2 }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 22, color: colors.charcoal }}>{v}</Text>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{k}{sub ? ` · ${sub}` : ''}</Text>
    </View>
  );
}
