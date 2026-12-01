import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import { useSettings } from '../../data/settings';
import { colors } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';
import { useQuiet } from '../motion/QuietMotion';

export type PipState = 'idle' | 'cheer' | 'think' | 'wave' | 'sleepy' | 'proud';

const AEllipse = Animated.createAnimatedComponent(Ellipse);
const BODY = '#E9728B';
const BODY_DARK = '#C94B68';

/**
 * Pip: a friendly paw-print character (a big pad with four toe beans, two little arms and a face), drawn in SVG and
 * moved with Reanimated. States: idle (bob, blink), cheer (jump, arms up), think, wave, sleepy, proud. Not an animal.
 * Pip is hidden when the user turns the mascot off in Profile and is never shown in farewell (quiet) screens.
 * With reduce motion Pip holds the pose without moving.
 */
export function Pip({ state = 'idle', size = 96 }: { state?: PipState; size?: number }) {
  const { pip } = useSettings();
  const quiet = useQuiet();
  if (!pip || quiet) return null;
  return <PipBody state={state} size={size} />;
}

function PipBody({ state, size }: { state: PipState; size: number }) {
  const reduce = useReduceMotion();
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const sc = useSharedValue(1);
  const arm = useSharedValue(0); // 0 down, 1 up
  const wave = useSharedValue(0);
  const blink = useSharedValue(1);

  useEffect(() => {
    [y, rot, sc, arm, wave, blink].forEach(cancelAnimation);
    y.value = 0; rot.value = 0; sc.value = 1; wave.value = 0; blink.value = 1;
    arm.value = state === 'cheer' ? 1 : state === 'proud' ? 0.35 : 0;
    if (state === 'sleepy') blink.value = 0.08;
    if (state === 'proud') blink.value = 0.15;
    if (reduce) return;
    const eio = Easing.inOut(Easing.quad);
    if (state === 'idle' || state === 'wave' || state === 'think') {
      y.value = withRepeat(withSequence(withTiming(-size * 0.04, { duration: 900, easing: eio }), withTiming(0, { duration: 900, easing: eio })), -1);
      blink.value = withRepeat(withSequence(withDelay(2600, withTiming(0.08, { duration: 90 })), withTiming(1, { duration: 120 })), -1);
    }
    if (state === 'wave') {
      arm.value = withSpring(1);
      wave.value = withRepeat(withSequence(withTiming(1, { duration: 260 }), withTiming(-1, { duration: 260 })), -1, true);
    }
    if (state === 'think') rot.value = withSpring(-7, { damping: 8 });
    if (state === 'cheer') {
      y.value = withRepeat(withSequence(withTiming(-size * 0.22, { duration: 260, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) })), -1);
      sc.value = withRepeat(withSequence(withTiming(1.06, { duration: 260 }), withTiming(0.96, { duration: 260 })), -1);
    }
    if (state === 'sleepy') y.value = withRepeat(withSequence(withTiming(size * 0.025, { duration: 1800, easing: eio }), withTiming(0, { duration: 1800, easing: eio })), -1);
    if (state === 'proud') sc.value = withSpring(1.08, { damping: 6 });
  }, [state, reduce, size, y, rot, sc, arm, wave, blink]);

  const body = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }, { scale: sc.value }] }));
  const armL = useAnimatedStyle(() => ({ transform: [{ rotate: `${22 + 128 * arm.value}deg` }] }));
  const armR = useAnimatedStyle(() => ({ transform: [{ rotate: `${-(22 + 128 * arm.value) - (state === 'wave' ? 24 * wave.value : 0)}deg` }] }));
  const eye = useAnimatedProps(() => ({ ry: 6.5 * blink.value }));
  const thinkUp = state === 'think';
  const happy = state === 'cheer' || state === 'proud' || state === 'wave';
  const closedEyes = state === 'sleepy';
  const w = size;
  const armStyle = { position: 'absolute' as const, top: w * 0.56, width: w * 0.15, height: w * 0.3, borderRadius: w * 0.075, backgroundColor: BODY, transformOrigin: '50% 12%' as const };
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Pip the paw mascot, ${state}`} style={{ width: w * 1.1, height: w * 1.1, alignItems: 'center', justifyContent: 'flex-end' }}>
      <Animated.View style={[{ width: w, height: w }, body]}>
        <Animated.View style={[armStyle, { left: w * 0.0 }, armL]} />
        <Animated.View style={[armStyle, { right: w * 0.0 }, armR]} />
        <Svg width={w} height={w} viewBox="0 0 100 100">
          {/* toe beans */}
          <Ellipse cx={22} cy={34} rx={9} ry={11} fill={BODY} transform="rotate(-18 22 34)" />
          <Ellipse cx={40} cy={20} rx={9.5} ry={12} fill={BODY} transform="rotate(-6 40 20)" />
          <Ellipse cx={60} cy={20} rx={9.5} ry={12} fill={BODY} transform="rotate(6 60 20)" />
          <Ellipse cx={78} cy={34} rx={9} ry={11} fill={BODY} transform="rotate(18 78 34)" />
          {/* main pad */}
          <Path d="M50 40c-17 0-31 15-31 31 0 11 7 18 16 18 5 0 9-2 15-2s10 2 15 2c9 0 16-7 16-18 0-16-14-31-31-31z" fill={BODY} />
          <Path d="M24 80c4 8 12 10 20 8" stroke={BODY_DARK} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.35} />
          {/* face */}
          {closedEyes || state === 'proud' ? (
            <G stroke="#232326" strokeWidth={3} strokeLinecap="round" fill="none">
              <Path d="M34 62q5 5 10 0" />
              <Path d="M56 62q5 5 10 0" />
            </G>
          ) : (
            <G>
              <AEllipse cx={39} cy={thinkUp ? 60 : 62} rx={5.5} fill="#232326" animatedProps={eye} />
              <AEllipse cx={61} cy={thinkUp ? 60 : 62} rx={5.5} fill="#232326" animatedProps={eye} />
              <Circle cx={40.5} cy={thinkUp ? 58 : 60} r={1.7} fill="#fff" />
              <Circle cx={62.5} cy={thinkUp ? 58 : 60} r={1.7} fill="#fff" />
            </G>
          )}
          <Circle cx={30} cy={72} r={5} fill="#FFB3C1" opacity={0.7} />
          <Circle cx={70} cy={72} r={5} fill="#FFB3C1" opacity={0.7} />
          {happy ? <Path d="M40 73q10 11 20 0z" fill="#7A1E35" stroke="#7A1E35" strokeWidth={2} strokeLinejoin="round" /> : state === 'think' ? <Path d="M44 76h12" stroke="#232326" strokeWidth={3} strokeLinecap="round" /> : <Path d="M42 74q8 7 16 0" stroke="#232326" strokeWidth={3} strokeLinecap="round" fill="none" />}
        </Svg>
      </Animated.View>
    </View>
  );
}
