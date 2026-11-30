import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, { FadeInDown, FadeInLeft, FadeInRight, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Image } from 'expo-image';
import { BackButton } from '../src/components/BackButton';
import { PlayIcon } from '../src/components/Icons';
import { CHAT_QUICK, CHAT_QUICK_LEE, CHAT_ROLES, CHAT_SLOTS, ChatMsg, ChatRole } from '../src/data/appContent';
import { appendReply, markChatRead, sendFromCustomer, useChat } from '../src/data/chatStore';
import { useAccount, useHouseholdId } from '../src/data/session';
import { petImages } from '../src/data/images';
import { useApi } from '../src/data/useApi';
import { go, useTopPad } from '../src/nav';
import { colors, fonts } from '../src/theme';
import { useLoop } from '../src/theme/useLoop';
import { useReduceMotion } from '../src/theme/useReduceMotion';

export default function Chat() {
  const top = useTopPad();
  return <Thread top={top} />;
}

function Thread({ top }: { top: number }) {
  const reduce = useReduceMotion();
  const hh = useHouseholdId();
  const me = useAccount();
  const first = me?.firstName ?? 'there';
  const { threads } = useChat();
  const msgs: ChatMsg[] = threads[hh];
  const quick = hh === 'lee' ? CHAT_QUICK_LEE : CHAT_QUICK;
  const lessonCard = hh === 'lee'
    ? { slug: 'gentle-play', title: 'Gentle play for older legs', min: 4, image: 'pepper' as const }
    : { slug: 'loose-leash', title: 'Loose-leash walking', min: 6, image: 'bella' as const };
  // Opening the chat clears the unread badge, and so does a message that arrives while it is open.
  useEffect(() => { markChatRead(hh); }, [hh, msgs.length]);
  const [typing, setTyping] = useState<ChatRole | null>(null);
  const [draft, setDraft] = useState('');
  const [used, setUsed] = useState<Record<string, boolean>>({});
  const [slot, setSlot] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState(false);
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const busy = !!typing;

  const reply = (userText: string, who: ChatRole, replyMsg: { text: string; kind?: ChatMsg['kind'] }, key?: string) => {
    if (busy) return;
    const now = `10:0${msgs.length % 9} AM`;
    sendFromCustomer(hh, userText, now);
    setTyping(who);
    setDraft('');
    if (key) setUsed((u) => ({ ...u, [key]: true }));
    timer.current = setTimeout(() => {
      setTyping(null);
      appendReply(hh, { from: who, time: now, ...replyMsg });
    }, 1500);
  };

  const send = () => {
    const t = draft.trim();
    if (t) reply(t, 'cc', { text: `Thanks ${first}, got it. I’ll look into this and get back to you shortly.` });
  };

  const canSend = draft.trim().length > 0;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.root}>
      <View style={[styles.header, { paddingTop: top }]}>
        <BackButton label="Back to Home" fallback="/" style={{ backgroundColor: colors.surface }} />
        <View style={{ flexDirection: 'row' }}>
          {(['cc', 'trainer', 'vet'] as ChatRole[]).map((r, i) => (
            <View key={r} style={[styles.headAv, { backgroundColor: CHAT_ROLES[r].bg, marginLeft: i ? -10 : 0 }]} accessibilityLabel={CHAT_ROLES[r].label}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: CHAT_ROLES[r].fg }}>{CHAT_ROLES[r].initials}</Text>
            </View>
          ))}
        </View>
        <View style={{ flex: 1, gap: 1 }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>Your care team</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <OnlineDot reduce={reduce} />
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.sageDark }}>Coordinator online · replies in minutes</Text>
          </View>
        </View>
      </View>

      <ScrollView
        ref={list}
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 8, gap: 10 }}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: !reduce })}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.today}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.text3 }}>Today</Text></View>
        {msgs.map((m) => {
          const mine = m.from === 'me';
          const role = mine ? null : CHAT_ROLES[m.from as ChatRole];
          return (
            <Animated.View
              key={m.id}
              entering={reduce ? undefined : mine ? FadeInRight.duration(350) : FadeInLeft.duration(350)}
              style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end', justifyContent: mine ? 'flex-end' : 'flex-start' }}
            >
              {role ? <View style={[styles.av, { backgroundColor: role.bg }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: role.fg }}>{role.initials}</Text></View> : null}
              <View style={{ gap: 4, maxWidth: '76%' }}>
                {role ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.text3, paddingLeft: 4 }}>{m.by ?? role.label}</Text> : null}
                <View style={[styles.bubble, mine ? styles.mine : styles.theirs]}>
                  <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 22, color: mine ? '#fff' : colors.charcoal }}>{m.text}</Text>
                </View>
                {m.kind === 'lesson' ? (
                  <Animated.View entering={reduce ? undefined : FadeInDown.duration(400).delay(200)}>
                    <Pressable accessibilityRole="link" accessibilityLabel={`${lessonCard.title}. Lesson, ${lessonCard.min} minutes, assigned by trainer.`} onPress={() => go(`/care/lesson/${lessonCard.slug}`)} style={styles.lesson}>
                      <Image source={petImages[lessonCard.image]} style={{ width: 52, height: 52, borderRadius: 12 }} accessibilityLabel="" />
                      <View style={{ flex: 1, gap: 1 }}>
                        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{lessonCard.title}</Text>
                        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Lesson · {lessonCard.min} min · assigned by trainer</Text>
                      </View>
                      <View style={styles.play}><PlayIcon size={14} /></View>
                    </Pressable>
                  </Animated.View>
                ) : null}
                {m.kind === 'slots' ? (
                  <Animated.View entering={reduce ? undefined : FadeInDown.duration(400).delay(200)} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {CHAT_SLOTS.map((l) => {
                      const on = slot === l;
                      return (
                        <Pressable
                          key={l}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          onPress={() => {
                            if (slot || busy) return;
                            setSlot(l);
                            reply(l, 'cc', { text: `Requested ${l}. I’ll confirm once your Care Pro’s route is set; you’ll get a notification.` });
                          }}
                          style={[styles.slot, { borderColor: on ? colors.charcoal : colors.borderStrong, backgroundColor: on ? colors.inverse : colors.card }]}
                        >
                          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12.5, color: on ? '#fff' : colors.charcoal }}>{l}</Text>
                        </Pressable>
                      );
                    })}
                  </Animated.View>
                ) : null}
                {m.kind === 'upload' ? (
                  <Animated.View entering={reduce ? undefined : FadeInDown.duration(400).delay(200)} style={{ gap: 4, alignItems: 'flex-start' }}>
                    <Pressable accessibilityRole="button" onPress={() => setUploadNote(true)} style={styles.upload}>
                      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.goldDark} strokeWidth={2}>
                        <Rect x={3} y={7} width={18} height={13} rx={3} />
                        <Circle cx={12} cy={13.5} r={3.5} />
                        <Path d="M9 7l1.5-3h3L15 7" />
                      </Svg>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>Add a photo for the vet</Text>
                    </Pressable>
                    {uploadNote ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3, paddingLeft: 4 }}>Photo upload arrives with the live app.</Text> : null}
                  </Animated.View>
                ) : null}
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.text3, paddingHorizontal: 4, textAlign: mine ? 'right' : 'left' }}>{m.time}</Text>
              </View>
            </Animated.View>
          );
        })}
        {typing ? (
          <Animated.View entering={reduce ? undefined : FadeInLeft.duration(300)} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }} accessibilityLiveRegion="polite" accessibilityLabel={`${CHAT_ROLES[typing].label} is typing`}>
            <View style={[styles.av, { backgroundColor: CHAT_ROLES[typing].bg }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: CHAT_ROLES[typing].fg }}>{CHAT_ROLES[typing].initials}</Text></View>
            <View style={[styles.theirs, { paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', gap: 5, borderRadius: 18, borderBottomLeftRadius: 6 }]}>
              {[0, 1, 2].map((i) => <TypingDot key={i} i={i} reduce={reduce} />)}
            </View>
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={styles.composer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} style={{ minHeight: 44 }}>
          {quick.filter((q) => !used[q.key]).map((q) => (
            <Pressable key={q.key} accessibilityRole="button" disabled={busy} onPress={() => reply(q.label, q.who, { text: q.text, kind: q.kind }, q.key)} style={[styles.quick, { opacity: busy ? 0.5 : 1 }]}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{q.label}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextInput
            accessibilityLabel="Message"
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={send}
            placeholder="Message your care team"
            placeholderTextColor="#8A858C"
            returnKeyType="send"
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!canSend || busy} onPress={send} style={[styles.send, { backgroundColor: canSend ? colors.coralFill : colors.borderStrong, transform: [{ scale: canSend ? 1 : 0.92 }] }]}>
            <Svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><Path d="M5 12h14M13 6l6 6-6 6" /></Svg>
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function OnlineDot({ reduce }: { reduce: boolean }) {
  const p = useLoop(2000, 0);
  const s = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - p.value), transform: [{ scale: 1 + 1.2 * p.value }] }));
  return (
    <View style={{ width: 8, height: 8 }}>
      {reduce ? null : <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 4, backgroundColor: colors.sage }, s]} />}
      <View style={[StyleSheet.absoluteFill, { borderRadius: 4, backgroundColor: colors.sage }]} />
    </View>
  );
}

