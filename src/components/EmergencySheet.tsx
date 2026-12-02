import React, { useState } from 'react';
import { Linking, Platform, View } from 'react-native';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { Text } from './ScaledText';
import { useT } from '../data/i18n';
import { DEMO_HOME_ZIP } from '../data/demo';
import { closeEmergency, uiStore } from '../data/ui';
import { go } from '../nav';
import { HOUSEHOLD_PETS } from '../data/accounts';
import { petName } from '../data/petRecords';
import { useHouseholdId } from '../data/session';
import { EmergencyCardSheet } from './health/PetIdCard';
import { colors, fonts } from '../theme';

const open = (url: string) => {
  if (Platform.OS === 'web') (globalThis as { open?: (u: string, t: string, f: string) => void }).open?.(url, '_blank', 'noopener');
  else Linking.openURL(url).catch(() => {});
};

/** Emergency help. PawKeep is not an emergency service: this only points to the right place. */
export function EmergencySheet() {
  const { emergencyOpen } = uiStore.use();
  const t = useT();
  const hh = useHouseholdId();
  const [cardFor, setCardFor] = useState<string | null>(null);
  const vetUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`24/7 emergency vet near ${DEMO_HOME_ZIP}`)}`;
  return (
    <>
    <BottomSheet visible={emergencyOpen} onClose={closeEmergency} title={t('Emergency help')}>
      <View style={{ backgroundColor: colors.goldTint, borderRadius: 14, padding: 12 }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, lineHeight: 19, color: colors.goldDark }}>{t('PawKeep is not an emergency service.')}</Text>
      </View>
      <Button label={t('Call 911 for a human emergency')} variant="dark" height={52} fontSize={16} onPress={() => open('tel:911')} />
      <Button label={t('Find a 24/7 emergency vet near {zip}', { zip: DEMO_HOME_ZIP })} variant="outline" height={52} fontSize={16} onPress={() => open(vetUrl)} />
      {HOUSEHOLD_PETS[hh].map((p) => <Button key={p} label={`${petName(p)}’s emergency card`} variant="outline" height={52} fontSize={16} onPress={() => { closeEmergency(); setCardFor(p); }} />)}
      <Button label={t('Message the care team')} variant="outline" height={52} fontSize={16} onPress={() => { closeEmergency(); go('/chat'); }} />
      <Button label={t('Close')} variant="ghost" height={44} fontSize={15} onPress={closeEmergency} />
    </BottomSheet>
    <EmergencyCardSheet petId={cardFor ?? HOUSEHOLD_PETS[hh][0]} visible={!!cardFor} onClose={() => setCardFor(null)} />
    </>
  );
}
