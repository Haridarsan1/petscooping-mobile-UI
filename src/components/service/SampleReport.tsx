import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckIcon } from '../Icons';
import { ServiceContent } from '../../data/servicesContent';
import { colors, fonts, shadows } from '../../theme';
import { styles } from './styles';

/** Sample visit report (or sample health-wallet update for vet care). */
export function SampleReport({ svc, isVet }: { svc: ServiceContent; isVet: boolean }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={styles.h2}>{isVet ? 'Sample records update' : 'Sample visit report'}</Text>
      <View style={[styles.card, shadows.chip, { gap: 12 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ gap: 2 }}>
            <Text style={styles.eyebrow}>{isVet ? 'Health wallet' : 'Report card'}</Text>
            <Text style={{ fontFamily: fonts.heading, fontSize: 17, color: colors.charcoal }}>{svc.name}</Text>
          </View>
          <View style={{ backgroundColor: colors.goldTint, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 11.5, color: colors.goldDark }}>Sample</Text>
          </View>
        </View>
        <View style={{ height: 110, borderRadius: 16, overflow: 'hidden' }} accessible accessibilityLabel="Sample photo placeholder">
          <LinearGradient colors={['#B9CDBB', colors.sage]} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={{ flex: 1, justifyContent: 'flex-end', padding: 12 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>{isVet ? 'Exam notes (sample)' : 'Photo · after (sample)'}</Text>
          </View>
        </View>
        {svc.sampleReport.map((l) => (
          <View key={l} style={styles.li}>
            <View style={[styles.liDot, { backgroundColor: colors.sageLight }]}><CheckIcon size={12} color={colors.sageDark} strokeWidth={3.2} /></View>
            <Text style={styles.liTxt}>{l}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
