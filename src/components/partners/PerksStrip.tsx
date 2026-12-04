import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { StoreCardSheet } from './StoreCard';
import { Perk, perksFor, usePartners } from '../../data/partners';
import type { HouseholdKey } from '../../data/households';
import { colors, fonts, radius } from '../../theme';

const TONE = { shop: colors.sunnyTint, shelter: colors.leafTint, apartment: colors.skyTint, realtor: colors.purpleTint } as const;

/** Home: member perks from partner shops and your own partner. Tap one for the store card. Hidden in farewell quiet mode by Home. */
export function PerksStrip({ household, who }: { household: HouseholdKey; who: string }) {
  const { referrals } = usePartners();
  const [open, setOpen] = useState<Perk | null>(null);
  const perks = perksFor(household, referrals);
  if (!perks.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ marginHorizontal: 20, fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.charcoal }}>Perks</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
        {perks.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.text}. Show store card`} onPress={() => setOpen(p)} style={{ width: 232, minHeight: 112, backgroundColor: TONE[p.partner.kind], borderRadius: radius.xl, padding: 14, gap: 6, justifyContent: 'space-between' }}>
            <Text numberOfLines={4} style={{ fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 19, color: colors.charcoal }}>{p.text}</Text>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coralPressed }}>Show store card</Text>
          </Pressable>
        ))}
      </ScrollView>
      <StoreCardSheet perk={open} household={household} who={who} onClose={() => setOpen(null)} />
    </View>
  );
}
