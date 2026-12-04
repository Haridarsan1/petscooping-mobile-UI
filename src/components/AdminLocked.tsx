import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from './Button';
import { Text } from './ScaledText';
import { useAccount } from '../data/session';
import { openSwitcher } from '../data/ui';
import { colors, fonts, radius, type } from '../theme';

/** Shown instead of a page the signed-in role may not use (pricing, service areas). */
export function AdminLocked({ page, needs, who = 'Operations admin', home }: { page: string; needs: string; who?: string; home?: () => void }) {
  const me = useAccount();
  return (
    <View style={styles.box} accessibilityRole="alert">
      <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.goldDark }}>LOCKED</Text>
      <Text accessibilityRole="header" style={[type.h1, { fontSize: 22 }]}>{page} is locked</Text>
      <Text style={styles.txt}>
        {home
          ? `Your role (${me?.roleLabel ?? 'signed out'}) can’t open ${page.toLowerCase()}. It is for the ${who}. Everything else you can open stays available.`
          : `Your role (${me?.roleLabel ?? 'signed out'}) can’t change ${page.toLowerCase()}. This needs the ${needs} permission, which only the ${who} have. Everything else you can open stays available.`}
      </Text>
      {home ? <Button label="Back to your dashboard" variant="dark" height={48} fontSize={14} onPress={home} /> : null}
      <Button label="Switch account" variant={home ? 'outline' : 'dark'} height={48} fontSize={14} onPress={openSwitcher} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.goldTint, borderRadius: radius.xl, padding: 24, gap: 12, alignItems: 'flex-start', maxWidth: 620 },
  txt: { fontFamily: fonts.bodyMedium, fontSize: 15, lineHeight: 23, color: colors.goldDark },
});