function TypingDot({ i, reduce }: { i: number; reduce: boolean }) {
  const p = useLoop(1000, 0);
  const s = useAnimatedStyle(() => {
    const t = (p.value + (3 - i) * 0.15) % 1;
    const up = t < 0.3 ? Math.sin((t / 0.3) * Math.PI) : 0;
    return { opacity: 0.5 + 0.5 * up, transform: [{ translateY: -5 * up }] };
  });
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.text3 }, reduce ? { opacity: 0.8 } : s]} />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  header: { backgroundColor: colors.card, borderBottomWidth: 1, borderBottomColor: colors.border, paddingHorizontal: 16, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 12 },
  headAv: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  today: { alignSelf: 'center', backgroundColor: colors.border, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  av: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  bubble: { paddingVertical: 11, paddingHorizontal: 14 },
  mine: { backgroundColor: colors.inverse, borderRadius: 18, borderBottomRightRadius: 6 },
  theirs: { backgroundColor: colors.card, borderRadius: 18, borderBottomLeftRadius: 6 },
  lesson: { flexDirection: 'row', gap: 10, alignItems: 'center', backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, borderRadius: 18, padding: 8 },
  play: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  slot: { minHeight: 44, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1.5, justifyContent: 'center' },
  upload: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gold, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', gap: 8 },
  composer: { backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 10, paddingHorizontal: 12, paddingBottom: 28, gap: 10 },
  quick: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.cream, justifyContent: 'center' },
  input: { flex: 1, minWidth: 0, height: 48, borderRadius: 999, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.cream, paddingHorizontal: 18, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal },
  send: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
