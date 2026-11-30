import React, { useState } from 'react';
import { ScreenSkeleton } from '../src/components/ScreenSkeleton';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from '../src/components/motion/AnimatedPressable';
import { Text } from '../src/components/ScaledText';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { BackButton } from '../src/components/BackButton';
import { BottomSheet } from '../src/components/BottomSheet';
import { Button } from '../src/components/Button';
import { Switch } from '../src/components/Switch';
import { api } from '../src/data/api';
import { petImages } from '../src/data/images';
import { useApi } from '../src/data/useApi';
import { openEmergency } from '../src/data/ui';
import { go, useTopPad } from '../src/nav';
import { colors, fonts, radius, type } from '../src/theme';
import { useReduceMotion } from '../src/theme/useReduceMotion';

const N = 17;
const CELL = 9;

/** Finder squares in three corners, pseudo-random fill elsewhere (a decorative demo code, not scannable). */
function demoCell(r: number, c: number): boolean {
  const inBox = (r0: number, c0: number) => r >= r0 && r < r0 + 5 && c >= c0 && c < c0 + 5;
  const ring = (r0: number, c0: number) => inBox(r0, c0) && !(r > r0 && r < r0 + 4 && c > c0 && c < c0 + 4);
  const core = (r0: number, c0: number) => r === r0 + 2 && c === c0 + 2;
  for (const [r0, c0] of [[0, 0], [0, N - 5], [N - 5, 0]]) {
    if (inBox(r0, c0)) return ring(r0, c0) || core(r0, c0);
  }
  return (r * 7 + c * 13 + r * c) % 5 < 2;
}

export default function HealthWallet() {
  const top = useTopPad();
  const reduce = useReduceMotion();
  const data = useApi(() => api.getHealthWallet(), []);
  const [on, setOn] = useState<Record<string, boolean>>({ heart: true, flea: true });
  const [share, setShare] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  if (!data) return <ScreenSkeleton variant="detail" />;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingTop: top, paddingHorizontal: 20, paddingBottom: 40, gap: 16 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton label="Back to Home" fallback="/" />
          <Text accessibilityRole="header" style={[type.h1, { flex: 1 }]}>Health wallet</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Emergency help" onPress={openEmergency} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.pinkTint, justifyContent: 'center' }}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.coralPressed }}>Emergency</Text>
          </Pressable>
        </View>

        <Animated.View entering={reduce ? undefined : FadeInDown.duration(700)} style={styles.card}>
          <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Image source={petImages[data.petImage]} style={{ width: 56, height: 56, borderRadius: 18 }} accessibilityLabel={data.petName} />
            <View style={{ gap: 2 }}>
              <Text style={{ fontFamily: fonts.heading, fontSize: 18, color: '#fff' }}>{data.petName}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.textOnDark2 }}>{data.subtitle}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {data.stats.map(([v, l]) => (
              <View key={l} style={styles.stat}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 18, color: '#fff' }}>{v}</Text>
                <Text style={{ fontFamily: fonts.bodyBold, fontSize: 11, color: colors.textOnDark2 }}>{l}</Text>
              </View>
            ))}
          </View>
          <Button label="Share vaccine proof" variant="light" height={48} fontSize={15} style={{ borderWidth: 0 }} onPress={() => setShare(true)} />
        </Animated.View>

        <Text style={styles.h2}>Vaccines</Text>
        {data.vaccines.map((v, i) => (
          <Animated.View key={v.name} entering={reduce ? undefined : FadeInDown.duration(500).delay(200 + i * 80)} style={styles.row}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{v.name}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{v.note}</Text>
            </View>
            <View style={{ borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: v.ok ? colors.sageLight : colors.goldTint }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: v.ok ? colors.sageDark : colors.goldDark }}>{v.status}</Text>
            </View>
          </Animated.View>
        ))}

        <Text style={styles.h2}>Medicine reminders</Text>
        {data.meds.map((m) => (
          <View key={m.id} style={styles.row}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{m.name}</Text>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{m.note}</Text>
            </View>
            <Switch value={on[m.id]} onValueChange={(v) => setOn({ ...on, [m.id]: v })} accessibilityLabel={m.aria} />
          </View>
        ))}

        <Text style={styles.h2}>Records</Text>
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, paddingHorizontal: 16, paddingVertical: 4 }}>
          {data.records.map((r, i) => (
            <View key={r.title} style={[{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, gap: 8 }, i === 0 ? { borderBottomWidth: 1, borderBottomColor: colors.border } : null]}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.charcoal }}>{r.title}</Text>
                <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>{r.note}</Text>
              </View>
              <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.text3 }}>PDF</Text>
            </View>
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={() => setNote('Uploads arrive with the live app. Nothing was saved.')} style={styles.upload}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.text2 }}>Upload a record</Text>
        </Pressable>
        {note ? <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.bodyBold, fontSize: 12, color: colors.text3 }}>{note}</Text> : null}
        <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, lineHeight: 18, color: colors.text3 }}>
          Clinical records come from independent licensed veterinarians. Questions about Bella’s health? Message your Care Coordinator.
        </Text>
        <Button label="Message your Care Coordinator" variant="outline" height={48} fontSize={14} onPress={() => go('/chat')} />
      </ScrollView>

      <BottomSheet visible={share} onClose={() => setShare(false)} title="Bella’s vaccine proof">
        <View style={{ alignItems: 'center', gap: 14 }}>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text3, textAlign: 'center' }}>For daycare, boarding or a groomer. The link works for 7 days.</Text>
          <View style={{ backgroundColor: colors.card, borderRadius: 20, padding: 16 }} accessible accessibilityRole="image" accessibilityLabel="Demo share code, not scannable">
            {Array.from({ length: N }, (_, r) => (
              <View key={r} style={{ flexDirection: 'row' }}>
                {Array.from({ length: N }, (_, c) => (
                  <Animated.View
                    key={c}
                    entering={reduce ? undefined : ZoomIn.duration(350).delay((r + c) * 15)}
                    style={{ width: CELL, height: CELL, margin: 0.5, borderRadius: 2, backgroundColor: demoCell(r, c) ? colors.charcoal : 'transparent' }}
                  />
                ))}
              </View>
            ))}
          </View>
          <Button label="Copy share link" height={52} fontSize={15} style={{ alignSelf: 'stretch' }} onPress={() => setNote('Demo only: no real link was created.')} />
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 12, color: colors.text3 }}>Demo code, not a working link</Text>
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  card: { backgroundColor: colors.inverse, borderRadius: 26, padding: 20, gap: 16 },
  stat: { flex: 1, backgroundColor: 'rgba(255,255,255,.08)', borderRadius: 14, padding: 10, gap: 2 },
  h2: { fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal, marginTop: 6 },
  row: { backgroundColor: colors.card, borderRadius: radius.lg, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  upload: { minHeight: 48, borderRadius: 999, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
});
