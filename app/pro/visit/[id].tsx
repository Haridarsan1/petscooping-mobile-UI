import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../../src/components/motion/AnimatedPressable';
import { Text } from '../../../src/components/ScaledText';
import Animated, { FadeIn, FadeInDown, FadeInRight, ZoomIn, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { HoldToConfirm } from '../../../src/components/motion/HoldToConfirm';
import { BackButton } from '../../../src/components/BackButton';
import { Button } from '../../../src/components/Button';
import { CheckIcon } from '../../../src/components/Icons';
import { api } from '../../../src/data/api';
import { ISSUE_OPTIONS } from '../../../src/data/proContent';
import { DirectionsButton } from '../../../src/components/pro/DayParts';
import { QUICK_MESSAGES, completeVisit, sendQuick } from '../../../src/data/proOps';
import { getAccount } from '../../../src/data/session';
import { getVisit, setStatus } from '../../../src/data/schedule';
import { proRoute } from '../../../src/data/routes';
import { findStop, nextStopAfter, proStore } from '../../../src/data/proStore';
import { petImages } from '../../../src/data/images';
import { go, replace, useTopPad } from '../../../src/nav';
import { colors, fonts, radius, type } from '../../../src/theme';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

type Phase = 'arrive' | 'onsite' | 'finished';

export default function StaffVisit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const stop = findStop(String(id));
  const top = useTopPad();
  const reduce = useReduceMotion();
  const [phase, setPhase] = useState<Phase>('arrive');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [issue, setIssue] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sentMsg, setSentMsg] = useState<string | null>(null);
  const [following, setFollowing] = useState<ReturnType<typeof nextStopAfter>>(undefined);

  if (!stop) {
    return (
      <View style={[styles.root, { paddingTop: top, paddingHorizontal: 20, gap: 12 }]}>
        <BackButton fallback="/pro" />
        <Text style={type.h1}>Stop not found</Text>
      </View>
    );
  }

  const open = phase === 'onsite';
  const doneCount = stop.tasks.filter((t) => done[t.id]).length;
  const ready = doneCount === stop.tasks.length && stop.tasks.length > 0;
  const blocked = open && !ready;
  const me = getAccount();
  const proId = me?.app === 'pro' ? me.id : (getVisit(stop.id)?.proId ?? 'pro-a07');
  const route = proRoute(me?.app === 'pro' ? me.id : (getVisit(stop.id)?.proId ?? 'pro-a07'));
  const stopNo = Math.max(1, route.findIndex((r) => r.id === stop.id) + 1);

  const checkIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    // Viewing the access code is logged, as the screen promises.
    proStore.set((s) => ({ accessLog: [...s.accessLog, { stopId: stop.id, label: stop.accessLabel }] }));
    setStatus(stop.id, 'arrived');
    setPhase('onsite');
  };

  const complete = async () => {
    if (submitting) return;
    setSubmitting(true);
    await api.completeVisit(stop.id);
    // Online this is a cross-role moment (the household sees it completed); offline it waits in the queue.
    completeVisit(stop.id);
    setFollowing(nextStopAfter(stop.id, route));
    setPhase('finished');
    setSubmitting(false);
  };

  const pickIssue = (label: string) => {
    const next = issue === label ? null : label;
    setIssue(next);
    proStore.set((s) => ({
      issues: next
        ? [...s.issues.filter((i) => i.stopId !== stop.id), { id: Date.now(), stopId: stop.id, label: next, household: stop.household }]
        : s.issues.filter((i) => i.stopId !== stop.id),
    }));
  };

  if (phase === 'finished') {
    return (
      <View style={[styles.root, styles.finished, { paddingTop: top + 68 }]}>
        <Animated.View entering={reduce ? undefined : ZoomIn.duration(600)} style={styles.bigCheck}>
          <CheckIcon size={44} color="#fff" strokeWidth={2.6} />
        </Animated.View>
        <Animated.Text entering={reduce ? undefined : FadeInDown.duration(500).delay(200)} accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 24, color: '#fff' }}>Visit complete</Animated.Text>
        <Animated.Text entering={reduce ? undefined : FadeInDown.duration(500).delay(300)} style={{ fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.textOnDark2, textAlign: 'center' }}>
          Photos and notes sent to the {stop.household} household. Access notes are hidden again.
        </Animated.Text>
        {following ? (
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(500).delay(400)} style={styles.nextBox}>
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.pink }}>Next · {following.time}</Text>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: '#fff' }}>{following.service} · {following.who.split(' · ')[0]}</Text>
            </View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>{following.eta}</Text>
          </Animated.View>
        ) : (
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.pink }}>That was your last stop today.</Text>
        )}
        <View style={{ marginTop: 'auto', width: '100%' }}>
          <Button label="Back to route" radius={16} onPress={() => replace('/pro')} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 130, gap: 12 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to route" fallback="/pro" onPress={() => go('/pro')} />
          <View>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.text3 }}>{stop.time} · Stop {stopNo} of {route.length}</Text>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 19, color: colors.charcoal }}>{stop.service} · {stop.household}</Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <DirectionsButton household={stop.household} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Opens a maps app with the demo address</Text>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Quick message to the household</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {QUICK_MESSAGES.map((m) => (
              <Pressable key={m.key} accessibilityRole="button" accessibilityLabel={`Send: ${m.label}`} onPress={() => { const r = sendQuick(proId, stop.id, m.key); setSentMsg(r === 'queued' ? `Queued: “${m.label}”. It sends when you’re back online.` : `Sent: “${m.label}”`); }} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, justifyContent: 'center' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{m.label}</Text>
              </Pressable>
            ))}
          </View>
          {sentMsg ? (
            <Animated.View key={sentMsg} entering={reduce ? FadeIn.duration(120) : FadeInRight.springify().damping(14)} style={{ alignSelf: 'flex-end', maxWidth: '88%', backgroundColor: colors.sageLight, borderRadius: 18, borderBottomRightRadius: 6, paddingHorizontal: 14, paddingVertical: 10 }}>
              <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sageDark }}>{sentMsg}</Text>
            </Animated.View>
          ) : null}
        </View>

        <View style={styles.petCard}>
          {stop.image ? (
            <Image source={petImages[stop.image]} style={{ width: 64, height: 64, borderRadius: 18 }} accessibilityLabel={stop.petLine} />
          ) : (
            <View style={{ width: 64, height: 64, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{stop.count}</Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{stop.petLine}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {stop.petTags.map((t) => (
                <View key={t.label} style={{ borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4, backgroundColor: t.tone === 'gold' ? colors.goldTint : colors.sageLight }}>
                  <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: t.tone === 'gold' ? colors.goldDark : colors.sageDark }}>{t.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={[styles.access, open ? { backgroundColor: colors.card, borderColor: colors.sage, borderStyle: 'solid' } : { backgroundColor: colors.border, borderColor: colors.borderStrong, borderStyle: 'dashed' }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>Home access</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={open ? 'Unlocked' : 'Locked'}>
              <Svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke={open ? colors.sageDark : colors.text3} strokeWidth={2.2} strokeLinecap="round">
                <Rect x={5} y={11} width={14} height={9} rx={2} />
                <Path d={open ? 'M8 11V8a4 4 0 0 1 7.5-2' : 'M8 11V8a4 4 0 0 1 8 0v3'} />
              </Svg>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: open ? colors.sageDark : colors.text3 }}>{open ? 'Unlocked' : 'Locked'}</Text>
            </View>
          </View>
          {!open ? (
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3 }}>Gate code and notes appear when you check in at the address.</Text>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>{stop.accessLabel}</Text>
              <Unlock code={stop.accessCode} reduce={reduce} />
              <Animated.Text entering={reduce ? undefined : FadeInDown.duration(500).delay(300)} style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{stop.accessNote}</Animated.Text>
            </View>
          )}
        </View>

        {open ? (
          <Animated.View entering={reduce ? undefined : FadeInDown.duration(500)} style={{ gap: 8 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal, paddingHorizontal: 4, paddingTop: 4 }}>Visit checklist · {doneCount} of {stop.tasks.length}</Text>
            {stop.tasks.map((t) => {
              const on = !!done[t.id];
              return (
                <Pressable
                  key={t.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${t.name}. ${t.hint}`}
                  onPress={() => { Haptics.selectionAsync().catch(() => {}); setDone({ ...done, [t.id]: !on }); }}
                  style={[styles.task, { borderColor: on ? colors.sage : '#fff', backgroundColor: on ? colors.sageLight : colors.card }]}
                >
                  <View style={[styles.box, { backgroundColor: on ? colors.sage : colors.card, borderColor: on ? colors.sage : colors.borderStrong }]}>
                    {on ? <Animated.View entering={reduce ? undefined : ZoomIn.springify().damping(9).stiffness(220)}><CheckIcon size={16} color="#fff" /></Animated.View> : null}
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{t.name}</Text>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{t.hint}</Text>
                  </View>
                  {t.photo && on ? <PhotoThumb reduce={reduce} /> : null}
                </Pressable>
              );
            })}
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal, paddingHorizontal: 4, paddingTop: 8 }}>Something wrong?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {ISSUE_OPTIONS.map((l) => {
                const on = issue === l;
                return (
                  <Pressable
                    key={l}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => pickIssue(l)}
                    style={[styles.issue, { borderColor: on ? colors.coral : colors.borderStrong, backgroundColor: on ? colors.pinkTint : colors.card }]}
                  >
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: on ? colors.coralPressed : colors.text2 }}>{l}</Text>
                  </Pressable>
                );
              })}
            </View>
            {issue ? (
              <Animated.Text entering={FadeIn.duration(400)} accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed }}>
                Sent to the Care Coordinator. They’ll contact the owner.
              </Animated.Text>
            ) : null}
          </Animated.View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {!open ? (
          <HoldToConfirm label="Hold to check in · I’m at the address" holdLabel="Keep holding…" onConfirm={checkIn} />
        ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: blocked }}
          disabled={blocked || submitting}
          onPress={() => (!open ? checkIn() : ready ? complete() : undefined)}
          style={[styles.primary, { backgroundColor: blocked ? colors.border : !open ? colors.inverse : colors.coralFill }]}
        >
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: blocked ? colors.text3 : '#fff' }}>
            {!open ? 'Check in · I’m at the address' : ready ? (submitting ? 'Sending…' : 'Complete visit') : 'Finish the checklist to complete'}
          </Text>
        </Pressable>
        )}
      </View>
    </View>
  );
}

function Unlock({ code, reduce }: { code: string; reduce: boolean }) {
  const p = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    p.value = reduce ? 1 : withTiming(1, { duration: 700 });
  }, [reduce, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <Animated.Text accessibilityLabel={`Code ${code.split('').join(' ')}`} style={[{ fontFamily: fonts.heading, fontSize: 26, letterSpacing: 8 }, style]}>
      {code}
    </Animated.Text>
  );
}

function PhotoThumb({ reduce }: { reduce: boolean }) {
  const flash = useSharedValue(reduce ? 0 : 1);
  useEffect(() => {
    if (!reduce) flash.value = withSequence(withTiming(1, { duration: 80 }), withTiming(0, { duration: 420 }));
  }, [reduce, flash]);
  const f = useAnimatedStyle(() => ({ opacity: flash.value }));
  return (
    <Animated.View entering={reduce ? undefined : ZoomIn.duration(400)} style={{ width: 44, height: 44, borderRadius: 12, overflow: 'hidden' }} accessibilityLabel="Photo taken (demo placeholder)">
      <LinearGradient colors={['#B9CDBB', colors.sage]} style={StyleSheet.absoluteFill} />
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.card }, f]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  petCard: { backgroundColor: colors.card, borderRadius: radius.xl, padding: 14, flexDirection: 'row', gap: 12, alignItems: 'center' },
  access: { borderRadius: radius.xl, padding: 16, gap: 10, borderWidth: 1.5 },
  task: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 14, borderRadius: radius.lg, borderWidth: 1.5 },
  box: { width: 28, height: 28, borderRadius: 9, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  issue: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, justifyContent: 'center' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 14, paddingHorizontal: 16, paddingBottom: 28 },
  primary: { height: 60, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  finished: { backgroundColor: colors.inverse, paddingHorizontal: 28, paddingBottom: 40, alignItems: 'center', gap: 16 },
  bigCheck: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  nextBox: { width: '100%', backgroundColor: 'rgba(255,255,255,.08)', borderRadius: radius.lg, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
