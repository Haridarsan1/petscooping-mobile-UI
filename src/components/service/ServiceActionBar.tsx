import React from 'react';
import { View } from 'react-native';
import { Text } from '../ScaledText';
import { Button } from '../Button';
import { BookableServiceId } from '../../pricing/services';
import { go } from '../../nav';
import { colors, fonts, shadows } from '../../theme';
import { styles } from './styles';
import { useTourTarget } from '../demo/useTourTarget';

type Props = {
  bookable: BookableServiceId | null;
  eligibleForAny: boolean;
  inPlan: boolean;
  changed: boolean;
  price: number;
  barH: number;
  commit: (kind: 'add' | 'update' | 'remove') => void;
  /** false for household members: the bar says who to ask instead */
  canEdit?: boolean;
  ownerHint?: string;
  onBlocked?: () => void;
};

/** Sticky bottom bar: add / update / remove for bookable services, care links for farewell. */
export function ServiceActionBar({ bookable, eligibleForAny, inPlan, changed, price, barH, commit, canEdit = true, ownerHint, onBlocked }: Props) {
  const tourTarget = useTourTarget('add-to-plan');
  return (
    <View {...tourTarget} style={[styles.bar, shadows.bar, { height: barH }]}>
      {!bookable ? (
        <View style={{ flex: 1, gap: 8 }}>
          <Button label="Talk to your Care Coordinator" variant="dark" height={48} fontSize={15} onPress={() => go('/chat')} />
          <Button label="Learn about farewell care" variant="outline" height={48} fontSize={15} onPress={() => go('/pets/pepper/farewell')} />
        </View>
      ) : !canEdit ? (
        <View style={{ flex: 1, gap: 6 }}>
          <Button label={inPlan ? 'In your plan · ask to change' : 'Ask to add this'} variant="dark" height={48} fontSize={15} onPress={onBlocked} />
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, textAlign: 'center', color: colors.goldDark }}>{ownerHint}</Text>
        </View>
      ) : !eligibleForAny ? (
        <Button label="Not available for your pets" disabled variant="dark" flex height={52} fontSize={16} />
      ) : (
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          {inPlan && !changed ? (
            <>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>In your plan</Text>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>${price}/mo</Text>
              </View>
              <Button label="Remove" variant="outline" height={52} fontSize={16} onPress={() => commit('remove')} />
            </>
          ) : (
            <>
              {inPlan ? <Button label="Remove" variant="ghost" height={52} fontSize={15} onPress={() => commit('remove')} /> : null}
              <Button
                label={`${inPlan ? 'Update plan' : 'Add to plan'} · $${price}/mo`}
                flex
                height={52}
                fontSize={16}
                accessibilityLabel={`${inPlan ? 'Update plan' : 'Add to plan'}, ${price} dollars per month, demonstration pricing`}
                onPress={() => commit(inPlan ? 'update' : 'add')}
              />
            </>
          )}
        </View>
      )}
    </View>
  );
}
