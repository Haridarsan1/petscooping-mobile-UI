import React from 'react';
import { Appearance, Platform, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import { BellIcon, ChevronRight, InboxIcon, ThemeIcon } from '../../src/components/Icons';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { useCurrentPet } from '../../src/components/PetSwitcher';
import { LatestReport, NoReportYet, latestDone } from '../../src/components/home/LatestReport';
import { NextVisitCard, PendingVisitCard } from '../../src/components/home/NextVisitCard';
import { HealthSnapshot } from '../../src/components/home/HealthSnapshot';
import { PetPhotos } from '../../src/components/home/PetPhotos';
import { ServiceTiles } from '../../src/components/home/ServiceTiles';
import { TodayTaps } from '../../src/components/home/TodayTaps';
import { TimeTint } from '../../src/components/motion/TimeTint';
import { PullToRefresh } from '../../src/components/motion/PullToRefresh';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Illustration } from '../../src/components/illustrations';
import { notifStore, farewellStore } from '../../src/data/appState';
import { useChat } from '../../src/data/chatStore';
import { useClock } from '../../src/data/clockStore';
import { nextVisitFor } from '../../src/data/homeData';
import { useT } from '../../src/data/i18n';
import { useNotifsFor } from '../../src/data/moments';
import { recordsStore } from '../../src/data/petRecords';
import { scheduleStore } from '../../src/data/schedule';
import { useAccount, useHouseholdId } from '../../src/data/session';
import { updateSettings, useSettings } from '../../src/data/settings';
import { pushToast } from '../../src/data/ui';
import { go, useTopPad } from '../../src/nav';
import { colors, fonts, pressEdge, radius } from '../../src/theme';

/**
 * Home answers one question: "what does my pet need today?" In this order and nothing else: greeting and pet photos,
 * the next visit (members), the pet's health (free for everyone: what is due from the records), Today's quick taps,
 * booking at home, and the latest report. Calm: one accent color, no colored outlines. Farewell mode shows only the
 * gentle card and the next visit.
 */
export default withAccountKey(Home);

function Home() {
  const top = useTopPad();
  const t = useT();
  const clock = useClock();
  const hh = useHouseholdId();
  const me = useAccount();
  const { theme } = useSettings();
  const isDark = theme === 'dark' || (theme === 'system' && Appearance.getColorScheme() === 'dark');
  const toggleTheme = () => {
    updateSettings({ theme: isDark ? 'light' : 'dark' });
    if (Platform.OS !== 'web') pushToast(t('Applies the next time you open the app.'));
  };
  const { pet, pets, setPetId, household } = useCurrentPet();
  const { unread: chatUnread } = useChat();
  const { read: notifRead, gone: notifGone } = notifStore.use();
  const notifs = useNotifsFor(hh);
  const { pets: farewellPets } = farewellStore.use();
  scheduleStore.use();
  recordsStore.use();
  if (!household || !pet) return <ScreenSkeleton variant="home" />;

  const quiet = !!farewellPets[pet.id]; // farewell mode: no promotions, reminders or suggestions
  const hasUnread = notifs.some((n) => !notifRead[n.id] && !notifGone[n.id]);
  const unreadChat = chatUnread[hh] ?? 0;
  const next = nextVisitFor(hh);
  const report = latestDone(hh, pet.id);

  return (
    <View style={s.root}>
      <TimeTint minutes={clock.minutes} />
      <PullToRefresh onRefresh={() => new Promise<void>((r) => setTimeout(() => { pushToast('Everything is up to date'); r(); }, 900))} contentContainerStyle={{ paddingTop: top - 8, paddingBottom: 32, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={s.greet}>
          <Text style={s.greetK}>{t(greeting(clock.minutes))}{me?.firstName ? `, ${me.firstName}` : ''}</Text>
          <Text accessibilityRole="header" style={s.greetT}>{quiet ? t('{name}’s care, gently', { name: pet.name }) : t('Here’s {name}’s day', { name: pet.name })}</Text>
        </View>
        <View style={s.headerRow}>
          <PetPhotos pets={pets} current={pet} onPick={setPetId} />
          <View style={s.icons}>
            <RoundBtn label={unreadChat > 0 ? `${t('Inbox')}, ${unreadChat} ${t('unread messages')}` : t('Inbox')} dot={unreadChat > 0} onPress={() => go('/chat')}>
              <InboxIcon size={20} />
            </RoundBtn>
            <RoundBtn label={isDark ? t('Switch to light theme') : t('Switch to dark theme')} onPress={toggleTheme}>
              <ThemeIcon dark={isDark} />
            </RoundBtn>
            <RoundBtn label={hasUnread ? t('Notifications, new updates') : t('Notifications')} dot={hasUnread} onPress={() => go('/notifications')}>
              <BellIcon />
            </RoundBtn>
          </View>
        </View>

        {quiet ? <QuietCard petId={pet.id} name={pet.name} /> : null}
        {next ? <NextVisitCard next={next} /> : quiet ? null : <PendingVisitCard petName={pet.name} />}
        {quiet ? null : <HealthSnapshot petId={pet.id} petName={pet.name} />}
        {quiet ? null : <TodayTaps petId={pet.id} />}
        {quiet ? null : <Section title={t('Book at home')} action={t('All services')} onAction={() => go('/services')} />}
        {quiet ? null : <ServiceTiles pet={pet} pets={pets} household={hh} />}
        {quiet ? null : report ? <LatestReport visit={report} /> : <NoReportYet petName={pet.name} />}
      </PullToRefresh>
    </View>
  );
}

const greeting = (minutes: number) => (minutes < 12 * 60 ? 'Good morning' : minutes < 17 * 60 ? 'Good afternoon' : 'Good evening');

function Section({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={s.section}>
      <Text accessibilityRole="header" style={s.sectionT}>{title}</Text>
      {action && onAction ? (
        <Pressable accessibilityRole="link" accessibilityLabel={action} onPress={onAction} style={s.sectionA}>
          <Text style={s.sectionAT}>{action}</Text>
          <ChevronRight size={16} color={colors.text3} />
        </Pressable>
      ) : null}
    </View>
  );
}

function QuietCard({ petId, name }: { petId: string; name: string }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={t('{name}’s care, gently', { name })} onPress={() => go(`/pets/${petId}/farewell`)} style={s.lesson}>
      <Illustration name="house" size={44} />
      <View style={{ flex: 1 }}>
        <Text style={s.lessonT}>{t('{name}’s care, gently', { name })}</Text>
        <Text style={s.lessonK}>{t('No reminders. Take all the time you need.')}</Text>
      </View>
      <ChevronRight size={18} color={colors.text3} />
    </Pressable>
  );
}

function RoundBtn({ children, label, dot, onPress }: { children: React.ReactNode; label: string; dot?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} {...({ title: label } as object)} onPress={onPress} style={[s.round, pressEdge]}>
      {children}
      {dot ? <View style={s.badgeDot} /> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  greet: { paddingHorizontal: 20, paddingTop: 8, gap: 2 },
  greetK: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  greetT: { fontFamily: fonts.heading, fontSize: 24, letterSpacing: -0.4, color: colors.charcoal },
  section: { marginHorizontal: 20, marginTop: 10, marginBottom: -4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionT: { fontFamily: fonts.bodyXBold, fontSize: 17, letterSpacing: -0.2, color: colors.charcoal },
  sectionA: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2, paddingLeft: 12 },
  sectionAT: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  headerRow: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  icons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: colors.card, backgroundColor: colors.coral },
  lesson: { marginHorizontal: 20, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: radius.xl, padding: 14 },
  lessonK: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 },
  lessonT: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
});
