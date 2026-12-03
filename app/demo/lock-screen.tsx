import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../../src/components/motion/AnimatedPressable';
import { Text } from '../../src/components/ScaledText';
import Animated, { FadeInDown, ZoomIn, useAnimatedStyle, useSharedValue, withTiming, Easing } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { PawIcon } from '../../src/components/Icons';
import { LOCK_STAGES } from '../../src/data/appContent';
import { petImages } from '../../src/data/images';
import { go, replace } from '../../src/nav';
import { colors, fonts } from '../../src/theme';
import { useLoop } from '../../src/theme/useLoop';
import { useReduceMotion } from '../../src/theme/useReduceMotion';
import { QuickLogNotifs } from '../../src/components/QuickLogNotifs';
import { TODAY_LONG } from '../../src/data/today';

/**
 * Lock-screen demo of the live visit. On a real device this becomes a Live Activity (iOS) / ongoing
 * notification (Android); here it only shows the intended design.
 */
export default function LockScreen() {
  const reduce = useReduceMotion();
  const [s, setS] = useState(0);
  const c = LOCK_STAGES[s];
  const [trackW, setTrackW] = useState(0);

  const pos = useSharedValue(c.pos);
  const islandW = useSharedValue(190);
  useEffect(() => {
    const t = (v: number, d: number) => (reduce ? v : withTiming(v, { duration: d, easing: Easing.out(Easing.exp) }));
    pos.value = t(c.pos, 1000);
    islandW.value = t(s === 3 ? 140 : 190, 500);
  }, [s, c.pos, reduce, pos, islandW]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${pos.value}%` }));
  const vanStyle = useAnimatedStyle(() => ({ left: (pos.value / 100) * trackW - 30, opacity: s >= 2 ? 0 : 1 }));
  const islandStyle = useAnimatedStyle(() => ({ width: islandW.value }));
  const bob = useLoop(600, 0);
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -2 * Math.sin(bob.value * Math.PI) }] }));
  const zoom = useSharedValue(reduce ? 1 : 1.08);
  useEffect(() => {
    zoom.value = reduce ? 1 : withTiming(1, { duration: 8000, easing: Easing.out(Easing.quad) });
  }, [reduce, zoom]);
  const zoomStyle = useAnimatedStyle(() => ({ transform: [{ scale: zoom.value }] }));

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, zoomStyle]}>
        <Image source={petImages.bella} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
      </Animated.View>
      <LinearGradient colors={['rgba(0,0,0,.35)', 'rgba(0,0,0,.05)', 'rgba(0,0,0,.45)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} />

      <Animated.View style={[styles.island, islandStyle]} accessibilityLabel={`Dynamic island: ${c.island}`}>
        <View style={styles.islandPaw}><PawIcon size={12} color={colors.onFill} /></View>
        <Text key={c.island} style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.pink }}>{c.island}</Text>
      </Animated.View>

      <View style={styles.clockWrap}>
        <Text style={{ fontFamily: fonts.bodyBold, fontSize: 18, color: colors.onFill }}>{TODAY_LONG}</Text>
        <Text accessibilityLabel={`Time ${c.clock}`} style={{ fontFamily: fonts.heading, fontSize: 84, lineHeight: 90, color: colors.onFill }}>{c.clock}</Text>
      </View>

      {s === 3 ? (
        <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170)} style={styles.bannerWrap}>
          <Pressable accessibilityRole="link" accessibilityLabel="PawKeep: Bella’s report card is ready. 3 photos, gate checked. Tap to view." onPress={() => go('/visits/v_001')} style={styles.banner}>
            <View style={styles.bannerIcon}><PawIcon size={20} color={colors.onFill} /></View>
            <View style={{ flex: 1, gap: 1 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>PawKeep</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>now</Text>
              </View>
              <Text style={{ fontFamily: fonts.bodyBold, fontSize: 15, color: colors.charcoal }}>Bella’s report card is ready</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text2 }}>3 photos · gate checked · tap to view</Text>
            </View>
          </Pressable>
        </Animated.View>
      ) : null}

      {s !== 3 ? <View style={styles.quick}><QuickLogNotifs dark /></View> : null}

      <Animated.View entering={FadeInDown.springify().damping(10).stiffness(170).delay(200)} style={styles.activity}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={styles.actIcon}><PawIcon size={18} color={colors.onFill} /></View>
            <View>
              <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.onFill }}>{c.title}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>Yard care for Bella</Text>
            </View>
          </View>
          <Text style={{ fontFamily: fonts.heading, fontSize: 22, color: colors.pink }}>{c.eta}</Text>
        </View>
        <View style={{ height: 30 }} onLayout={(e) => setTrackW(e.nativeEvent.layout.width)}>
          <View style={{ position: 'absolute', left: 0, right: 0, top: 13, height: 4, borderRadius: 4, backgroundColor: 'rgba(255,255,255,.2)' }} />
          <Animated.View style={[{ position: 'absolute', left: 0, top: 13, height: 4, borderRadius: 4, backgroundColor: colors.pink }, fillStyle]} />
          <Animated.View style={[{ position: 'absolute', top: 0 }, vanStyle]}>
            <Animated.View style={reduce ? undefined : bobStyle}>
              <Svg width={30} height={30} viewBox="0 0 30 30">
                <Circle cx={15} cy={15} r={14} fill={colors.onFill} />
                <Path d="M8 11h9v7H8zM17 13h3l2 2.5V18h-5" fill="none" stroke={colors.onBright} strokeWidth={1.8} strokeLinejoin="round" />
                <Circle cx={11} cy={19.5} r={1.6} fill={colors.onBright} />
                <Circle cx={19} cy={19.5} r={1.6} fill={colors.onBright} />
              </Svg>
            </Animated.View>
          </Animated.View>
          <View style={{ position: 'absolute', right: -2, top: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: s >= 2 ? colors.sage : colors.coralFill, borderWidth: 3, borderColor: colors.onFill }} />
        </View>
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textOnDark2 }}>{c.sub}</Text>
      </Animated.View>

      <Pressable accessibilityRole="button" onPress={() => setS(s < 3 ? s + 1 : 0)} style={styles.advance}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.onFill }}>{s < 3 ? 'Demo: next update' : 'Replay'}</Text>
      </Pressable>
      <Pressable accessibilityRole="link" onPress={() => replace('/')} style={styles.open}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.pink }}>Open PawKeep</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.inverse },
  island: { position: 'absolute', alignSelf: 'center', top: 12, height: 36, borderRadius: 999, backgroundColor: colors.deviceBlack, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 7, paddingRight: 10, overflow: 'hidden' },
  islandPaw: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  clockWrap: { position: 'absolute', left: 0, right: 0, top: 96, alignItems: 'center', gap: 2 },
  bannerWrap: { position: 'absolute', left: 12, right: 12, top: 290 },
  banner: { flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: 'rgba(248,245,241,.94)', borderRadius: 22, paddingVertical: 12, paddingHorizontal: 14, minHeight: 44 },
  bannerIcon: { width: 38, height: 38, borderRadius: 10, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  quick: { position: 'absolute', left: 12, right: 12, top: 200 },
  activity: { position: 'absolute', left: 12, right: 12, bottom: 130, backgroundColor: 'rgba(35,35,38,.78)', borderRadius: 26, padding: 16, gap: 14 },
  actIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.coralFill, alignItems: 'center', justifyContent: 'center' },
  advance: { position: 'absolute', alignSelf: 'center', bottom: 56, minHeight: 44, paddingHorizontal: 18, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,.6)', backgroundColor: 'rgba(0,0,0,.25)', justifyContent: 'center' },
  open: { position: 'absolute', alignSelf: 'center', bottom: 6, minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
});
