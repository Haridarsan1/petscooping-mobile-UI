import React from 'react';
import { View } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { Note } from '../health/kit';
import { QRCode } from './QRCode';
import { Perk, memberId } from '../../data/partners';
import type { HouseholdKey } from '../../data/households';
import { colors, fonts, radius } from '../../theme';

/** The member card to show at the counter: the offer, the member ID and the store's QR. Demo only, nothing is redeemed. */
export function StoreCardSheet({ perk, household, who, onClose }: { perk: Perk | null; household: HouseholdKey; who: string; onClose: () => void }) {
  return (
    <BottomSheet visible={!!perk} onClose={onClose} title="Store card" snap="full">
      {perk ? (
        <View style={{ gap: 12 }}>
          <View accessible accessibilityLabel={`PawKeep member card for ${who}. ${perk.text}. Member ${memberId(household)}`} style={{ backgroundColor: colors.inverse, borderRadius: radius.xl, padding: 18, gap: 10 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, letterSpacing: 1.2, color: colors.sunny }}>PAWKEEP MEMBER · DEMO</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 20, lineHeight: 25, color: '#FFFFFF' }}>{perk.partner.storeLine}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: '#E8E8EC' }}>{perk.partner.name}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <QRCode code={perk.partner.code} size={104} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: '#FFFFFF' }}>{who}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: '#E8E8EC' }}>Member {memberId(household)}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: '#E8E8EC' }}>Code {perk.partner.code}</Text>
              </View>
            </View>
          </View>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 20, color: colors.text2 }}>{perk.text}</Text>
          <Note>Show this card at the counter. It is a demo: the store is made up and nothing is redeemed or charged.</Note>
          <Button label="Done" variant="dark" height={48} fontSize={15} onPress={onClose} />
        </View>
      ) : null}
    </BottomSheet>
  );
}
