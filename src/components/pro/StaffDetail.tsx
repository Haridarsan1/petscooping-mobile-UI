import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { BackButton } from '../BackButton';
import { Text } from '../ScaledText';
import { petImages } from '../../data/images';
import type { Pet } from '../../data/types';
import { useTopPad } from '../../nav';
import { colors, fonts, radius, type, cardEdge } from '../../theme';

/** Shared frame for the trainer session and vet visit screens. */
export function StaffDetail({ title, who, image, meta, children }: { title: string; who: string; image?: Pet['image']; meta: string; children: React.ReactNode }) {
  const top = useTopPad();
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 16, paddingBottom: 40, gap: 14 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to today" fallback="/pro" />
          <Text accessibilityRole="header" style={[type.h1, { fontSize: 20, flex: 1 }]}>{title}</Text>
        </View>
        <View style={styles.card}>
          {image ? <Image source={petImages[image]} style={styles.thumb} accessibilityLabel="" /> : <View style={[styles.thumb, { backgroundColor: colors.surface }]} />}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{who}</Text>
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{meta}</Text>
          </View>
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

export const detailStyles = StyleSheet.create({
  box: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, gap: 10, ...cardEdge },
  h: { fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal },
  muted: { fontFamily: fonts.bodyMedium, fontSize: 13, lineHeight: 19, color: colors.text3 },
  input: { minHeight: 92, borderRadius: 14, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.card, paddingHorizontal: 14, paddingVertical: 12, fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.charcoal, textAlignVertical: 'top' },
  ok: { backgroundColor: colors.sageLight, borderRadius: radius.lg, padding: 12 },
});

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.surface },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, ...cardEdge },
  thumb: { width: 52, height: 52, borderRadius: 16 },
});
