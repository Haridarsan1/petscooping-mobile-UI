import React from 'react';
import { StyleSheet, Text as RNText, TextProps } from 'react-native';
import { useTextScale } from '../data/settings';

/**
 * Drop-in replacement for React Native's Text that applies the user's text-size scale (Profile >
 * Accessibility) to fontSize and lineHeight. Every screen imports Text from here, so the scale is
 * applied app-wide. Nested Text without its own fontSize inherits the already-scaled parent size.
 */
export function Text({ style, ...rest }: TextProps) {
  const scale = useTextScale();
  if (scale === 1) return <RNText style={style} {...rest} />;
  const flat = StyleSheet.flatten(style);
  if (!flat) return <RNText {...rest} />;
  const scaled = { ...flat };
  if (typeof flat.fontSize === 'number') scaled.fontSize = Math.round(flat.fontSize * scale * 10) / 10;
  if (typeof flat.lineHeight === 'number') scaled.lineHeight = Math.round(flat.lineHeight * scale * 10) / 10;
  return <RNText style={scaled} {...rest} />;
}
