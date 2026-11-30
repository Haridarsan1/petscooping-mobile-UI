import React from 'react';
import { Platform, View } from 'react-native';
import { SlidingSegmentedControl } from './motion/SlidingSegmentedControl';
import { Text } from './ScaledText';
import { useT } from '../data/i18n';
import { updateSettings, useSettings } from '../data/settings';
import { colors, fonts } from '../theme';
import type { ThemePref } from '../theme/webTheme';

/** Light / Dark / System. Web switches instantly; phones apply the choice the next time the app starts. */
export function ThemeChoice() {
  const { theme } = useSettings();
  const t = useT();
  return (
    <View style={{ gap: 6 }}>
      <SlidingSegmentedControl<ThemePref>
        label={t('Appearance')}
        value={theme}
        onChange={(v) => updateSettings({ theme: v })}
        options={[['light', t('Light')], ['dark', t('Dark')], ['system', t('System')]]}
      />
      {Platform.OS !== 'web' ? <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{t('Applies the next time you open the app.')}</Text> : null}
    </View>
  );
}
