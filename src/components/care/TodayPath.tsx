import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Illustration } from '../illustrations';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { Sparkles } from './Sparkles';
import { petImages } from '../../data/images';
import { PathNode, pathProgress, pipNudge } from '../../data/todayPath';
import type { Item } from '../../data/careCore';
import { useCan } from '../../data/session';
import { openAskOwner } from '../../data/ui';
import type { Pet } from '../../data/types';
import { go } from '../../nav';
import { useT } from '../../data/i18n';
import { colors, fonts } from '../../theme';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

const NODE = 76;

function Node({ n, reduce }: { n: PathNode; reduce: boolean }) {
  const t = useT();
  const canSetup = useCan('routine.edit');
  const pulse = useSharedValue(1);
  const hot = n.state === 'current' || n.state === 'late';
  useEffect(() => {
    if (!hot || reduce) { pulse.value = 1; return; }
    pulse.value = withRepeat(withSequence(withTiming(1.1, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
  }, [hot, reduce, pulse]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  const done = n.state === 'done';
  const status = { done: 'logged', late: 'late', skipped: 'skipped', current: 'next', todo: 'not logged yet' }[n.state];
  const face = done ? styles.nodeDone : n.state === 'late' ? styles.nodeLate : n.state === 'current' ? styles.nodeCur : styles.nodeTodo;
  const onPress = () => {
    haptic.tap();
    if (n.kind === 'setup' && !canSetup) { openAskOwner('set up the care routine'); return; }
    go(n.href);
  };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${t(n.label)}${n.time ? ` ${n.time}` : ''}, ${t(status)}`} onPress={onPress} style={styles.nodeWrap}>
      <Animated.View style={[styles.node, face, style]}>
        <View style={{ opacity: hot || done ? 1 : n.state === 'skipped' ? 0.35 : 0.55 }}><Illustration name={n.art} size={46} /></View>
        {done ? <Badge color={colors.leaf} glyph="M5 12.5l4.5 4.5L19 7.5" /> : null}
        {n.state === 'late' ? <Badge color={colors.coral} glyph="M12 6v6l4 2" /> : null}
        {n.state === 'skipped' ? <Badge color={colors.text3} glyph="M6 12h12" /> : null}
        {n.kind === 'setup' ? <Badge color={colors.coral} glyph="M12 6v12M6 12h12" /> : null}
      </Animated.View>
      <Text style={[styles.label, hot ? { color: colors.charcoal } : null]}>{t(n.label)}</Text>
      {n.time ? <Text style={styles.time}>{n.time}</Text> : null}
    </Pressable>
  );
}
function Badge({ color, glyph }: { color: string; glyph: string }) {
  return (
    <View style={[styles.check, { backgroundColor: color }]}>
      <Svg width={16} height={16} viewBox="0 0 24 24"><Path d={glyph} stroke={colors.onFill} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
    </View>
  );
}

/**
 * Today's path for one pet: big round nodes you tap to do each thing. The current node pulses, done nodes carry a
 * check, and the pet's photo bounces with a few stars whenever another node is finished. One-line nudge from Pip.
 */
export function TodayPath({ pet, nodes, items, name }: { pet: Pick<Pet, 'id' | 'image'>; nodes: PathNode[]; items: Item[]; name: string }) {
  const reduce = useReduceMotion();
  const t = useT();
  const prog = pathProgress(items);
  const hop = useSharedValue(1);
  const [burst, setBurst] = useState(0);
  const prev = useRef(prog.done);
  const prevPet = useRef(pet.id);
  useEffect(() => {
    if (prevPet.current !== pet.id) { prevPet.current = pet.id; prev.current = prog.done; return; }
    if (prog.done > prev.current) {
      setBurst((b) => b + 1);
      if (!reduce) hop.value = withSequence(withSpring(1.22, spring.bouncy), withSpring(1, spring.bouncy));
    }
    prev.current = prog.done;
  }, [prog.done, pet.id, reduce, hop]);
  const photo = useAnimatedStyle(() => ({ transform: [{ scale: hop.value }] }));
  if (nodes.length === 0) return null;
  const nudge = pipNudge(nodes, name, t);
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View>
          <Animated.View style={photo}>
            <Image source={petImages[pet.image]} style={styles.avatar} contentFit="cover" accessibilityLabel="" />
          </Animated.View>
          <Sparkles x={28} y={28} burstKey={burst} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.cap}>{t('Today’s routine')}</Text>
          {prog.total > 0 ? (
            <Text accessibilityLiveRegion="polite" accessibilityLabel={`${t('Today’s routine')}: ${prog.done} ${t('of')} ${prog.total}`} style={styles.count}>{prog.done} {t('of')} {prog.total}</Text>
          ) : <Text style={styles.count}>{t('Not set up')}</Text>}
          <Text numberOfLines={1} style={styles.nudge}>{nudge}</Text>
        </View>
        <Pip state={prog.complete ? 'cheer' : 'idle'} size={44} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {nodes.map((n, i) => (
          <View key={n.id} style={styles.cell}>
            {i > 0 ? <View style={[styles.link, nodes[i - 1].state === 'done' ? { backgroundColor: colors.leaf } : null]} /> : null}
            <Node n={n} reduce={reduce} />
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, backgroundColor: colors.card, borderRadius: 28, paddingVertical: 16, gap: 14, borderBottomWidth: 4, borderBottomColor: colors.lip },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16 },
  avatar: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, borderColor: colors.leaf },
  cap: { fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.text3 },
  count: { fontFamily: fonts.heading, fontSize: 24, color: colors.charcoal },
  nudge: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2 },
  row: { paddingHorizontal: 16, alignItems: 'flex-start' },
  cell: { flexDirection: 'row', alignItems: 'flex-start' },
  link: { width: 18, height: 6, borderRadius: 3, backgroundColor: colors.border, marginTop: NODE / 2 - 3 },
  nodeWrap: { width: NODE + 8, alignItems: 'center', gap: 6, minHeight: 44 },
  node: { width: NODE, height: NODE, borderRadius: NODE / 2, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 5 },
  nodeDone: { backgroundColor: colors.leafTint, borderBottomColor: colors.leaf },
  nodeCur: { backgroundColor: colors.sunnyTint, borderBottomColor: colors.sunnyLip, borderWidth: 3, borderColor: colors.sunny },
  nodeLate: { backgroundColor: colors.pinkTint, borderBottomColor: colors.coral, borderWidth: 3, borderColor: colors.coral },
  time: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3, marginTop: -4 },
  nodeTodo: { backgroundColor: colors.surface, borderBottomColor: colors.border },
  check: { position: 'absolute', right: -2, top: -2, width: 26, height: 26, borderRadius: 13, backgroundColor: colors.leaf, borderWidth: 2, borderColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text3 },
});
