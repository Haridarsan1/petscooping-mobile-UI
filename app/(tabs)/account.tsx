import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Avatar, RoleBadge } from '../../src/components/Avatar';
import { Button } from '../../src/components/Button';
import { ChevronRight } from '../../src/components/Icons';
import { PerksList } from '../../src/components/partners/PerksList';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { Text } from '../../src/components/ScaledText';
import { withAccountKey } from '../../src/components/withAccountKey';
import { api } from '../../src/data/api';
import { useChat } from '../../src/data/chatStore';
import { useT } from '../../src/data/i18n';
import { petImages } from '../../src/data/images';
import { usePlan } from '../../src/data/planStore';
import { useAccount, useCan, useHouseholdId } from '../../src/data/session';
import { confirmSignOut, openAskOwner } from '../../src/data/ui';
import { useApi } from '../../src/data/useApi';
import type { Household } from '../../src/data/types';
import { quotePlan } from '../../src/pricing';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, radius, type, cardEdge } from '../../src/theme';

export default withAccountKey(Account);

type Row = { id: string; label: string; sub?: string; href: string; badge?: string };

/** Account: pets (with Add pet), plan and billing, household, profile, settings, notifications, help and sign out. */
function Account() {
  const top = useTopPad();
  const t = useT();
  const me = useAccount();
  const hh = useHouseholdId();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const canAdd = useCan('pets.add');
  const [plan] = usePlan();
  const quote = quotePlan(plan);
  const unread = useChat().unread[hh] ?? 0;
  if (!me || !household) return <ScreenSkeleton variant="profile" />;

  const rows: Row[] = [
    { id: 'billing', label: 'Billing', href: '/profile?s=plan' },
    { id: 'household', label: 'Household', href: '/profile?s=household' },
    { id: 'profile', label: 'Profile', href: '/profile?s=profile' },
    { id: 'settings', label: 'Settings', href: '/profile?s=settings' },
    { id: 'notifications', label: 'Notification settings', href: '/profile?s=notifications' },
    { id: 'help', label: 'Help', href: '/profile?s=help' },
  ];
  const top2: Row[] = [
    { id: 'messages', label: 'Messages', sub: unread > 0 ? `${unread} ${unread === 1 ? t('unread message') : t('unread messages')}` : t('Chat with your care team'), href: '/chat' },
    { id: 'plan', label: 'Your plan', sub: `$${quote.total}/${t('month')} · ${t('demo')}`, href: '/plan' },
  ];

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Text accessibilityRole="header" style={type.h1}>{t('Account')}</Text>

        <View style={s.who}>
          <Avatar account={me} size={56} />
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.name}>{me.name}</Text>
            <RoleBadge account={me} />
          </View>
        </View>

        <View style={s.list}>
          {top2.map((r, i) => (
            <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={`${t(r.label)}${r.sub ? `. ${r.sub}` : ''}`} onPress={() => go(r.href)} style={[s.row, i < top2.length - 1 ? s.rule : null]}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>{t(r.label)}</Text>
                {r.sub ? <Text style={s.sub} numberOfLines={1}>{r.sub}</Text> : null}
              </View>
              {r.id === 'messages' && unread > 0 ? <View accessible accessibilityLabel={`${unread} unread`} style={s.count}><Text style={s.countTxt}>{unread > 9 ? '9+' : unread}</Text></View> : null}
              <ChevronRight size={18} color={colors.text3} />
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 8 }}>
          <Text accessibilityRole="header" style={s.h2}>{t('My pets')}</Text>
          {household.pets.map((p) => (
            <Pressable key={p.id} accessibilityRole="link" accessibilityLabel={`${p.name}, ${p.breed}${p.ageLabel ? `, ${p.ageLabel}` : ''}`} onPress={() => go(`/pets/${p.id}`)} style={s.pet}>
              <Image source={petImages[p.image]} style={s.petImg} accessibilityLabel="" />
              <View style={{ flex: 1 }}>
                <Text style={s.petName}>{p.name}</Text>
                <Text style={s.sub} numberOfLines={1}>{p.breed}{p.ageLabel ? ` · ${p.ageLabel}` : ''}</Text>
              </View>
              <ChevronRight size={18} color={colors.text3} />
            </Pressable>
          ))}
          <Button label={t('Add pet')} variant="outline" height={48} fontSize={15} onPress={() => (canAdd ? go('/pets/new') : openAskOwner('add a pet'))} />
        </View>

        <PerksList household={hh} who={me.name} />

        <View style={s.list}>
          {rows.map((r, i) => (
            <Pressable key={r.id} accessibilityRole="link" accessibilityLabel={`${t(r.label)}${r.sub ? `. ${r.sub}` : ''}`} onPress={() => go(r.href)} style={[s.row, i < rows.length - 1 ? s.rule : null]}>
              <View style={{ flex: 1 }}>
                <Text style={s.rowTitle}>{t(r.label)}</Text>
                {r.sub ? <Text style={s.sub} numberOfLines={1}>{r.sub}</Text> : null}
              </View>
              <ChevronRight size={18} color={colors.text3} />
            </Pressable>
          ))}
        </View>

        <Button label={t('Sign out')} variant="dark" height={52} fontSize={15} onPress={confirmSignOut} />
        <Text style={s.muted}>{t('Demonstration data. Nothing here is real, and no payment is taken.')}</Text>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, ...cardEdge },
  name: { fontFamily: fonts.heading, fontSize: 18, color: colors.charcoal },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  pet: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.lg, padding: 10, ...cardEdge },
  petImg: { width: 44, height: 44, borderRadius: 22 },
  petName: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  sub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  list: { backgroundColor: colors.card, borderRadius: radius.xl, paddingHorizontal: 14, ...cardEdge },
  row: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  rule: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowTitle: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  count: { minWidth: 22, height: 22, borderRadius: 11, paddingHorizontal: 6, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  countTxt: { fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill },
  muted: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 18, color: colors.text3, textAlign: 'center' },
});
