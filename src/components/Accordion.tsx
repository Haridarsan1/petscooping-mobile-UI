import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ChevronRight } from './Icons';
import { colors, fonts, cardEdge } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

export type AccordionItem = { q: string; a: string };

function Row({ item, open, onToggle, last }: { item: AccordionItem; open: boolean; onToggle: () => void; last: boolean }) {
  const reduce = useReduceMotion();
  const [h, setH] = useState(0);
  const height = useSharedValue(0);
  const turn = useSharedValue(0);
  useEffect(() => {
    const target = open ? h : 0;
    height.value = reduce ? target : withTiming(target, { duration: 260 });
    turn.value = reduce ? (open ? 1 : 0) : withTiming(open ? 1 : 0, { duration: 220 });
  }, [open, h, reduce, height, turn]);
  const body = useAnimatedStyle(() => ({ height: height.value, opacity: h === 0 ? 0 : Math.min(1, height.value / Math.max(1, h)) }));
  const chev = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 90}deg` }] }));

  return (
    <View style={!last ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={item.q}
        accessibilityState={{ expanded: open }}
        aria-expanded={open}
        onPress={onToggle}
        style={styles.head}
      >
        <Text style={styles.q}>{item.q}</Text>
        <Animated.View style={chev}><ChevronRight size={18} color={colors.text2} /></Animated.View>
      </Pressable>
      <Animated.View style={[{ overflow: 'hidden' }, body]} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'yes' : 'no-hide-descendants'}>
        {/* measured copy: absolutely positioned so its natural height is known while the wrapper is clipped */}
        <View style={styles.measure} onLayout={(e) => setH(e.nativeEvent.layout.height)}>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      </Animated.View>
    </View>
  );
}

/** FAQ accordion: animated height, expanded state exposed to assistive tech, 44 px+ headers. */
export function Accordion({ items }: { items: AccordionItem[] }) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  return (
    <View style={styles.wrap}>
      {items.map((it, i) => (
        <Row key={it.q} item={it} open={openIdx === i} onToggle={() => setOpenIdx(openIdx === i ? null : i)} last={i === items.length - 1} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 16, ...cardEdge },
  head: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 8 },
  q: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 16, lineHeight: 21, color: colors.charcoal },
  measure: { position: 'absolute', left: 0, right: 0, top: 0, paddingBottom: 16 },
  a: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 21, color: colors.text2 },
});
