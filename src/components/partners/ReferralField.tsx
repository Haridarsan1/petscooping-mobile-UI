import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Text } from '../ScaledText';
import { Note } from '../health/kit';
import { QRCode } from './QRCode';
import { PARTNERS, Partner, WELCOME_OFFER, applyCode, holdCode, partnerByCode } from '../../data/partners';
import type { HouseholdKey } from '../../data/households';
import { colors, fonts, radius } from '../../theme';

/**
 * "Have a code? / Scan store QR". A valid code shows the welcome offer and remembers the partner: on the household
 * when one is given (Account), otherwise until the customer signs in (Welcome and sign-up). The camera is simulated:
 * the scan sheet lists the demo QR codes so the presenter can pick one.
 */
export function ReferralField({ household, initial = '' }: { household?: HouseholdKey; initial?: string }) {
  const [code, setCode] = useState(initial);
  const [found, setFound] = useState<Partner | null>(partnerByCode(initial) ?? null);
  const [bad, setBad] = useState(false);
  const [scan, setScan] = useState(false);

  const use = (c: string) => {
    const p = household ? applyCode(c, household) : holdCode(c);
    setFound(p);
    setBad(!p);
    if (p) setCode(p.code);
  };

  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>Have a code?</Text>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <TextInput
          accessibilityLabel="Partner code"
          value={code}
          onChangeText={(t) => { setCode(t); setBad(false); setFound(null); }}
          onSubmitEditing={() => use(code)}
          placeholder="Store or community code"
          placeholderTextColor={colors.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
          style={{ flex: 1, minWidth: 0, minHeight: 48, borderRadius: 14, borderWidth: 1.5, borderColor: bad ? colors.coral : colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, fontFamily: fonts.bodyBold, fontSize: 16, letterSpacing: 1, color: colors.charcoal }}
        />
        <Button label="Apply" variant="dark" height={48} fontSize={15} radius={14} onPress={() => use(code)} />
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Scan store QR" onPress={() => setScan(true)} style={{ minHeight: 44, justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.coralPressed }}>Scan store QR</Text>
      </Pressable>
      {found ? (
        <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: colors.leafTint, borderRadius: radius.lg, padding: 12, gap: 2 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.leafInk }}>{WELCOME_OFFER}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.leafInk }}>Thanks to {found.name}. We will remember who sent you.</Text>
        </View>
      ) : null}
      {bad ? <Text accessibilityRole="alert" style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.coralPressed }}>That code is not one of ours. Try {PARTNERS[0].code}.</Text> : null}

      <BottomSheet visible={scan} onClose={() => setScan(false)} title="Scan store QR" snap="full">
        <View style={{ gap: 10 }}>
          <Note>The camera is simulated in this demo. Pick a store’s QR code to scan it. These are made-up partners.</Note>
          {PARTNERS.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Scan the QR for ${p.name}`} onPress={() => { setScan(false); use(p.code); }} style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 8 }}>
              <QRCode code={p.code} size={52} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{p.name}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{p.code}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
