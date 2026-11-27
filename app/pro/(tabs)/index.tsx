import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, useAnimatedProps, useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { api } from '../../../src/data/api';
import { petImages } from '../../../src/data/images';
import { proStore, stopStatuses } from '../../../src/data/proStore';
import { useApi } from '../../../src/data/useApi';
import { go, useTopPad } from '../../../src/nav';
import { colors, fonts, radius } from '../../../src/theme';
import { useLoop } from '../../../src/theme/useLoop';
import { useReduceMotion } from '../../../src/theme/useReduceMotion';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const PINS: [number, number][] = [[30, 40], [80, 92], [200, 66], [290, 40], [330, 92]];

export default function StaffToday() {
  const top = useTopPad(4);
  const reduce = useReduceMotion();
  const data = useApi(() => api.getRoute(), []);
  const { onRoute, completed } = proStore.use();
  const march = useLoop(900, 0);
  const dash = useAnimatedProps(() => ({ strokeDashoffset: -24 * march.value }));
  const beat = useLoop(1400, 0);
  const beatStyle = useAnimatedStyle(() => ({ opacity: 0.7 * (1 - beat.value), transform: [{ scale: 1 + beat.value }] }));
  if (!data) return <View style={styles.root} accessibilityLabel="Loading" />;

  const status = stopStatuses(completed);
  const remaining = data.stops.filter((s) => status[s.id] !== 'done').length;

  return (
    <View style={styles.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={[styles.head, { paddingTop: top + 4 }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 15, color: '#fff' }}>PawKeep</Text>
              <View style={styles.pro}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11, color: '#fff' }}>PRO</Text></View>
            </View>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>Fri, Nov 27</Text>
          </View>
          <View style={{ gap: 4 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.heading, fontSize: 22, color: '#fff' }}>{data.stops.length} visits today</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>
              {data.profile.route} · {data.profile.hours} · {remaining} to go
            </Text>
          </View>
          <View style={styles.map} accessible accessibilityLabel={`Route map with ${data.stops.length} stops`}>
            <Svg viewBox="0 0 350 120" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" style={StyleSheet.absoluteFill}>
              <G stroke="#43434A" strokeWidth={8} fill="none" strokeLinecap="round">
                <Path d="M-10 40H360" /><Path d="M-10 92H360" /><Path d="M80 -10V130" /><Path d="M200 -10V130" /><Path d="M290 -10V130" />
              </G>
              <AnimatedPath d="M30 40H80V92H200V40H290V92H330" fill="none" stroke={colors.pink} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="8 10" animatedProps={reduce ? undefined : dash} />
              <G>
                {PINS.map(([x, y], i) => {
                  const st = status[data.stops[i].id];
                  const fill = st === 'done' ? colors.sage : st === 'next' ? colors.coral : '#fff';
                  return (
                    <G key={i}>
                      <Circle cx={x} cy={y} r={11} fill={fill} />
                      <SvgText x={x} y={y + 4} fontFamily={fonts.bodyXBold} fontSize={11} textAnchor="middle" fill={st === 'up' ? colors.charcoal : '#fff'}>{i + 1}</SvgText>
                    </G>
                  );
                })}
              </G>
            </Svg>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: onRoute }}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {}); proStore.set({ onRoute: !onRoute }); }}
            style={[styles.start, { backgroundColor: onRoute ? colors.sage : colors.coral }]}
          >
            {onRoute ? (
              <View style={{ width: 10, height: 10 }}>
                {reduce ? null : <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 5, backgroundColor: '#fff' }, beatStyle]} />}
                <View style={[StyleSheet.absoluteFill, { borderRadius: 5, backgroundColor: '#fff' }]} />
              </View>
            ) : null}
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: '#fff' }}>{onRoute ? 'On route · customers notified' : 'Start route'}</Text>
          </Pressable>
        </View>

        <View style={{ paddingHorizontal: 16, paddingTop: 18, gap: 10 }}>
          {data.stops.map((s, i) => {
            const st = status[s.id];
            const isNext = st === 'next';
            return (
              <Animated.View
                key={s.id}
                entering={reduce ? undefined : FadeInDown.duration(500).delay(100 + i * 80)}
                style={[styles.card, { borderColor: isNext ? colors.charcoal : 'transparent', opacity: st === 'done' ? 0.7 : 1 }]}
                accessible={!isNext}
                accessibilityLabel={`${s.time} ${s.service}. ${s.who}. ${st === 'done' ? 'Completed' : isNext ? `Next, ${s.eta}` : 'Upcoming'}`}
              >
                <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                  {s.image ? (
                    <Image source={petImages[s.image]} style={styles.thumb} accessibilityLabel="" />
                  ) : (
                    <View style={[styles.thumb, { backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.text2 }}>{s.count}</Text>
                    </View>
                  )}
                  <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ flex: 1, fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{s.service}</Text>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{s.time}</Text>
                    </View>
                    <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{s.who}</Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  <View style={[styles.chip, { backgroundColor: st === 'done' ? colors.sageLight : isNext ? colors.pinkTint : colors.surface }]}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: st === 'done' ? colors.sageDark : isNext ? colors.coralPressed : colors.text2 }}>
                      {st === 'done' ? 'Completed' : isNext ? `Next · ${s.eta}` : 'Upcoming'}
                    </Text>
                  </View>
                  {s.flags.map((f) => (
                    <View key={f} style={[styles.chip, { backgroundColor: colors.goldTint }]}>
                      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.goldDark }}>{f}</Text>
                    </View>
                  ))}
                </View>
                {isNext ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Open visit: ${s.service}, ${s.who}`} onPress={() => go(`/pro/visit/${s.id}`)} style={styles.open}>
                    <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: '#fff' }}>Open visit</Text>
                  </Pressable>
                ) : null}
              </Animated.View>
            );
          })}
          {remaining === 0 ? (
            <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sageDark, textAlign: 'center', paddingVertical: 12 }}>All visits done. Thank you for today.</Text>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  head: { backgroundColor: colors.charcoal, paddingHorizontal: 20, paddingBottom: 20, gap: 16, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  pro: { backgroundColor: colors.coral, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  map: { height: 120, borderRadius: 18, backgroundColor: '#2E2E33', overflow: 'hidden' },
  start: { height: 52, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 },
  card: { backgroundColor: '#fff', borderRadius: radius.xl, padding: 14, gap: 10, borderWidth: 2 },
  thumb: { width: 52, height: 52, borderRadius: 16 },
  chip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  open: { height: 52, borderRadius: 16, backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center' },
});
