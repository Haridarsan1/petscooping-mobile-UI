import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeInUp,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { BellIcon, ChatIcon, ChevronRight, PawIcon, PlusIcon } from '../../src/components/Icons';
import { BottomSheet } from '../../src/components/BottomSheet';
import { Button } from '../../src/components/Button';
import { CareRings } from '../../src/components/CareRings';
import { Chip } from '../../src/components/Chip';
import { StoryViewer } from '../../src/components/StoryViewer';
import { SwipeCard, SwipeCardHandle } from '../../src/components/SwipeCard';
import { api } from '../../src/data/api';
import { NOTIFS } from '../../src/data/appContent';
import { farewellStore, notifStore } from '../../src/data/appState';
import { petImages } from '../../src/data/images';
import { CardTheme, HomeFeed, Household, PLAY_GOAL_MINUTES, Story } from '../../src/data/types';
import { useApi } from '../../src/data/useApi';
import { go, replace, useTopPad } from '../../src/nav';
import { colors, fonts, radius, shadows, type } from '../../src/theme';
import { useReduceMotion } from '../../src/theme/useReduceMotion';

const THEMES: Record<CardTheme, { bg: string; fg: string; tagBg: string; tagFg: string; btnBg: string; btnFg: string }> = {
  dark: { bg: '#232326', fg: '#FFFFFF', tagBg: 'rgba(255,255,255,.12)', tagFg: '#F4C7CF', btnBg: colors.coral, btnFg: '#FFFFFF' },
  sage: { bg: '#EBF3EC', fg: '#232326', tagBg: '#FFFFFF', tagFg: '#3F5642', btnBg: '#232326', btnFg: '#FFFFFF' },
  gold: { bg: '#FDF6E2', fg: '#232326', tagBg: '#FFFFFF', tagFg: '#7A5A0E', btnBg: '#232326', btnFg: '#FFFFFF' },
  pink: { bg: '#FBE9EC', fg: '#232326', tagBg: '#FFFFFF', tagFg: '#A73048', btnBg: colors.coral, btnFg: '#FFFFFF' },
};

