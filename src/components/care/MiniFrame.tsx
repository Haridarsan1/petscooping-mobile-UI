import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { BackButton } from '../BackButton';
import { PawBurst } from '../PawBurst';
import { Pip } from '../pip/Pip';
import { Text } from '../ScaledText';
import { SuccessCheck } from '../motion/SuccessCheck';
import { petImages } from '../../data/images';
import { playSfx } from '../../data/sound';
import type { Pet } from '../../data/types';
import { back, useTopPad } from '../../nav';
import { useT } from '../../data/i18n';
import { colors, fonts, type } from '../../theme';
import { haptic } from '../../theme/motion';

export type GameProps = { pet: Pick<Pet, 'id' | 'name' | 'image'>; onDone: (detail?: number) => void; reduce: boolean };

/**
 * One task per screen: a close button, the pet, one big word, the game, and a short celebration when it is done.
 * Tapping, dragging or swiping is the whole interaction. `finished` flips on the first call to `finish()`.
 */
export function MiniFrame({ title, tone = colors.leafTint, pet, hint, children, finished, doneLabel = 'Done!', photo, scroll }: {
  scroll?: boolean; photo?: number; title: string; tone?: string; pet: Pick<Pet, 'id' | 'name' | 'image'>; hint?: string; children: React.ReactNode; finished: boolean; doneLabel?: string;
}) {
  const top = useTopPad();
  const t = useT();
  const short = useWindowDimensions().height < 700;
  useEffect(() => {
    if (!finished) return;
    haptic.success();
    playSfx('correct');
    const t = setTimeout(() => back('/'), 1400);
    return () => clearTimeout(t);
  }, [finished]);
  return (
    <View style={[styles.root, { backgroundColor: tone }]}>
      <View style={[styles.top, { top }]}>
        <BackButton variant="close" fallback="/" />
        <Image source={petImages[pet.image]} style={styles.avatar} contentFit="cover" accessibilityLabel={pet.name} />
      </View>
      <View style={[styles.body, { paddingTop: top + 64 }]}>
        <Text accessibilityRole="header" style={[type.h1, { textAlign: 'center' }]}>{t(title)}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        {photo && !short ? <Image source={photo} style={styles.photo} contentFit="cover" accessibilityLabel="" /> : null}
        {scroll ? (
          <ScrollView style={styles.stage} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingVertical: 8 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
        ) : <View style={styles.stage}>{children}</View>}
        {short ? null : (
          <View style={{ height: 70, alignItems: 'center', justifyContent: 'flex-end' }}>
            <Pip state={finished ? 'cheer' : 'idle'} size={56} />
          </View>
        )}
      </View>
      {finished ? (
        <Animated.View entering={FadeIn.duration(180)} style={styles.done} accessibilityLiveRegion="polite">
          <Animated.View entering={ZoomIn.springify()}><SuccessCheck size={110} color={colors.leaf} /></Animated.View>
          <Text style={[type.h1, { color: colors.onFill }]}>{t(doneLabel)}</Text>
          <PawBurst active count={14} spread={90} top="42%" />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Runs a log action at most once, however many times a game reports success. `finished` flips on the first run. */
export function useOnce() {
  const ran = useRef(false);
  const [done, setDone] = useState(false);
  return [done, (fn?: () => void) => { if (ran.current) return; ran.current = true; fn?.(); setDone(true); }] as const;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  top: { position: 'absolute', left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', zIndex: 3 },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 2, borderColor: colors.card },
  body: { flex: 1, paddingHorizontal: 24, paddingBottom: 24, alignItems: 'center' },
  hint: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text2, marginTop: 4 },
  photo: { width: 120, height: 120, borderRadius: 60, borderWidth: 4, borderColor: colors.card, marginTop: 14 },
  stage: { flex: 1, width: '100%', alignItems: 'center', justifyContent: 'center' },
  done: { ...StyleSheet.absoluteFill as object, backgroundColor: colors.leaf, alignItems: 'center', justifyContent: 'center', gap: 12, zIndex: 10 },
});
