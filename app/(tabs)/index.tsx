import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScreenSkeleton } from '../../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, {
  useAnimatedScrollHandler,
  Easing,
  FadeInDown,
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Celebration } from '../../src/components/juicy/Celebration';
import { QuestCelebration, QuestsCard } from '../../src/components/juicy/QuestsCard';
import { petLevel } from '../../src/data/quests';
import * as Haptics from 'expo-haptics';
import { BellIcon, ChatIcon, ChevronRight, PawIcon, PlusIcon } from '../../src/components/Icons';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { CareRings } from '../../src/components/CareRings';
import { Chip } from '../../src/components/Chip';
import { PipTip } from '../../src/components/pip/PipTip';
import { NeedsAttentionCard } from '../../src/components/health/NeedsAttentionCard';
import { StoryViewer } from '../../src/components/StoryViewer';
import { SwipeCard, SwipeCardHandle } from '../../src/components/SwipeCard';
import { api } from '../../src/data/api';
import { NOTIFS } from '../../src/data/appContent';
import { farewellStore, notifStore } from '../../src/data/appState';
import { petImages } from '../../src/data/images';
import { CardTheme, HomeFeed, Household, PLAY_GOAL_MINUTES, Story } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { go, replace, useTopPad } from '../../src/nav';
import { chunky, colors, fonts, radius, shadows, type } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { Avatar } from '../../src/components/Avatar';
import { withAccountKey } from '../../src/components/withAccountKey';
import { HOUSEHOLD_PETS } from '../../src/data/accounts';
import { useChat } from '../../src/data/chatStore';
import { CollapsingBar } from '../../src/components/motion/CollapsingBar';
import { TimeTint } from '../../src/components/motion/TimeTint';
import { comingSoon, pushToast } from '../../src/data/ui';
import { PullToRefresh } from '../../src/components/motion/PullToRefresh';
import { questEvent } from '../../src/data/quests';
import { greetingFor, useClock } from '../../src/data/clockStore';
import { useT } from '../../src/data/i18n';
import { useNotifsFor } from '../../src/data/moments';
import { currentHouseholdId, useAccount, useCan, useHouseholdId } from '../../src/data/session';
import { openEmergency, openSwitcher } from '../../src/data/ui';
import { usePlan } from '../../src/data/planStore';
import { withPreferredDay } from '../../src/data/preferredDay';
import { useTourTarget } from '../../src/components/demo/useTourTarget';
import { Badge } from '../../src/components/Badge';

const THEMES: Record<CardTheme, { bg: string; fg: string; tagBg: string; tagFg: string; tagLip: string; btnBg: string; btnFg: string }> = {
  dark: { bg: colors.inverse, fg: colors.onFill, tagBg: 'rgba(255,255,255,.18)', tagFg: colors.onFill, tagLip: 'rgba(255,255,255,.3)', btnBg: colors.coralFill, btnFg: colors.onFill },
  sage: { bg: colors.sageLight, fg: colors.charcoal, tagBg: colors.card, tagFg: colors.sageDark, tagLip: colors.lip, btnBg: colors.inverse, btnFg: colors.onFill },
  gold: { bg: colors.goldTint, fg: colors.charcoal, tagBg: colors.card, tagFg: colors.goldDark, tagLip: colors.lip, btnBg: colors.inverse, btnFg: colors.onFill },
  pink: { bg: colors.pinkTint, fg: colors.charcoal, tagBg: colors.card, tagFg: colors.coralPressed, tagLip: colors.lip, btnBg: colors.coralFill, btnFg: colors.onFill },
};

export default withAccountKey(Home);

