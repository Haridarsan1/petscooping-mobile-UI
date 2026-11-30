import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import { Text } from '../ScaledText';
import Animated, { FadeIn, FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ServiceContent } from '../../data/servicesContent';
import { colors, fonts } from '../../theme';
import { styles } from './styles';

/** "What happens on a visit" timeline. `seen` flips once it scrolls into view. */
export function VisitTimeline({ svc, calm, reduce, seen, cardBg, onLayout }: {
  svc: ServiceContent; calm: boolean; reduce: boolean; seen: boolean; cardBg: string; onLayout: (e: LayoutChangeEvent) => void;
}) {
  return (
    <View onLayout={onLayout} style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={styles.h2}>{calm ? 'What to expect' : 'What happens on a visit'}</Text>
      <View style={[styles.card, { backgroundColor: cardBg, paddingBottom: 6 }]}>
        {svc.steps.map((st, i) => (
          <TimelineStep key={st.title} i={i} last={i === svc.steps.length - 1} seen={seen} calm={calm} reduce={reduce} title={st.title} body={st.body} color={calm ? colors.sage : svc.tint.ink} />
        ))}
      </View>
    </View>
  );
}

function TimelineStep({ i, last, seen, calm, reduce, title, body, color }: {
  i: number; last: boolean; seen: boolean; calm: boolean; reduce: boolean; title: string; body: string; color: string;
}) {
  const [h, setH] = useState(0);
  const line = useSharedValue(0);
  useEffect(() => {
    const target = seen ? Math.max(0, h - 30) : 0;
    line.value = reduce ? target : withTiming(target, { duration: 420 });
  }, [seen, h, reduce, line]);
  const lineStyle = useAnimatedStyle(() => ({ height: line.value }));
  // Each step appears after the previous one: delay grows with i.
  const delay = i * (calm ? 500 : 320);
  return (
    <View onLayout={(e) => setH(e.nativeEvent.layout.height)} style={styles.tlRow}>
      <View style={{ width: 28, alignItems: 'center' }}>
        {seen ? (
          <Animated.View
            entering={reduce ? undefined : calm ? FadeIn.duration(900).delay(delay) : ZoomIn.duration(380).delay(delay)}
            style={[styles.tlNode, { backgroundColor: color }]}
          >
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: '#fff' }}>{i + 1}</Text>
          </Animated.View>
        ) : (
          <View style={[styles.tlNode, { backgroundColor: colors.border }]} />
        )}
        {!last ? <Animated.View style={[styles.tlLine, { backgroundColor: colors.borderStrong }, lineStyle]} /> : null}
      </View>
      <Animated.View entering={seen && !reduce ? FadeInDown.duration(calm ? 900 : 380).delay(delay + 80) : undefined} style={{ flex: 1, gap: 2, paddingBottom: last ? 10 : 18, opacity: seen ? 1 : 0.35 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{title}</Text>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text2 }}>{body}</Text>
      </Animated.View>
    </View>
  );
}
