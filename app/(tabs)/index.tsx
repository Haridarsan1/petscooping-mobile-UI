import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { BellIcon, ChatIcon, ChevronRight } from '../../src/components/Icons';
import { PetSwitcher, useCurrentPet } from '../../src/components/PetSwitcher';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { StoryViewer } from '../../src/components/StoryViewer';
import { NeedsAttentionCard } from '../../src/components/health/NeedsAttentionCard';
import { DueToday } from '../../src/components/home/DueToday';
import { FirstStep, FirstWeek } from '../../src/components/home/FirstWeek';
import { NextVisitCard, PendingVisitCard } from '../../src/components/home/NextVisitCard';
import { QuickLog } from '../../src/components/home/QuickLog';
import { TimeTint } from '../../src/components/motion/TimeTint';
import { PullToRefresh } from '../../src/components/motion/PullToRefresh';
import { withAccountKey } from '../../src/components/withAccountKey';
import { Illustration } from '../../src/components/illustrations';
import { api } from '../../src/data/api';
import { notifStore } from '../../src/data/appState';
import { farewellStore } from '../../src/data/appState';
import { careLogStore, hasRoutine, progressOf, routineOf, useTodayItems } from '../../src/data/careLog';
import { useChat } from '../../src/data/chatStore';
import { greetingFor, useClock } from '../../src/data/clockStore';
import { nextVisitFor } from '../../src/data/homeData';
import { useT } from '../../src/data/i18n';
import { petImages } from '../../src/data/images';
import { suggestionFor } from '../../src/data/lessonSuggest';
import { useNotifsFor } from '../../src/data/moments';
import { recordsStore, vaccinesOf } from '../../src/data/petRecords';
import { customerVisits, scheduleStore } from '../../src/data/schedule';
import { useAccount, useHouseholdId } from '../../src/data/session';
import { Story } from '../../src/data/types';
import { TODAY_LABEL } from '../../src/data/today';
import { pushToast } from '../../src/data/ui';
import { useApi } from '../../src/data/useApi';
import { go, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

export default withAccountKey(Home);

function Home() {
  const top = useTopPad();
  const t = useT();
  const clock = useClock();
  const me = useAccount();
  const hh = useHouseholdId();
  const { pet, pets, setPetId, household } = useCurrentPet();
  const storiesLoaded = useApi<Story[]>(() => api.getStories(), []);
  const { unread: chatUnread } = useChat();
  const { read: notifRead, gone: notifGone } = notifStore.use();
  const notifs = useNotifsFor(hh);
  const { pets: farewellPets } = farewellStore.use();
  scheduleStore.use();
  recordsStore.use();
  const log = careLogStore.use();
  const items = useTodayItems(pet?.id ?? '');
  const reduce = useReduceMotion();
  const [seenStories, setSeenStories] = useState<Record<string, boolean>>({});
  const [storyIdx, setStoryIdx] = useState(-1);

  const narrow = useWindowDimensions().width < 360;
  if (!household || !pet) return <ScreenSkeleton variant="home" />;

  const quiet = !!farewellPets[pet.id]; // farewell mode: no reminders, no suggestions, nothing to log
  const stories: Story[] = (storiesLoaded ?? []).map((s) => (seenStories[s.id] ? { ...s, seen: true } : s));
  const hasUnread = notifs.some((n) => !notifRead[n.id] && !notifGone[n.id]);
  const unreadChat = chatUnread[hh] ?? 0;
  const next = nextVisitFor(hh);
  const routine = routineOf(pet.id, log);
  const setUp = hasRoutine(routine);
  const prog = progressOf(items);
  const lesson = suggestionFor(pet.id, pet.species);
  const v = customerVisits(hh);
  const newOwner = !quiet && v.past.length === 0 && !setUp;
  const steps: FirstStep[] = [
    { id: 'routine', label: 'Set up the routine', done: setUp, href: `/pets/${pet.id}/routine` },
    { id: 'records', label: 'Add vet records', done: vaccinesOf(pet.id).length > 0, href: `/health?tab=documents&pet=${pet.id}` },
    { id: 'lesson', label: 'Try a lesson', done: Object.keys(log.lessons).length > 0, href: lesson.href },
  ];
  const greeting = t('{greeting}, {name}', { greeting: t(greetingFor(clock.minutes)), name: me?.firstName ?? household.owner.firstName });

  return (
    <View style={s.root}>
      <TimeTint minutes={clock.minutes} />
      <PullToRefresh onRefresh={() => new Promise<void>((r) => setTimeout(() => { pushToast('Everything is up to date'); r(); }, 900))} contentContainerStyle={{ paddingTop: top - 8, paddingBottom: 28, gap: 14 }} showsVerticalScrollIndicator={false}>
        {/* Header: one small row, then the greeting */}
        <View style={s.headerRow}>
          <PetSwitcher pets={pets} current={pet} onPick={setPetId} />
          <View style={s.icons}>
            <RoundBtn label={unreadChat > 0 ? `${t('Chat with your Care Coordinator')}, ${unreadChat} ${t('unread messages')}` : t('Chat with your Care Coordinator')} count={unreadChat} onPress={() => go('/chat')}>
              <ChatIcon size={19} />
            </RoundBtn>
            <RoundBtn label={hasUnread ? t('Notifications, new updates') : t('Notifications')} dot={hasUnread} onPress={() => go('/notifications')}>
              <BellIcon />
            </RoundBtn>
          </View>
        </View>
        <View style={{ paddingHorizontal: 20, gap: 2 }}>
          <Text accessibilityRole="header" style={[s.greeting, narrow ? { fontSize: 22, lineHeight: 28 } : null]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{greeting}</Text>
          <Text style={s.date}>{TODAY_LABEL}</Text>
        </View>

        {/* 1. the next or live visit */}
        {next ? <NextVisitCard next={next} /> : quiet ? null : <PendingVisitCard petName={pet.name} />}

        {/* 2. what is due (routine and vet only), or the first-week checklist */}
        {quiet ? <QuietCard petId={pet.id} name={pet.name} /> : newOwner ? <FirstWeek steps={steps} /> : null}
        {quiet || newOwner ? null : <DueToday petId={pet.id} petName={pet.name} items={items} hasRoutine={setUp} />}

        {/* 3. quick log */}
        {quiet ? null : <QuickLog petId={pet.id} />}

        {/* below the fold */}
        {!quiet && items.length > 0 ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`${t('Routine progress')}: ${prog.done} ${t('of')} ${prog.total} ${t('done today')}`} onPress={() => go('/care')} style={s.progress}>
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={s.progTitle}>{prog.done} {t('of')} {prog.total} {t('done today')}</Text>
              <View style={s.track}><View style={[s.fill, { width: `${prog.total ? (prog.done / prog.total) * 100 : 0}%` }]} /></View>
            </View>
            <ChevronRight size={18} color={colors.text3} />
          </Pressable>
        ) : null}

        {quiet ? null : <NeedsAttentionCard householdId={hh} />}

        {quiet ? null : (
          <Pressable accessibilityRole="link" accessibilityLabel={`${t('Lesson')}: ${t(lesson.title)}, ${lesson.min} ${t('min')}`} onPress={() => go(lesson.href)} style={s.lesson}>
            <Illustration name="treat" size={44} />
            <View style={{ flex: 1 }}>
              <Text style={s.lessonK}>{t('Try a lesson')} · {lesson.min} {t('min')}</Text>
              <Text style={s.lessonT}>{t(lesson.title)}</Text>
            </View>
            <ChevronRight size={18} color={colors.text3} />
          </Pressable>
        )}

        {stories.length > 0 ? (
          <View style={{ gap: 8 }}>
            <Text accessibilityRole="header" style={[s.h2, { paddingHorizontal: 20 }]}>{t('Stories')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.storyRow}>
              {stories.map((st, i) => (
                <StoryChip key={st.id} story={st} onPress={() => setStoryIdx(i)} reduce={reduce} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </PullToRefresh>

      {storyIdx >= 0 ? (
        <StoryViewer
          stories={stories}
          startIndex={storyIdx}
          onClose={() => setStoryIdx(-1)}
          onSeen={(id) => setSeenStories((m) => ({ ...m, [id]: true }))}
        />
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

function RoundBtn({ children, label, dot, count, onPress }: { children: React.ReactNode; label: string; dot?: boolean; count?: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} {...({ title: label } as object)} onPress={onPress} style={[s.round, chunky]}>
      {children}
      {count ? (
        <View style={[s.countBadge, { backgroundColor: colors.coralFill }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill }}>{count > 9 ? '9+' : count}</Text></View>
      ) : dot ? <View style={s.badgeDot} /> : null}
    </Pressable>
  );
}

function StoryChip({ story, onPress, reduce }: { story: Story; onPress: () => void; reduce: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce || story.seen) return;
    r.value = withRepeat(withTiming(360, { duration: 6000, easing: Easing.linear }), -1);
  }, [reduce, story.seen, r]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${story.label}, ${story.seen ? 'seen' : 'new'} story`} onPress={onPress} style={s.storyChip}>
      <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: 32, borderWidth: 3, borderColor: story.seen ? colors.borderStrong : colors.coral, borderTopColor: story.seen ? colors.borderStrong : colors.gold, borderRightColor: story.seen ? colors.borderStrong : colors.sage },
            spin,
          ]}
        />
        <Image source={petImages[story.image]} style={s.storyImg} accessibilityLabel="" />
      </View>
      <Text style={s.storyLabel}>{story.label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  headerRow: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  icons: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  greeting: { fontFamily: fonts.headingBold, fontSize: 26, lineHeight: 32, color: colors.charcoal },
  date: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text3 },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  countBadge: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: colors.card, backgroundColor: colors.coral },
  progress: { marginHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.xl, padding: 14 },
  progTitle: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.surface, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.leaf },
  lesson: { marginHorizontal: 20, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.sunnyTint, borderRadius: radius.xl, padding: 14 },
  lessonK: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2 },
  lessonT: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  h2: { fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal },
  storyRow: { gap: 12, paddingHorizontal: 20, paddingBottom: 2 },
  storyChip: { width: 88, alignItems: 'center', gap: 6 },
  storyImg: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: colors.cream },
  storyLabel: { fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 16, color: colors.charcoal, textAlign: 'center' },
});