function Home() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const storiesLoaded = useApi<Story[]>(() => api.getStories(), []);
  const [petId, setPetId] = useState<string>(() => HOUSEHOLD_PETS[currentHouseholdId()][0]);
  const t = useT();
  const clock = useClock();
  const me = useAccount();
  const canAddPet = useCan('pets.add');
  const canEditPlan = useCan('plan.edit');
  const householdId = useHouseholdId();
  const { unread: chatUnread } = useChat();
  const feed = useApi<HomeFeed>(() => api.getHomeFeed(petId), [petId]);
  const passport = useApi(() => api.getPassport(), [petId]);
  const lvl = petLevel(passport ? passport.stamps.filter((x) => x.earned).length : 0);

  const [seenStories, setSeenStories] = useState<Record<string, boolean>>({});
  const stories: Story[] = (storiesLoaded ?? []).map((s) => (seenStories[s.id] ? { ...s, seen: true } : s));
  const [storyIdx, setStoryIdx] = useState(-1);

  const [cardIdx, setCardIdx] = useState(0);
  const [play, setPlay] = useState<number | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [glowKey, setGlowKey] = useState(0);
  const [partyRing, setPartyRing] = useState(false);
  const [menuPet, setMenuPet] = useState<{ id: string; name: string } | null>(null);
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<SwipeCardHandle>(null);
  const tourRings = useTourTarget('home-rings');
  const [plan] = usePlan();
  const { read: notifRead, gone: notifGone } = notifStore.use();
  const notifs = useNotifsFor(householdId);
  const { pets: farewellPets } = farewellStore.use();
  const quiet = !!farewellPets[petId]; // farewell mode: no celebrations, promotions or reminders

  const [prevPet, setPrevPet] = useState(petId);
  if (prevPet !== petId) {
    setPrevPet(petId);
    setCardIdx(0);
    setPlay(null);
  }
  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const pet = household?.pets.find((p) => p.id === petId);
  const rings = feed ? { ...feed.rings, play: play ?? feed.rings.play } : null;

  const showToast = (t: string) => {
    setToast(t);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2300);
  };

  const logPlay = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const res = await api.logPlay(petId, 15);
    questEvent('play', 15);
    setPlay(res.play);
    if (quiet) {
      showToast('15 min play logged');
      return;
    }
    setBurstKey((k) => k + 1);
    if (res.closed) { setGlowKey((k) => k + 1); if (!quiet) setPartyRing(true); }
    showToast(res.closed ? 'Play ring closed! Stamp earned' : '+15 min play logged');
  };

  const nextCard = () => setCardIdx((i) => i + 1);

  if (!household || !feed || !pet || !rings) {
    return <ScreenSkeleton variant="home" />;
  }

  const doneCount = feed.week.filter((d) => d.done).length;
  const cards = quiet ? [] : feed.cards.map((c) => withPreferredDay(c, plan));
  const hasUnread = notifs.some((n) => !notifRead[n.id] && !notifGone[n.id]);
  const card = cards[cardIdx];
  const left = cards.length - cardIdx;
  const th = card ? THEMES[card.theme] : THEMES.sage;
  const pct = (v: number) => Math.round(v * 100);
  const ringsLabel = `Care rings: learn ${pct(rings.learn)} percent, care ${pct(rings.care)} percent, play ${Math.round(rings.play * PLAY_GOAL_MINUTES)} of ${PLAY_GOAL_MINUTES} minutes`;

  return (
    <View style={styles.root}>
      <TimeTint minutes={clock.minutes} />
      <PullToRefresh scrollYValue={scrollY} onRefresh={() => new Promise<void>((r) => setTimeout(() => { pushToast('Everything is up to date'); r(); }, 900))} contentContainerStyle={{ paddingTop: top, paddingBottom: 28, gap: 18 }} showsVerticalScrollIndicator={false}>
        {/* Hero: big pet photo with the greeting on it */}
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={[styles.hero, chunky]}>
          <Image source={petImages[pet.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={pet.name} />
          <LinearGradient colors={['rgba(35,35,38,.45)', 'rgba(35,35,38,0)', 'rgba(35,35,38,.78)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />
          <View style={styles.heroTop}>
            {me ? (
              <Pressable accessibilityRole="link" accessibilityLabel={`${t('Profile')}: ${me.name}`} onPress={() => go('/profile')} style={styles.avatarBtn}>
                <Avatar account={me} size={40} />
              </Pressable>
            ) : <View />}
          <View style={styles.headerBtns}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Care rhythm: ${doneCount} of 5 days this week`}
              onPress={() => go('/passport')}
              style={[styles.rhythmPill, chunky]}
            >
              <WigglePaw reduce={reduce} />
              <Text style={styles.rhythmTxt}>{doneCount}/5</Text>
            </Pressable>
            <RoundBtn label={chatUnread[householdId] > 0 ? `${t('Chat with your Care Coordinator')}, ${chatUnread[householdId]} unread` : t('Chat with your Care Coordinator')} dot={chatUnread[householdId] > 0 ? colors.sage : null} count={chatUnread[householdId]} onPress={() => go('/chat')}>
              <ChatIcon size={19} />
            </RoundBtn>
            <RoundBtn label="Notifications, new updates" dot={hasUnread ? colors.coral : null} onPress={() => go('/notifications')}>
              <BellIcon />
            </RoundBtn>
          </View>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`${t('Switch account')}. ${household.owner.firstName}`} onPress={openSwitcher} style={styles.heroBottom}>
            <Text style={styles.heroDate}>{feed.dateLabel}</Text>
            <Text accessibilityRole="header" style={styles.heroGreeting}>{t('{greeting}, {name}', { greeting: t(greetingFor(clock.minutes)), name: me?.firstName ?? household.owner.firstName })}</Text>
            <Badge label={`${pet.name} · Level ${lvl.level} ${lvl.name}`} accessibilityLabel={`${pet.name}, level ${lvl.level} ${lvl.name}`} custom={{ bg: colors.sunny, ink: colors.onBright, lip: colors.sunnyLip }} style={{ marginTop: 2 }} />
          </Pressable>
        </Animated.View>

        {/* Stories */}
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(60)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRow}>
            {stories.map((s, i) => (
              <StoryChip key={s.id} story={s} onPress={() => setStoryIdx(i)} reduce={reduce} />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Pet switcher */}
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(100)} style={styles.petRow}>
          {household.pets.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              selected={p.id === petId}
              tilt
              onPress={() => setPetId(p.id)}
              onLongPress={() => setMenuPet({ id: p.id, name: p.name })}
              left={<Image source={petImages[p.image]} style={styles.chipImg} accessibilityLabel="" />}
            />
          ))}
          {canAddPet ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Add a pet" onPress={() => go('/pets/new')} style={styles.addPet}>
              <PlusIcon size={18} color={colors.text2} />
            </Pressable>
          ) : null}
        </Animated.View>

        <NeedsAttentionCard householdId={householdId} />
        <PipTip householdId={householdId} />

        {/* Care rings */}
        <Animated.View {...(tourRings as object)} entering={FadeInDown.springify().damping(10).stiffness(170).delay(140)} style={[styles.ringsCard, chunky]}>
          <CareRings
            learn={rings.learn}
            care={rings.care}
            play={rings.play}
            image={petImages[pet.image]}
            accessibilityLabel={ringsLabel}
            burstKey={burstKey}
            glowKey={quiet ? 0 : glowKey}
          />
          <View style={{ flex: 1, minWidth: 0, gap: 9 }}>
            <Text style={styles.ringsTitle}>{t('{name}’s care rings', { name: pet.name })}</Text>
            <RingRow color={colors.coral} label={t('Learn')} value={`${pct(rings.learn)}%`} />
            <RingRow color={colors.sage} label={t('Care')} value={`${pct(rings.care)}%`} />
            <RingRow color={colors.gold} label={t('Play')} value={`${Math.round(rings.play * PLAY_GOAL_MINUTES)} / ${PLAY_GOAL_MINUTES} min`} />
            <Pressable accessibilityRole="button" accessibilityLabel="Log 15 minutes of play" onPress={logPlay} style={styles.logPlay}>
              <Text style={styles.logPlayTxt}>{t('+ Log 15 min play')}</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Bento tiles: mixed sizes */}
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(170)} style={styles.bento}>
          <Pressable accessibilityRole="link" accessibilityLabel={t('Visits')} onPress={() => go('/visits')} style={[styles.tileBig, { backgroundColor: colors.leaf, borderBottomColor: colors.leafLip }]}>
            <PawIcon size={34} color={colors.onFill} />
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.headingBold, fontSize: 22, color: colors.onFill }}>{t('Visits')}</Text>
            </View>
          </Pressable>
          <View style={{ flex: 1, gap: 12 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={canEditPlan ? 'My plan' : 'My plan, view only'} onPress={() => go(canEditPlan ? '/plan/manage' : '/plan')} style={[styles.tileSmall, { backgroundColor: colors.sunny, borderBottomColor: colors.sunnyLip }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.onBright }}>{t('My plan')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={t('Emergency help')} onPress={openEmergency} style={[styles.tileSmall, { backgroundColor: colors.pinkTint, borderBottomColor: colors.pinkLip }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.coralPressed }}>{t('Emergency')}</Text>
            </Pressable>
          </View>
        </Animated.View>

        <View style={{ marginHorizontal: 20 }}><QuestsCard petName={pet.name} onPlayPress={logPlay} /></View>

        {/* Today cards */}
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.h3}>{t('Today for {name}', { name: pet.name })}</Text>
            <Text style={styles.date2}>{card ? `${cardIdx + 1} of ${cards.length}` : 'Done'}</Text>
          </View>
          <View style={{ height: 196 }}>
            {left > 2 ? <View style={[styles.back, { left: 20, right: 20, top: 20, backgroundColor: colors.border }]} /> : null}
            {left > 1 ? <View style={[styles.back, { left: 10, right: 10, top: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]} /> : null}
            {card ? (
              <SwipeCard key={`${petId}-${card.id}`} ref={cardRef} onDismiss={nextCard} style={{ bottom: 10 }}>
                <View style={[styles.card, shadowCard, { backgroundColor: th.bg }]} accessibilityLabel={`${card.tag}. ${card.title}. ${card.body}`}>
                  <View style={styles.rowBetween}>
                    <Badge label={card.tag} custom={{ bg: th.tagBg, ink: th.tagFg, lip: th.tagLip }} />
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, color: th.fg }}>{card.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: th.fg, opacity: 0.85 }}>{card.body}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 'auto' }}>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={card.cta}
                      onPress={() => go(card.href)}
                      style={[styles.cardBtn, { backgroundColor: th.btnBg }]}
                    >
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: th.btnFg }}>{card.cta}</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Next card"
                      onPress={() => cardRef.current?.dismiss()}
                      style={[styles.skip, { borderColor: th.fg }]}
                    >
                      <ChevronRight size={18} color={th.fg} />
                    </Pressable>
                  </View>
                </View>
              </SwipeCard>
            ) : (
              <Animated.View entering={FadeInUp.springify().damping(10).stiffness(170)} style={styles.allDone}>
                <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.sageDark }}>You’re all caught up</Text>
                <Pressable accessibilityRole="button" onPress={() => setCardIdx(0)} style={styles.again}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>{t('See cards again')}</Text>
                </Pressable>
              </Animated.View>
            )}
          </View>
        </View>

        {/* Care rhythm: weekly, rest days count, never punishing */}
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(260)} style={styles.rhythm}>
          <View style={styles.rowBetween}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Care rhythm</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {feed.week.map((d, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${d.day}: ${d.done ? 'care day done' : d.today ? 'today' : 'rest day'}`}>
                <RhythmPaw done={d.done} today={d.today} index={i} quiet={quiet} />
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: d.today ? colors.charcoal : colors.text3 }}>{d.day}</Text>
              </View>
            ))}
          </View>
          {quiet ? null : (
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>
              1 more care day earns the <Text style={{ fontFamily: fonts.bodyXBold }}>Steady Week</Text> stamp.
            </Text>
          )}
        </Animated.View>

        {/* Recap (hidden in farewell mode) */}
        {quiet ? null : <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(320)}>
          <Pressable accessibilityRole="link" onPress={() => go('/recap')} style={styles.recap}>
            <SpinRing reduce={reduce} label={feed.recap.month} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.onFill }}>{feed.recap.title}</Text>
            </View>
            <ChevronRight size={18} color={colors.onFill} strokeWidth={2} />
          </Pressable>
        </Animated.View>}
      </PullToRefresh>
      <CollapsingBar scrollY={scrollY} top={top} title={t('{greeting}, {name}', { greeting: t(greetingFor(clock.minutes)), name: me?.firstName ?? household.owner.firstName })} />

      {toast ? (
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} exiting={FadeOutUp.duration(250)} style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.onFill }}>{toast}</Text>
        </Animated.View>
      ) : null}

      <Celebration visible={partyRing} tone="sunny" title="Ring closed!" stamp="Play ring" subtitle={`${pet.name} played 15 more minutes.`} number={Math.round(rings.play * PLAY_GOAL_MINUTES)} unit="minutes of play" onContinue={() => setPartyRing(false)} />
      <QuestCelebration petName={pet.name} />

      <BottomSheet visible={!!menuPet} onClose={() => setMenuPet(null)} title={menuPet?.name ?? ''}>
        <Button label="Open profile" variant="dark" height={52} fontSize={16} onPress={() => { const id = menuPet?.id; setMenuPet(null); if (id) go(`/pets/${id}`); }} />
        <Button label="Health & records" variant="outline" height={48} fontSize={15} onPress={() => { const id = menuPet?.id; setMenuPet(null); go(`/health?pet=${id}`); }} />
        <Button label="Pet ID" variant="outline" height={48} fontSize={15} onPress={() => { const id = menuPet?.id; setMenuPet(null); go(`/pets/${id}`); }} />
        <Button label="Documents" variant="outline" height={48} fontSize={15} onPress={() => { const id = menuPet?.id; setMenuPet(null); go(`/health?tab=documents&pet=${id}`); }} />
        <Button label="Log a symptom" variant="outline" height={48} fontSize={15} onPress={() => { const id = menuPet?.id; setMenuPet(null); go(`/health?tab=monitoring&pet=${id}`); }} />
        <Button label="Add a photo" variant="outline" height={48} fontSize={15} onPress={() => { setMenuPet(null); comingSoon('Adding photos'); }} />
        <Button label="Share passport" variant="outline" height={48} fontSize={15} onPress={() => { setMenuPet(null); go('/passport'); }} />
      </BottomSheet>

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

