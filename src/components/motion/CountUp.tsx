import React from 'react';
import { StyleProp, TextStyle } from 'react-native';
import { Text } from '../ScaledText';
import { useCountUp } from '../../theme/useCountUp';

/** A number that counts up to its value (instant with reduce motion). Pass `prefix="$"` for prices. */
export function CountUp({ value, prefix = '', suffix = '', style, accessibilityLabel }: { value: number; prefix?: string; suffix?: string; style?: StyleProp<TextStyle>; accessibilityLabel?: string }) {
  const shown = useCountUp(value);
  return (
    <Text accessibilityLabel={accessibilityLabel ?? `${prefix}${value}${suffix}`} style={style}>
      {prefix}{shown}{suffix}
    </Text>
  );
}
