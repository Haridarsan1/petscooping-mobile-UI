import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import * as Haptics from 'expo-haptics';
import { colors, fonts } from '../theme';

type Props = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  left?: React.ReactNode;
  /** rounded rectangle (stage pickers) instead of a pill (pet switcher) */
  square?: boolean;
  flex?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

export function Chip({ label, selected, onPress, left, square, flex, height = 44, style }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={label}
      onPress={() => {
        Haptics.selectionAsync().catch(() => {});
        onPress?.();
      }}
      style={[
        styles.base,
        {
          height: Math.max(44, height),
          borderRadius: square ? 14 : 999,
          borderColor: selected ? colors.charcoal : colors.border,
          backgroundColor: selected ? colors.charcoal : colors.white,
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
