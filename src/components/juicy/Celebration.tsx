import React, { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { Button } from '../Button';
import { PawBurst } from '../PawBurst';
import { CountUp } from '../motion/CountUp';
import { useQuiet } from '../motion/QuietMotion';
import { Portal } from '../overlay/SheetHost';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { playSfx } from '../../data/sound';
import { colors, fonts } from '../../theme';
import { haptic, spring } from '../../theme/motion';
import { useReduceMotion } from '../../theme/useReduceMotion';

export type CelebrationTone = 'leaf' | 'sunny' | 'coral' | 'sky' | 'purple';
const FLOOD: Record<CelebrationTone, { bg: string; fg: string; btn: 'green' | 'sunny' | 'primary' | 'sky' | 'purple' }> = {
  leaf: { bg: colors.leaf, fg: '#FFFFFF', btn: 'sunny' },
  sunny: { bg: colors.sunny, fg: '#232326', btn: 'dark' as never },
  coral: { bg: colors.coralFill, fg: '#FFFFFF', btn: 'sunny' },
  sky: { bg: colors.sky, fg: '#FFFFFF', btn: 'sunny' },
  purple: { bg: colors.purple, fg: '#FFFFFF', btn: 'sunny' },
};

/**
 * Full-screen celebration: the color floods in from the center, paw confetti bursts, a big stamp slams down, a big
 * number counts up and a Continue button waits. Used for lesson complete, ring closed, quest complete, stamp earned,
 * first visit booked (pending) and visit report arrived. Never used in farewell screens (it renders nothing there).
 * With reduce motion the color simply fades in and everything shows at once.
 */
export function Celebration({
  visible, tone = 'leaf', title, subtitle, stamp, number, unit, onContinue, continueLabel = 'Continue', mascot = true,
}: {
  mascot?: boolean; visible: boolean; tone?: CelebrationTone; title: string; subtitle?: string; stamp?: string; number?: number; unit?: string; onContinue: () => void; continueLabel?: string;
}) {
  const quiet = useQuiet();
  if (!visible || quiet) return null;
  return <Portal layer="celebration"><Body mascot={mascot} tone={tone} title={title} subtitle={subtitle} stamp={stamp} number={number} unit={unit} onContinue={onContinue} continueLabel={continueLabel} /></Portal>;
}

function Body({ mascot, tone, title, subtitle, stamp, number, unit, onContinue, continueLabel }: Omit<Parameters<typeof Celebration>[0], 'visible'> & { continueLabel: string }) {
  const reduce = useReduceMotion();
  const { width, height } = useWindowDimensions();
  const f = FLOOD[tone ?? 'leaf'];
  const flood = useSharedValue(reduce ? 1 : 0);
  const slam = useSharedValue(reduce ? 1 : 4);
  const slamOp = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    haptic.success();
    playSfx(stamp ? 'stamp' : 'celebrate');
    if (reduce) return;
    flood.value = withTiming(1, { duration: 520 });
    slamOp.value = withDelay(520, withTiming(1, { duration: 60 }));
    slam.value = withDelay(520, withSequence(withSpring(0.9, spring.pop), withSpring(1, spring.bouncy)));
  }, [reduce, flood, slam, slamOp, stamp]);
  const R = Math.hypot(width, height);
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: flood.value }] }));
  const st = useAnimatedStyle(() => ({ opacity: slamOp.value, transform: [{ scale: slam.value }, { rotate: '-8deg' }] }));
  return (
    <Animated.View entering={FadeIn.duration(reduce ? 120 : 150)} accessibilityViewIsModal accessibilityLiveRegion="polite" accessibilityLabel={`${title}. ${subtitle ?? ''}`} style={s.wrap}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.cream }]} />
      <Animated.View style={[{ position: 'absolute', left: width / 2 - R, top: height / 2 - R, width: R * 2, height: R * 2, borderRadius: R, backgroundColor: f.bg }, dot]} />
      <View style={s.center}>
        {mascot ? <Pip state="cheer" size={110} /> : null}
        <Animated.Text entering={reduce ? undefined : FadeInDown.springify().damping(9).stiffness(160).delay(650)} style={[s.title, { color: f.fg }]}>{title}</Animated.Text>
        {stamp ? (
          <Animated.View style={[s.stamp, { borderColor: f.fg }, st]}>
            <Text style={{ fontFamily: fonts.headingBold, fontSize: 18, color: f.fg, textAlign: 'center' }}>{stamp}</Text>
          </Animated.View>
        ) : null}
        {number !== undefined ? (
          <View style={{ alignItems: 'center' }}>
            <CountUp value={number} style={{ fontFamily: fonts.headingBold, fontSize: 64, color: f.fg }} />
            {unit ? <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: f.fg }}>{unit}</Text> : null}
          </View>
        ) : null}
        {subtitle ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 24, color: f.fg, textAlign: 'center', maxWidth: 300 }}>{subtitle}</Text> : null}
        <PawBurst active count={18} spread={140} delay={560} top="38%" />
      </View>
      <View style={s.foot}>
        <Button label={continueLabel} variant={tone === 'sunny' ? 'dark' : 'sunny'} onPress={onContinue} />
      </View>
    </Animated.View>
  );
}

const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, justifyContent: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, paddingHorizontal: 24 },
  title: { fontFamily: fonts.headingBold, fontSize: 32, textAlign: 'center' },
  stamp: { borderWidth: 4, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 10 },
  foot: { paddingHorizontal: 20, paddingBottom: 34 },
});
