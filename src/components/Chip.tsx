import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { colors, fonts } from '../theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  /** long-press (e.g. a context menu); the same action should exist as a visible button */
  onLongPress?: () => void;
  left?: React.ReactNode;
  /** rounded rectangle (stage pickers) instead of a pill (pet switcher) */
  square?: boolean;
  flex?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export function Chip({ label, selected, onPress, onLongPress, left, square, flex, height = 44, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      haptic="select"
      onPress={() => onPress?.()}
      onLongPress={onLongPress}
      delayLongPress={380}
      style={[
        styles.base,
        {
          height: Math.max(44, height),
          borderRadius: square ? 14 : 999,
          borderColor: selected ? colors.charcoal : colors.border,
          backgroundColor: selected ? colors.inverse : colors.white,
        },
        flex ? { flex: 1 } : null,
        style,
      ]}
    >
      <View style={styles.row}>
        {left}
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: selected ? '#FFFFFF' : square ? colors.text2 : colors.charcoal }}>
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
