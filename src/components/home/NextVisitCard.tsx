import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Illustration } from '../illustrations';
import { Badge } from '../Badge';
import { Button } from '../Button';
import { ProChip } from '../ProChip';
import { Text } from '../ScaledText';
import type { NextVisit } from '../../data/homeData';
import { useT } from '../../data/i18n';
import { ServiceIcon } from '../service/ServiceIcon';
import { farewellStore } from '../../data/appState';
import { STATUS_TONE, serviceColor, visitStateOf } from '../../theme/serviceColors';
import { go } from '../../nav';
import { useTourTarget } from '../demo/useTourTarget';
import { colors, fonts, radius } from '../../theme';

/** First card on Home: the live or next visit with its status, time, Care Pro ID and one button (Track or Report). */
export function NextVisitCard({ next }: { next: NextVisit }) {
  const t = useT();
  const live = next.moment === 'live';
  const tour = useTourTarget('home-next-visit');
  const quiet = !!farewellStore.use().pets[next.visit.petId ?? ''];
  return (
    <View {...tour} style={[s.card, { borderLeftColor: serviceColor(next.visit.service, quiet).fill }]}>
      <View style={s.top}>
        <ServiceIcon service={next.visit.service} size={48} quiet={quiet} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={s.title} numberOfLines={2}>{next.title}</Text>
          <View accessibilityLiveRegion="polite"><Badge small label={t(next.status)} tone={quiet ? 'sage' : STATUS_TONE[visitStateOf(next.visit.status, next.visit.flag)]} dot={live} /></View>
        </View>
      </View>
      <ProChip staffId={next.visit.proId} />
      <View style={s.bottom}>
        <Button label={t('Message')} variant="outline" height={44} fontSize={15} onPress={() => go('/chat')} />
        <Button label={t(next.action)} variant={live || next.moment === 'done' ? 'primary' : 'dark'} height={44} fontSize={15} onPress={() => go(next.href)} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, gap: 10, borderLeftWidth: 6, borderBottomWidth: 4, borderBottomColor: colors.lip },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { fontFamily: fonts.heading, fontSize: 17, lineHeight: 22, color: colors.charcoal },
  status: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.text2 },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 },
  pro: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
});

/** First week, no visit yet: honest and calm. Never a date we do not have. */
export function PendingVisitCard({ petName }: { petName: string }) {
  const t = useT();
  return (
    <View style={[s.card, { borderLeftColor: colors.gold }]}>
      <View style={s.top}>
        <Illustration name="van" size={44} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text accessibilityRole="header" style={s.title}>{t('Your first visit is being scheduled')}</Text>
          <Text style={s.status}>{t('We’ll message you.')}</Text>
        </View>
      </View>
      <View style={s.bottom}>
        <Badge label={t('Pending')} tone="gold" dot accessibilityLabel={`${t('Pending')}: ${petName}`} />
        <Button label={t('Message us')} variant="light" height={44} fontSize={15} onPress={() => go('/chat')} />
      </View>
    </View>
  );
}
