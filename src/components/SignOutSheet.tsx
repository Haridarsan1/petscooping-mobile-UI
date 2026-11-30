import React from 'react';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Text } from './ScaledText';
import { signOutAndGo } from '../data/accountActions';
import { useT } from '../data/i18n';
import { closeSignOut, uiStore } from '../data/ui';
import { colors, fonts } from '../theme';

/** "Sign out of PawKeep?" confirmation. Rendered once at the root. */
export function SignOutSheet() {
  const { signOutOpen } = uiStore.use();
  const t = useT();
  return (
    <BottomSheet visible={signOutOpen} onClose={closeSignOut} title={t('Sign out of PawKeep?')}>
      <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>
        {t('You can sign back in with any demo account. Nothing is deleted.')}
      </Text>
      <Button label={t('Sign out')} variant="dark" height={52} fontSize={15} onPress={signOutAndGo} />
      <Button label={t('Cancel')} variant="ghost" height={44} fontSize={14} onPress={closeSignOut} />
    </BottomSheet>
  );
}
