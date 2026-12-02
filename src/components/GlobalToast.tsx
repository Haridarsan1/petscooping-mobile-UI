import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { SwipeDismiss } from './motion/SwipeDismiss';
import { Text } from './ScaledText';
import { Portal } from './overlay/SheetHost';
import { dismissToast, toastStore } from '../data/ui';
import { colors, fonts } from '../theme';
import { useReduceMotion } from '../theme/useReduceMotion';

function ToastRow({ id, message, action }: { id: number; message: string; action?: { label: string; onPress: () => void } }) {
  const reduce = useReduceMotion();
  useEffect(() => {
    const t = setTimeout(() => dismissToast(id), action ? 6000 : 2600);
    return () => clearTimeout(t);
  }, [id, action]);
  return (
    <Animated.View entering={reduce ? undefined : FadeInDown.springify().damping(10).stiffness(170)} exiting={reduce ? undefined : FadeOut.duration(160)} layout={reduce ? undefined : LinearTransition}>
      <SwipeDismiss onDismiss={() => dismissToast(id)}>
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.toast}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff', flexShrink: 1 }}>{message}</Text>
          {action ? (
            <Pressable accessibilityRole="button" accessibilityLabel={action.label} onPress={() => { dismissToast(id); action.onPress(); }} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingLeft: 6 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.pink }}>{action.label}</Text>
            </Pressable>
          ) : null}
        </View>
      </SwipeDismiss>
    </Animated.View>
  );
}

/** Stacked toasts for the whole app. Swipe one sideways to dismiss it. */
export function GlobalToast() {
  const { items } = toastStore.use();
  if (!items.length) return null;
  return (
    <Portal layer="toast">
      <View pointerEvents="box-none" style={s.wrap}>
        {items.map((t) => <ToastRow key={t.id} id={t.id} message={t.message} action={t.action} />)}
      </View>
    </Portal>
  );
}
const s = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 100, gap: 8 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.inverse, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 12, maxWidth: 320 },
});
