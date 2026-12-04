import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import { Image } from 'expo-image';
import { BottomSheet } from '../BottomSheet';
import { Button } from '../Button';
import { Illustration, IllustrationName } from '../illustrations';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { PawIcon } from '../Icons';
import { Text } from '../ScaledText';
import { Spot, SpotInfo, SPOT_LABEL, spotsFor, shieldFill, vaccineStamps, StampTone } from '../../data/bodyMap';
import { petImages } from '../../data/images';
import { useRecords } from '../../data/petRecords';
import type { Pet } from '../../data/types';
import { useT } from '../../data/i18n';
import { go } from '../../nav';
import { colors, fonts } from '../../theme';
import { useReduceMotion } from '../../theme/useReduceMotion';

const DOT: Record<SpotInfo['status'], { bg: string; ring: string; label: string }> = {
  ok: { bg: colors.leaf, ring: colors.leafLip, label: 'checked' },
  watch: { bg: colors.sunny, ring: colors.sunnyLip, label: 'you logged something' },
  none: { bg: colors.borderStrong, ring: colors.text3, label: 'no record yet' },
};
/** Where each spot sits on the photo, as a share of its width and height. The photos are different shots, so this is a guide, not anatomy. */
const POS: Record<Spot, { x: number; y: number }> = {
  ears: { x: 0.24, y: 0.2 }, eyes: { x: 0.5, y: 0.34 }, teeth: { x: 0.72, y: 0.5 }, paws: { x: 0.34, y: 0.86 }, coat: { x: 0.14, y: 0.58 }, weight: { x: 0.84, y: 0.8 },
};
const ART: Partial<Record<Spot, IllustrationName>> = { ears: 'ear', teeth: 'tooth', coat: 'brush', weight: 'scale' };
const SIZE = 264;

function SpotIcon({ spot }: { spot: Spot }) {
  const art = ART[spot];
  if (art) return <Illustration name={art} size={26} />;
  if (spot === 'paws') return <PawIcon size={22} color={colors.charcoal} />;
  return (
    <Svg width={26} height={26} viewBox="0 0 24 24">
      <Ellipse cx={12} cy={12} rx={10} ry={6.5} fill={'#FFFFFF'} stroke={colors.charcoal} strokeWidth={1.8} />
      <Ellipse cx={12} cy={12} rx={3.6} ry={3.6} fill={colors.sky} /><Ellipse cx={12} cy={12} rx={1.5} ry={1.5} fill={colors.charcoal} />
    </Svg>
  );
}

/** The pet photo with six tappable spots. Each opens a small sheet: what is on record, and one way forward. */
export function BodyMap({ pet, onWeight, onLog }: { pet: Pick<Pet, 'id' | 'name' | 'image'>; onWeight: () => void; onLog: () => void }) {
  useRecords();
  const t = useT();
  const [open, setOpen] = useState<SpotInfo | null>(null);
  const infos = spotsFor(pet.id);
  const cur = open ? infos.find((i) => i.spot === open.spot) ?? open : null;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={styles.photo}>
        <Image source={petImages[pet.image]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`${pet.name}, tap a spot`} />
        {infos.map((i) => (
          <Pressable
            key={i.spot}
            accessibilityRole="button"
            accessibilityLabel={`${t(SPOT_LABEL[i.spot])}, ${DOT[i.status].label}`}
            onPress={() => setOpen(i)}
            style={[styles.spot, { left: POS[i.spot].x * SIZE - 24, top: POS[i.spot].y * SIZE - 24 }]}
          >
            <View style={styles.spotFace}><SpotIcon spot={i.spot} /></View>
            <View style={[styles.dot, { backgroundColor: DOT[i.status].bg, borderColor: colors.card }]} />
            <Text style={styles.spotLabel}>{t(SPOT_LABEL[i.spot])}</Text>
          </Pressable>
        ))}
      </View>
      <BottomSheet visible={!!cur} onClose={() => setOpen(null)} title={cur ? t(SPOT_LABEL[cur.spot]) : ''}>
        {cur ? (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={[styles.bigDot, { backgroundColor: DOT[cur.status].bg }]} />
              <Text style={{ flex: 1, fontFamily: fonts.bodyBold, fontSize: 16, color: colors.charcoal }}>{cur.line}</Text>
            </View>
            {cur.status === 'watch' ? <Button label={t('Message the care team')} height={52} fontSize={16} onPress={() => { setOpen(null); go('/chat'); }} /> : null}
            {cur.spot === 'weight' ? <Button label={t('Weigh now')} variant="green" height={52} fontSize={16} onPress={() => { setOpen(null); onWeight(); }} /> : <Button label={t('Log a symptom')} variant="outline" height={52} fontSize={16} onPress={() => { setOpen(null); onLog(); }} />}
            <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 }}>{t('Demo records. Not medical advice.')}</Text>
          </>
        ) : null}
      </BottomSheet>
    </View>
  );
}

