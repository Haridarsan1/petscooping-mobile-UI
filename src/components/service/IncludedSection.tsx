import React from 'react';
import { View } from 'react-native';
import { Text } from '../ScaledText';
import { CheckIcon } from '../Icons';
import { ServiceContent } from '../../data/servicesContent';
import { colors, fonts } from '../../theme';
import { styles } from './styles';

/** "Included" and "Not included" lists. */
export function IncludedSection({ svc, calm, cardBg }: { svc: ServiceContent; calm: boolean; cardBg: string }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={styles.h2}>{calm ? 'What we do for you' : 'Included'}</Text>
      <View style={[styles.card, { backgroundColor: cardBg, gap: 10 }]}>
        {svc.included.map((t) => (
          <View key={t} style={styles.li}>
            <View style={[styles.liDot, { backgroundColor: colors.sageLight }]}><CheckIcon size={12} color={colors.sageDark} strokeWidth={3.2} /></View>
            <Text style={styles.liTxt}>{t}</Text>
          </View>
        ))}
      </View>
      {svc.notIncluded.length ? (
        <>
          <Text accessibilityRole="header" style={styles.h2}>Not included</Text>
          <View style={[styles.card, { gap: 10 }]}>
            {svc.notIncluded.map((t) => (
              <View key={t} style={styles.li}>
                <View style={[styles.liDot, { backgroundColor: colors.surface }]}><Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text3, lineHeight: 15 }}>–</Text></View>
                <Text style={[styles.liTxt, { color: colors.text2 }]}>{t}</Text>
              </View>
            ))}
            <Text style={styles.caption}>Final scope is set in the service agreement.</Text>
          </View>
        </>
      ) : null}
    </View>
  );
}
