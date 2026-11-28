import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { colors, fonts, shadows } from '../theme';

type Props = {
  /** change `id` to show a new toast and restart the timer */
  id: number;
  message: string | null;
  actionLabel?: string;
  onAction?: () => void;
  onDismiss: () => void;
  durationMs?: number;
  /** distance from the bottom of the screen */
  bottom?: number;
};

/** Small dark pill with an optional action (e.g. Undo). Auto-hides; announced politely to screen readers. */
export function Toast({ id, message, actionLabel, onAction, onDismiss, durationMs = 5000, bottom = 16 }: Props) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(t);
  }, [id, message, durationMs, onDismiss]);

  if (!message) return null;
  return (
    <Animated.View
      key={id}
      entering={FadeInDown.duration(250)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.wrap, shadows.bar, { bottom }]}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={styles.msg}>{message}</Text>
      {actionLabel ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={() => {
            onAction?.();
            onDismiss();
          }}
          style={styles.action}
        >
          <Text style={styles.actionTxt}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 40,
    backgroundColor: colors.charcoal,
    borderRadius: 18,
    paddingLeft: 16,
    paddingRight: 6,
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  msg: { flex: 1, fontFamily: fonts.bodyXBold, fontSize: 14, color: '#fff', paddingVertical: 8 },
  action: { minHeight: 44, minWidth: 64, paddingHorizontal: 14, justifyContent: 'center', alignItems: 'center' },
  actionTxt: { fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.pink },
});