const STAMP: Record<StampTone, { bg: string; ring: string; ink: string }> = {
  green: { bg: colors.leafTint, ring: colors.leaf, ink: colors.leafInk },
  gold: { bg: colors.sunnyTint, ring: colors.sunny, ink: colors.sunnyInk },
  grey: { bg: colors.surface, ring: colors.borderStrong, ink: colors.text3 },
};
const STAMP_WORD: Record<StampTone, string> = { green: 'up to date', gold: 'due soon', grey: 'not current' };

/** One round stamp per vaccine: green up to date, gold due soon, grey otherwise. */
export function VaccineStamps({ petId, onOpen }: { petId: string; onOpen: () => void }) {
  useRecords();
  const stamps = vaccineStamps(petId);
  if (!stamps.length) return null;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {stamps.map((s) => (
        <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.name}, ${STAMP_WORD[s.tone]}`} onPress={onOpen} style={{ width: 76, alignItems: 'center', gap: 4, minHeight: 44 }}>
          <View style={[styles.stamp, { backgroundColor: STAMP[s.tone].bg, borderColor: STAMP[s.tone].ring, borderStyle: s.tone === 'grey' ? 'dashed' : 'solid' }]}>
            <Illustration name="syringe" size={34} />
          </View>
          <Text numberOfLines={1} style={{ fontFamily: fonts.bodyXBold, fontSize: 12, color: STAMP[s.tone].ink }}>{s.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const SHIELD = 'M32 4l22 8v18c0 14-9 25-22 30C19 55 10 44 10 30V12z';
/** The health shield fills from the bottom as more records are up to date. */
export function HealthShield({ petId, size = 132 }: { petId: string; size?: number }) {
  useRecords();
  const reduce = useReduceMotion();
  const { ok, total, fill } = shieldFill(petId);
  const level = useSharedValue(reduce ? fill : 0);
  useEffect(() => { level.value = reduce ? fill : withTiming(fill, { duration: 900 }); }, [fill, reduce, level]);
  const props = useAnimatedProps(() => ({ y: 60 - level.value * 56, height: level.value * 56 + 4 }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Health shield, ${ok} of ${total} records up to date`} style={{ alignItems: 'center', justifyContent: 'center', width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs><ClipPath id="shield"><Path d={SHIELD} /></ClipPath></Defs>
        <Path d={SHIELD} fill={colors.leafTint} stroke={colors.leaf} strokeWidth={3} strokeLinejoin="round" />
        <G clipPath="url(#shield)"><AnimatedRect x={0} width={64} fill={colors.leaf} animatedProps={props} /></G>
      </Svg>
      <Text style={{ position: 'absolute', top: size * 0.3, fontFamily: fonts.heading, fontSize: size * 0.2, color: fill > 0.6 ? colors.onFill : colors.leafInk }}>{ok}/{total}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { width: SIZE, height: SIZE, borderRadius: 40, overflow: 'hidden', backgroundColor: colors.surface },
  spot: { position: 'absolute', width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  spotFace: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.overlay, alignItems: 'center', justifyContent: 'center' },
  spotLabel: { position: 'absolute', top: 42, minWidth: 56, textAlign: 'center', fontFamily: fonts.bodyXBold, fontSize: 12, color: colors.charcoal, backgroundColor: colors.overlay, borderRadius: 8, paddingHorizontal: 4, overflow: 'hidden' },
  dot: { position: 'absolute', right: 2, top: 2, width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  bigDot: { width: 22, height: 22, borderRadius: 11 },
  stamp: { width: 60, height: 60, borderRadius: 30, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
});
