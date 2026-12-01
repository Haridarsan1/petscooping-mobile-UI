import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Avatar } from './Avatar';
import { Text } from './ScaledText';
import { accountById } from '../data/accounts';
import { useT } from '../data/i18n';
import { useSession } from '../data/session';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

/** Short full-screen "Switching to Care Pro…" moment. Static (no motion, no fade) when reduce motion is on. */
export function SwitchTransition() {
  const { switchingTo } = useSession();
  const target = accountById(switchingTo);
  if (!target) return null;
  return <Overlay key={target.id} id={target.id} />;
}

function Overlay({ id }: { id: string }) {
  const reduce = useReduceMotion();
  const t = useT();
  const target = accountById(id)!;
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    p.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, p]);
  const pulse = useAnimatedStyle(() => ({ transform: [{ scale: 1 + 0.08 * p.value }] }));
  const Wrap = reduce ? View : Animated.View;
  return (
    <Wrap
      {...(reduce ? {} : { entering: FadeIn.duration(200) })}
      style={styles.root}
      accessibilityViewIsModal
      accessibilityLiveRegion="polite"
      accessibilityLabel={`${t('Switching to')} ${target.roleLabel}`}
    >
      <Animated.View style={reduce ? undefined : pulse}>
        <Avatar account={target} size={84} />
      </Animated.View>
      <Text style={styles.title}>{t('Switching to')} {target.roleLabel}…</Text>
      <Text style={styles.sub}>{target.name}</Text>
    </Wrap>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, zIndex: 1200, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  title: { fontFamily: fonts.heading, fontSize: 20, color: colors.charcoal, textAlign: 'center' },
  sub: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text3 },
});
