import { Portal } from './overlay/SheetHost';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { petImages } from '../data/images';
import type { Story } from '../data/types';
import { CloseIcon } from './Icons';
import { colors, fonts, type } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

const DURATION = 4500;

function Bar({ state, active, onDone, reduce }: { state: 'done' | 'active' | 'todo'; active: boolean; onDone: () => void; reduce: boolean }) {
  const p = useSharedValue(state === 'done' ? 1 : 0);
  useEffect(() => {
    cancelAnimation(p);
    if (state === 'done') p.value = 1;
    else if (active && !reduce) {
      p.value = 0;
      p.value = withTiming(1, { duration: DURATION, easing: Easing.linear }, (fin) => {
        if (fin) runOnJS(onDone)();
      });
    } else p.value = active ? 1 : 0;
  }, [state, active, reduce]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  return (
    <View style={styles.bar}>
      <Animated.View style={[styles.barFill, fill]} />
    </View>
  );
}

function Photo({ story, reduce }: { story: Story; reduce: boolean }) {
  const s = useSharedValue(reduce ? 1 : 1.15);
  useEffect(() => {
    s.value = reduce ? 1 : 1.15;
    if (!reduce) s.value = withTiming(1, { duration: DURATION, easing: Easing.out(Easing.quad) });
  }, [story.id, reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Image source={petImages[story.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={story.alt} />
    </Animated.View>
  );
}

type Props = { stories: Story[]; startIndex: number; onClose: () => void; onSeen?: (id: string) => void };

/** Full-screen stories: progress bars auto-advance (tap right = next, left = back). With reduce-motion, no auto-advance. */
export function StoryViewer({ stories, startIndex, onClose, onSeen }: Props) {
  const reduce = useReduceMotion();
  const [i, setI] = React.useState(startIndex);
  const story = stories[i];

  useEffect(() => {
    onSeen?.(story.id);
  }, [story.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const next = () => (i + 1 < stories.length ? setI(i + 1) : onClose());
  const prev = () => setI(Math.max(0, i - 1));

  return (
    <Portal layer="celebration">
    <Animated.View entering={FadeIn.duration(250)} style={styles.root} accessibilityViewIsModal accessibilityLabel="Story">
      <Photo story={story} reduce={reduce} />
      <View style={styles.bars}>
        {stories.map((s, idx) => (
          <Bar
            key={s.id + (idx === i ? i : '')}
            state={idx < i ? 'done' : idx === i ? 'active' : 'todo'}
            active={idx === i}
            reduce={reduce}
            onDone={next}
          />
        ))}
      </View>
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={styles.who}>{story.who}</Text>
          <Text style={styles.when}>{story.when}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Close story" onPress={onClose} style={styles.close}>
          <CloseIcon size={22} color="#FFFFFF" />
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous" onPress={prev} style={styles.prev} />
      <Pressable accessibilityRole="button" accessibilityLabel="Next" onPress={next} style={styles.next} />
      <Animated.View key={story.id} entering={FadeInDown.springify().damping(10).stiffness(170).delay(200)} style={styles.card}>
        <Text style={styles.tag}>{story.tag}</Text>
        <Text style={[type.h2, { fontSize: 18 }]}>{story.title}</Text>
        <Text style={styles.body}>{story.body}</Text>
      </Animated.View>
    </Animated.View>
    </Portal>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: '#000' },
  bars: { position: 'absolute', left: 12, right: 12, top: 50, flexDirection: 'row', gap: 4 },
  bar: { flex: 1, height: 3, borderRadius: 3, backgroundColor: 'rgba(255,255,255,.35)', overflow: 'hidden' },
  barFill: { height: 3, backgroundColor: colors.card },
  header: { position: 'absolute', left: 16, right: 16, top: 66, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  who: { color: '#fff', fontFamily: fonts.bodyXBold, fontSize: 15 },
  when: { color: '#fff', opacity: 0.8, fontFamily: fonts.bodyMedium, fontSize: 13 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  prev: { position: 'absolute', left: 0, top: 120, bottom: 180, width: '35%' },
  next: { position: 'absolute', right: 0, top: 120, bottom: 180, width: '65%' },
  card: { position: 'absolute', left: 16, right: 16, bottom: 36, backgroundColor: colors.overlay, borderRadius: 22, padding: 16, gap: 6 },
  tag: { fontFamily: fonts.bodyXBold, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral },
  body: { fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 },
});
