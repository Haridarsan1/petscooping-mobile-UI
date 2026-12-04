import React, { useState } from 'react';
import { View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { ChevronRight } from '../Icons';
import { ReferralField } from './ReferralField';
import { StoreCardSheet } from './StoreCard';
import { Perk, perksFor, usePartners } from '../../data/partners';
import type { HouseholdKey } from '../../data/households';
import { colors, fonts, radius } from '../../theme';

/** Account: every perk with its store card, and a field to add a partner code to this household. */
export function PerksList({ household, who }: { household: HouseholdKey; who: string }) {
  const { referrals } = usePartners();
  const [open, setOpen] = useState<Perk | null>(null);
  const perks = perksFor(household, referrals);
  return (
    <View style={{ gap: 10 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>Perks</Text>
      <View style={{ backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
        {perks.map((p, i) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.text}. Show store card`} onPress={() => setOpen(p)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: colors.border }}>
            <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.charcoal }}>{p.text}</Text>
            <ChevronRight size={18} color={colors.text3} />
          </Pressable>
        ))}
      </View>
      <View style={{ backgroundColor: colors.card, borderRadius: radius.xl, borderWidth: 1, borderColor: colors.border, padding: 14 }}>
        <ReferralField household={household} />
      </View>
      <StoreCardSheet perk={open} household={household} who={who} onClose={() => setOpen(null)} />
    </View>
  );
}
