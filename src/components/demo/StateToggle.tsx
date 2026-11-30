import React from 'react';
import { View } from 'react-native';
import { Chip } from '../Chip';
import { Text } from '../ScaledText';
import { ScreenState, setScreenState, useScreenState } from '../../data/demoState';
import { colors, fonts } from '../../theme';

/** Presenter control: show loading, error or empty states on data screens. */
export function StateToggle() {
  const mode = useScreenState();
  const opts: [ScreenState, string][] = [['normal', 'Normal'], ['loading', 'Loading'], ['error', 'Error'], ['empty', 'Empty']];
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, letterSpacing: 1, textTransform: 'uppercase', color: colors.coral }}>Screen state</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {opts.map(([id, l]) => <Chip key={id} label={l} selected={mode === id} onPress={() => setScreenState(id)} square style={{ paddingHorizontal: 10 }} />)}
      </View>
    </View>
  );
}