const shadowCard = shadows.bar;

function RoundBtn({ children, label, dot, count, onPress }: { children: React.ReactNode; label: string; dot: string | null; count?: number; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={[styles.round, chunky]}>
      {children}
      {dot && count ? (
        <View style={[styles.countBadge, { backgroundColor: dot }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.onFill }}>{count > 9 ? '9+' : count}</Text></View>
      ) : dot ? <View style={[styles.badgeDot, { backgroundColor: dot }]} /> : null}
    </Pressable>
  );
}

function RingRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, color: colors.charcoal }}>{label}</Text>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{value}</Text>
    </View>
  );
}

function RhythmPaw({ done, today, index, quiet }: { done: boolean; today: boolean; index: number; quiet: boolean }) {
  const reduce = useReduceMotion();
  const k = useSharedValue(done && !reduce && !quiet ? 0 : 1);
  useEffect(() => {
    if (done && !reduce && !quiet) k.value = withDelay(index * 70, withSpring(1, { damping: 6, stiffness: 240 }));
  }, [done, reduce, quiet, index, k]);
  const st = useAnimatedStyle(() => ({ transform: [{ scale: k.value }] }));
  return (
    <Animated.View style={[{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, done ? { backgroundColor: colors.sunny, borderBottomWidth: 3, borderBottomColor: colors.sunnyLip } : today ? { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sunny } : { backgroundColor: colors.surface }, st]}>
      <PawIcon size={20} color={done ? colors.onBright : colors.text3} />
    </Animated.View>
  );
}

function CheckGlyph() {
  return <Text style={{ color: colors.onFill, fontSize: 15, fontFamily: fonts.bodyXBold }}>✓</Text>;
}

function WigglePaw({ reduce }: { reduce: boolean }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    r.value = withRepeat(
      withSequence(withTiming(-6, { duration: 300 }), withTiming(6, { duration: 600 }), withTiming(0, { duration: 300 }), withTiming(0, { duration: 1200 })),
      -1,
    );
  }, [reduce, r]);
  const s = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <Animated.View style={s}>
      <PawIcon size={18} color={colors.gold} />
    </Animated.View>
  );
}

