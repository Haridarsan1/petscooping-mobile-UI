import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { colors, radius, type } from '../theme';

type Props = {
  visible: boolean;
  onClose: () => void;
  title?: string;
  /** accessibility label when there is no visible title */
  label?: string;
  children: React.ReactNode;
};

/**
 * In-screen bottom sheet. Rendered as an absolute overlay (not a native Modal) so it stays inside the
 * phone frame on web. Place it as the last child of a screen root that has `position: relative`.
 * Entering/exiting animations are skipped automatically when the device asks for reduced motion.
 */
export function BottomSheet({ visible, onClose, title, label, children }: Props) {
  if (!visible) return null;
  return (
    <Animated.View entering={FadeIn.duration(250)} exiting={FadeOut.duration(200)} style={styles.scrim}>
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={StyleSheet.absoluteFill} />
      <Animated.View
        entering={SlideInDown.duration(450)}
        exiting={SlideOutDown.duration(250)}
        style={styles.sheet}
        accessibilityViewIsModal
        accessibilityLabel={label ?? title}
      >
        <View style={styles.handle} />
        {title ? <Text style={[type.h2, { marginBottom: 2 }]} accessibilityRole="header">{title}</Text> : null}
        {children}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim, justifyContent: 'flex-end', zIndex: 20 },
  sheet: {
    backgroundColor: colors.cream,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 36,
    gap: 12,
  },
  handle: { alignSelf: 'center', width: 40, height: 5, borderRadius: 5, backgroundColor: colors.borderStrong },
});
