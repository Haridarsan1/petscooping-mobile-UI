import React from 'react';
import { StyleSheet, View } from 'react-native';
import { toHHMM, toMin } from '../../data/careCore';
import { colors, fonts } from '../../theme';
import type { TimePickProps } from './TimePick';

/** Web: the browser's own time input. */
export function TimePick({ minutes, onChange, label, max }: TimePickProps) {
  return (
    <View style={styles.wrap}>
      {React.createElement('input', {
        type: 'time',
        'aria-label': label,
        value: toHHMM(minutes),
        max: max !== undefined ? toHHMM(max) : undefined,
        step: 60,
        onChange: (e: { target: { value: string } }) => {
          const v = e.target.value;
          if (/^\d{2}:\d{2}$/.test(v)) onChange(max !== undefined ? Math.min(max, toMin(v)) : toMin(v));
        },
        style: { fontFamily: fonts.bodyXBold, fontSize: 22, color: colors.charcoal, minHeight: 52, minWidth: 160, padding: '0 16px', borderRadius: 16, border: `2px solid ${colors.borderStrong}`, backgroundColor: colors.card, textAlign: 'center' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', justifyContent: 'center' } });