function SpinRing({ reduce, label }: { reduce: boolean; label: string }) {
  const r = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    r.value = withRepeat(withTiming(360, { duration: 12000, easing: Easing.linear }), -1);
  }, [reduce, r]);
  const s = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value}deg` }] }));
  return (
    <View style={{ width: 52, height: 52 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 26, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.pink }, s]} />
      <View style={{ position: 'absolute', left: 7, top: 7, right: 7, bottom: 7, borderRadius: 22, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 14, color: colors.onFill }}>{label}</Text>
      </View>
    </View>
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
    <Pressable accessibilityRole="button" accessibilityLabel={`${story.label}, ${story.seen ? 'seen' : 'new'} story`} onPress={onPress} style={styles.storyChip}>
      <View style={{ width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { borderRadius: 32, borderWidth: 3, borderColor: story.seen ? colors.borderStrong : colors.coral, borderTopColor: story.seen ? colors.borderStrong : colors.gold, borderRightColor: story.seen ? colors.borderStrong : colors.sage },
            spin,
          ]}
        />
        <Image source={petImages[story.image]} style={styles.storyImg} accessibilityLabel="" />
      </View>
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.charcoal }} numberOfLines={1}>{story.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  hero: { marginHorizontal: 16, height: 300, borderRadius: 28, overflow: 'hidden', backgroundColor: colors.inverse, justifyContent: 'space-between' },
  heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, paddingTop: 12 },
  heroBottom: { padding: 18, gap: 6, minHeight: 44 },
  heroDate: { fontFamily: fonts.bodyBold, fontSize: 14, color: 'rgba(255,255,255,.9)' },
  heroGreeting: { fontFamily: fonts.headingBold, fontSize: 30, lineHeight: 36, color: colors.onFill },
  levelBadge: { alignSelf: 'flex-start', backgroundColor: colors.sunny, borderRadius: 14, paddingHorizontal: 12, paddingVertical: 6, borderBottomWidth: 3, borderBottomColor: colors.sunnyLip },
  bento: { marginHorizontal: 20, flexDirection: 'row', gap: 12 },
  tileBig: { flex: 1.25, minHeight: 150, borderRadius: 24, padding: 16, justifyContent: 'space-between', borderBottomWidth: 5 },
  tileSmall: { flex: 1, minHeight: 69, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 10, justifyContent: 'center', borderBottomWidth: 4 },
  header: { paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', rowGap: 8 },
  avatarBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  countBadge: { position: 'absolute', top: 2, right: 2, minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  headerBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  date: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.text3 },
  date2: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 },
  rhythmPill: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', gap: 6 },
  rhythmTxt: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: colors.card },
  storyRow: { gap: 14, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 2, minHeight: 92 },
  storyChip: { width: 68, alignItems: 'center', gap: 6 },
  storyImg: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: colors.cream },
  petRow: { paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chipImg: { width: 28, height: 28, borderRadius: 14 },
  addPet: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  planBtn: { marginLeft: 'auto', minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.card, justifyContent: 'center' },
  planTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  ringsCard: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.sheet, padding: 18, flexDirection: 'row', gap: 16, alignItems: 'center' },
  ringsTitle: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3 },
  logPlay: { minHeight: 44, marginTop: 2, borderRadius: 999, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  logPlayTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.goldDark },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h3: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  back: { position: 'absolute', height: 176, borderRadius: 26 },
  card: { flex: 1, borderRadius: 26, padding: 18, gap: 10 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden', fontFamily: fonts.bodyXBold, fontSize: 13 },
  cardBtn: { flex: 1, height: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  skip: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', opacity: 0.8 },
  allDone: { ...StyleSheet.absoluteFill, bottom: 10, borderRadius: 26, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20 },
  again: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  rhythm: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: radius.xl, padding: 16, gap: 12 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  recap: { marginHorizontal: 20, flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: colors.inverse, borderRadius: radius.xl, padding: 16 },
  toast: { position: 'absolute', alignSelf: 'center', top: 56, backgroundColor: colors.inverse, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, zIndex: 40 },
});