export default function Home() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const household = useApi<Household>(() => api.getHousehold(), []);
  const storiesLoaded = useApi<Story[]>(() => api.getStories(), []);
  const [petId, setPetId] = useState('bella');
  const feed = useApi<HomeFeed>(() => api.getHomeFeed(petId), [petId]);

  const [stories, setStories] = useState<Story[]>([]);
  useEffect(() => {
    if (storiesLoaded) setStories(storiesLoaded);
  }, [storiesLoaded]);
  const [storyIdx, setStoryIdx] = useState(-1);

  const [cardIdx, setCardIdx] = useState(0);
  const [play, setPlay] = useState<number | null>(null);
  const [burstKey, setBurstKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cardRef = useRef<SwipeCardHandle>(null);
  const [account, setAccount] = useState(false);
  const { read: notifRead, gone: notifGone } = notifStore.use();
  const { pets: farewellPets } = farewellStore.use();
  const quiet = !!farewellPets[petId]; // farewell mode: no celebrations, promotions or reminders

  useEffect(() => {
    setCardIdx(0);
    setPlay(null);
  }, [petId]);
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
    setPlay(res.play);
    if (quiet) {
      showToast('15 min play logged');
      return;
    }
    setBurstKey((k) => k + 1);
    showToast(res.closed ? 'Play ring closed! Stamp earned' : '+15 min play logged');
  };

  const nextCard = useCallback(() => setCardIdx((i) => i + 1), []);

  if (!household || !feed || !pet || !rings) {
    return <View style={styles.root} accessibilityLabel="Loading" />;
  }

  const doneCount = feed.week.filter((d) => d.done).length;
  const cards = quiet ? [] : feed.cards;
  const hasUnread = NOTIFS.some((n) => !notifRead[n.id] && !notifGone[n.id]);
  const card = cards[cardIdx];
  const left = cards.length - cardIdx;
  const th = card ? THEMES[card.theme] : THEMES.sage;
  const pct = (v: number) => Math.round(v * 100);
  const ringsLabel = `Care rings: learn ${pct(rings.learn)} percent, care ${pct(rings.care)} percent, play ${Math.round(rings.play * PLAY_GOAL_MINUTES)} of ${PLAY_GOAL_MINUTES} minutes`;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingBottom: 28, gap: 18 }} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(500)} style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Account menu for ${household.owner.firstName}. Sign out is here.`}
            onPress={() => setAccount(true)}
            style={{ gap: 2, minHeight: 44, justifyContent: 'center' }}
          >
            <Text style={styles.date}>{feed.dateLabel}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text accessibilityRole="header" style={[type.h1, { fontSize: 21 }]}>Hi {household.owner.firstName}</Text>
              <View style={{ transform: [{ rotate: '90deg' }] }}><ChevronRight size={16} color={colors.text3} strokeWidth={2.4} /></View>
            </View>
          </Pressable>
          <View style={styles.headerBtns}>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`Care rhythm: ${doneCount} of 5 days this week`}
              onPress={() => go('/passport')}
              style={[styles.rhythmPill, shadows.chip]}
            >
              <WigglePaw reduce={reduce} />
              <Text style={styles.rhythmTxt}>{doneCount}/5</Text>
            </Pressable>
            <RoundBtn label="Chat with your Care Coordinator" dot={feed.unreadChat ? colors.sage : null} onPress={() => go('/chat')}>
              <ChatIcon size={19} />
            </RoundBtn>
            <RoundBtn label="Notifications, new updates" dot={hasUnread ? colors.coral : null} onPress={() => go('/notifications')}>
              <BellIcon />
            </RoundBtn>
          </View>
        </Animated.View>

        {/* Stories */}
        <Animated.View entering={FadeInDown.duration(500).delay(60)}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRow}>
            {stories.map((s, i) => (
              <StoryChip key={s.id} story={s} onPress={() => setStoryIdx(i)} reduce={reduce} />
            ))}
          </ScrollView>
        </Animated.View>

        {/* Pet switcher */}
        <Animated.View entering={FadeInDown.duration(500).delay(100)} style={styles.petRow}>
          {household.pets.map((p) => (
            <Chip
              key={p.id}
              label={p.name}
              selected={p.id === petId}
              onPress={() => setPetId(p.id)}
              left={<Image source={petImages[p.image]} style={styles.chipImg} accessibilityLabel="" />}
            />
          ))}
          <Pressable accessibilityRole="button" accessibilityLabel="Add a pet" onPress={() => go('/pets/new')} style={styles.addPet}>
            <PlusIcon size={18} color={colors.text2} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="My plan" onPress={() => go('/plan/manage')} style={styles.planBtn}>
            <Text style={styles.planTxt}>My plan</Text>
          </Pressable>
        </Animated.View>

        {/* Care rings */}
        <Animated.View entering={FadeInDown.duration(500).delay(140)} style={[styles.ringsCard, shadows.card]}>
          <CareRings
            learn={rings.learn}
            care={rings.care}
            play={rings.play}
            image={petImages[pet.image]}
            accessibilityLabel={ringsLabel}
            burstKey={burstKey}
          />
          <View style={{ flex: 1, minWidth: 0, gap: 9 }}>
            <Text style={styles.ringsTitle}>{pet.name}’s care rings</Text>
            <RingRow color={colors.coral} label="Learn" value={`${pct(rings.learn)}%`} />
            <RingRow color={colors.sage} label="Care" value={`${pct(rings.care)}%`} />
            <RingRow color={colors.gold} label="Play" value={`${Math.round(rings.play * PLAY_GOAL_MINUTES)} / ${PLAY_GOAL_MINUTES} min`} />
            <Pressable accessibilityRole="button" accessibilityLabel="Log 15 minutes of play" onPress={logPlay} style={styles.logPlay}>
              <Text style={styles.logPlayTxt}>+ Log 15 min play</Text>
            </Pressable>
          </View>
        </Animated.View>

        {/* Today cards */}
        <View style={{ paddingHorizontal: 20, gap: 10 }}>
          <View style={styles.rowBetween}>
            <Text style={styles.h3}>Today for {pet.name}</Text>
            <Text style={styles.date2}>{card ? `${cardIdx + 1} of ${cards.length}` : 'Done'}</Text>
          </View>
          <View style={{ height: 196 }}>
            {left > 2 ? <View style={[styles.back, { left: 20, right: 20, top: 20, backgroundColor: colors.border }]} /> : null}
            {left > 1 ? <View style={[styles.back, { left: 10, right: 10, top: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]} /> : null}
            {card ? (
              <SwipeCard key={`${petId}-${card.id}`} ref={cardRef} onDismiss={nextCard} style={{ bottom: 10 }}>
                <View style={[styles.card, shadowCard, { backgroundColor: th.bg }]} accessibilityLabel={`${card.tag}. ${card.title}. ${card.body}`}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.tag, { backgroundColor: th.tagBg, color: th.tagFg }]}>{card.tag}</Text>
                    <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: th.fg, opacity: 0.75 }}>{card.meta}</Text>
                  </View>
                  <View style={{ gap: 4 }}>
                    <Text style={{ fontFamily: fonts.heading, fontSize: 18, lineHeight: 23, color: th.fg }}>{card.title}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: th.fg, opacity: 0.85 }}>{card.body}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 'auto' }}>
                    <Pressable
                      accessibilityRole="link"
                      accessibilityLabel={card.cta}
                      onPress={() => go(card.href)}
                      style={[styles.cardBtn, { backgroundColor: th.btnBg }]}
                    >
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: th.btnFg }}>{card.cta}</Text>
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
              <Animated.View entering={FadeInUp.duration(500)} style={styles.allDone}>
                <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: colors.sageDark }}>You’re all caught up</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.sageDark }}>Enjoy the rest of your day with {pet.name}.</Text>
                <Pressable accessibilityRole="button" onPress={() => setCardIdx(0)} style={styles.again}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.sageDark }}>See cards again</Text>
                </Pressable>
              </Animated.View>
            )}
          </View>
        </View>

        {/* Care rhythm: weekly, rest days count, never punishing */}
        <Animated.View entering={FadeInDown.duration(500).delay(260)} style={styles.rhythm}>
          <View style={styles.rowBetween}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Care rhythm this week</Text>
            <Text style={styles.date2}>Rest days count too</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {feed.week.map((d, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center', gap: 6 }} accessible accessibilityLabel={`${d.day}: ${d.done ? 'care day done' : d.today ? 'today' : 'rest day'}`}>
                <View style={[styles.dot, d.done ? { backgroundColor: colors.sage } : d.today ? { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage } : { backgroundColor: colors.surface }]}>
                  {d.done ? <CheckGlyph /> : null}
                </View>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: d.today ? colors.charcoal : colors.text3 }}>{d.day}</Text>
              </View>
            ))}
          </View>
          {quiet ? null : (
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>
              One more care day and {pet.name} earns the <Text style={{ fontFamily: fonts.bodyXBold }}>Steady Week</Text> passport stamp.
            </Text>
          )}
        </Animated.View>

        {/* Recap (hidden in farewell mode) */}
        {quiet ? null : <Animated.View entering={FadeInDown.duration(500).delay(320)}>
          <Pressable accessibilityRole="link" onPress={() => go('/recap')} style={styles.recap}>
            <SpinRing reduce={reduce} label={feed.recap.month} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: '#fff' }}>{feed.recap.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{feed.recap.subtitle}</Text>
            </View>
            <ChevronRight size={18} color="#fff" strokeWidth={2} />
          </Pressable>
        </Animated.View>}
      </ScrollView>

      {toast ? (
        <Animated.View entering={FadeInDown.duration(250)} exiting={FadeOutUp.duration(250)} style={styles.toast} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>{toast}</Text>
        </Animated.View>
      ) : null}

      <BottomSheet visible={account} onClose={() => setAccount(false)} title="Account">
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>{household.owner.firstName} {household.owner.lastName}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>{household.owner.email}</Text>
        </View>
        <Button label="Sign out" variant="dark" height={52} fontSize={15} onPress={() => { setAccount(false); replace('/sign-in?mode=signin'); }} />
        <Button label="Close" variant="ghost" height={44} fontSize={14} onPress={() => setAccount(false)} />
      </BottomSheet>

      {storyIdx >= 0 ? (
        <StoryViewer
          stories={stories}
          startIndex={storyIdx}
          onClose={() => setStoryIdx(-1)}
          onSeen={(id) => setStories((arr) => arr.map((s) => (s.id === id ? { ...s, seen: true } : s)))}
        />
      ) : null}
    </View>
  );
}

const shadowCard = shadows.bar;

function RoundBtn({ children, label, dot, onPress }: { children: React.ReactNode; label: string; dot: string | null; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={[styles.round, shadows.chip]}>
      {children}
      {dot ? <View style={[styles.badgeDot, { backgroundColor: dot }]} /> : null}
    </Pressable>
  );
}

function RingRow({ color, label, value }: { color: string; label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
      <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 13, color: colors.charcoal }}>{label}</Text>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{value}</Text>
    </View>
  );
}

function CheckGlyph() {
  return <Text style={{ color: '#fff', fontSize: 14, fontFamily: fonts.bodyXBold }}>✓</Text>;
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
      <View style={{ position: 'absolute', left: 7, top: 7, right: 7, bottom: 7, borderRadius: 22, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.heading, fontSize: 13, color: '#fff' }}>{label}</Text>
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
      <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11.5, color: colors.charcoal }} numberOfLines={1}>{story.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  date: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.text3 },
  date2: { fontFamily: fonts.bodyBold, fontSize: 12.5, color: colors.text3 },
  rhythmPill: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', gap: 6 },
  rhythmTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  badgeDot: { position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: '#fff' },
  storyRow: { gap: 14, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 2, minHeight: 92 },
  storyChip: { width: 68, alignItems: 'center', gap: 6 },
  storyImg: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: colors.cream },
  petRow: { paddingHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chipImg: { width: 28, height: 28, borderRadius: 14 },
  addPet: { width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  planBtn: { marginLeft: 'auto', minHeight: 44, paddingHorizontal: 12, borderRadius: 999, backgroundColor: '#fff', justifyContent: 'center' },
  planTxt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  ringsCard: { marginHorizontal: 20, backgroundColor: '#fff', borderRadius: radius.sheet, padding: 18, flexDirection: 'row', gap: 16, alignItems: 'center' },
  ringsTitle: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: colors.text3 },
  logPlay: { minHeight: 44, marginTop: 2, borderRadius: 999, backgroundColor: colors.goldTint, alignItems: 'center', justifyContent: 'center' },
  logPlayTxt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  h3: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal },
  back: { position: 'absolute', height: 176, borderRadius: 26 },
  card: { flex: 1, borderRadius: 26, padding: 18, gap: 10 },
  tag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden', fontFamily: fonts.bodyXBold, fontSize: 12 },
  cardBtn: { flex: 1, height: 46, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  skip: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', opacity: 0.8 },
  allDone: { ...StyleSheet.absoluteFill, bottom: 10, borderRadius: 26, backgroundColor: colors.sageLight, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 20 },
  again: { minHeight: 44, paddingHorizontal: 16, borderRadius: 999, borderWidth: 1.5, borderColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  rhythm: { marginHorizontal: 20, backgroundColor: '#fff', borderRadius: radius.xl, padding: 16, gap: 12 },
  dot: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  recap: { marginHorizontal: 20, flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: colors.charcoal, borderRadius: radius.xl, padding: 16 },
  toast: { position: 'absolute', alignSelf: 'center', top: 56, backgroundColor: colors.charcoal, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, zIndex: 40 },
});
