import React, { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, runOnJS, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Text } from '../ScaledText';
import { colors, fonts } from '../../theme';
import { haptic } from '../../theme/motion';
import { pushToast } from '../../data/ui';
import { useReduceMotion } from '../../theme/useReduceMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const R = 22;
const C = 2 * Math.PI * R;

/**
 * Press and hold to confirm: a ring fills around the icon, and the action runs when it completes. Because holding is
 * hard for some people, a quick Enter / Space key (web) or the screen-reader "activate" action confirms immediately,
 * and with reduce motion a normal tap confirms.
 */
export function HoldToConfirm({ label, holdLabel = 'Keep holding…', onConfirm, ms = 900, disabled }: { label: string; holdLabel?: string; onConfirm: () => void; ms?: number; disabled?: boolean }) {
  const reduce = useReduceMotion();
  const p = useSharedValue(0);
  const [holding, setHolding] = useState(false);
  const done = useRef(false);
  const started = useRef(false);
  const confirm = () => {
    if (done.current) return;
    done.current = true;
    haptic.success();
    setHolding(false);
    onConfirm();
  };
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - p.value) }));
  const start = () => {
    if (disabled || done.current) return;
    if (reduce) return confirm();
    started.current = true;
    setHolding(true);
    haptic.tap();
    p.value = 0;
    p.value = withTiming(1, { duration: ms, easing: Easing.linear }, (f) => {
      if (f) runOnJS(confirm)();
    });
  };
  const stop = () => {
    if (done.current) return;
    cancelAnimation(p);
    p.value = withTiming(0, { duration: 160 });
    if (started.current) pushToast('Keep holding to confirm. Keyboard: press Enter.');
    started.current = false;
    setHolding(false);
  };
  const keys = Platform.OS === 'web'
    ? ({ onKeyDown: (e: { key: string; preventDefault: () => void }) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); confirm(); } } } as object)
    : {};
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint="Press and hold, or double tap to confirm"
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={confirm}
      disabled={disabled}
      onPressIn={start}
      onPressOut={stop}
      {...keys}
      style={[s.btn, disabled ? { opacity: 0.5 } : null]}
    >
      <View style={s.ringWrap}>
        <Svg width={52} height={52} viewBox="0 0 52 52">
          <Circle cx={26} cy={26} r={R} stroke="rgba(255,255,255,.35)" strokeWidth={6} fill="none" />
          <AnimatedCircle cx={26} cy={26} r={R} stroke="#fff" strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={C} animatedProps={props} rotation={-90} origin="26, 26" />
        </Svg>
      </View>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: '#fff', flex: 1 }}>{holding ? holdLabel : label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 68, borderRadius: 18, backgroundColor: colors.coralFill, borderBottomWidth: 5, borderBottomColor: colors.coralLip, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10 },
  ringWrap: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
});
