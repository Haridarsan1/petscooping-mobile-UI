import React, { useState } from 'react';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Text } from './ScaledText';
import { HOUSEHOLD_OWNER } from '../data/accounts';
import { useT } from '../data/i18n';
import { sendRequest } from '../data/requests';
import { useAccount, useHouseholdId } from '../data/session';
import { closeAskOwner, uiStore } from '../data/ui';
import { colors, fonts } from '../theme';

/** The one sheet shown whenever a household member hits something only the account owner can do. */
export function AskOwnerSheet() {
  const { askOpen, askAction } = uiStore.use();
  const me = useAccount();
  const hh = useHouseholdId();
  const t = useT();
  const [sent, setSent] = useState(false);
  const owner = HOUSEHOLD_OWNER[hh];
  const close = () => { setSent(false); closeAskOwner(); };
  return (
    <BottomSheet visible={askOpen} onClose={close} title={t('Ask {name}, the account owner', { name: owner })}>
      {sent ? (
        <>
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.heading, fontSize: 16, color: colors.charcoal }}>{t('Request sent to {name} · demo', { name: owner })}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13.5, lineHeight: 20, color: colors.text2 }}>{owner} will see it in their notifications.</Text>
          <Button label={t('Done')} variant="dark" height={52} fontSize={15} onPress={close} />
        </>
      ) : (
        <>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 21, color: colors.text2 }}>
            {me?.firstName ?? 'You'} can see everything, chat, log play, do lessons and rate visits. To {askAction}, it needs {owner}, the account owner.
          </Text>
          <Button label={t('Send {name} a request', { name: owner })} variant="dark" height={52} fontSize={15} onPress={() => { if (me) sendRequest(hh, me.name, askAction); setSent(true); }} />
          <Button label={t('Cancel')} variant="ghost" height={44} fontSize={14} onPress={close} />
        </>
      )}
    </BottomSheet>
  );
}
