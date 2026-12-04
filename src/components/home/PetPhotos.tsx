import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { petImages } from '../../data/images';
import type { Pet } from '../../data/types';
import { colors, fonts } from '../../theme';
import { accentHue } from '../../theme/serviceColors';
import { farewellStore } from '../../data/appState';

/** Pet switcher as photos: one round photo per pet, the chosen one ringed and named. */
export function PetPhotos({ pets, current, onPick }: { pets: Pet[]; current: Pet; onPick: (id: string) => void }) {
  const quietPets = farewellStore.use().pets;
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Pets" style={s.row}>
      {pets.map((p) => {
        const on = p.id === current.id;
        const hue = accentHue(p.accent, !!quietPets[p.id]);
        return (
          <Pressable key={p.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={p.name} onPress={() => onPick(p.id)} style={s.item}>
            <View style={[s.ring, { borderColor: on ? hue.fill : 'transparent' }]}>
              <Image source={petImages[p.image]} style={s.img} accessibilityLabel="" />
            </View>
            <Text numberOfLines={1} style={[s.name, { color: on ? hue.ink : colors.text3, fontFamily: on ? fonts.bodyXBold : fonts.bodyBold }]}>{p.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  item: { minWidth: 56, minHeight: 44, alignItems: 'center', gap: 4 },
  ring: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, padding: 2 },
  img: { width: '100%', height: '100%', borderRadius: 24 },
  name: { fontSize: 13, maxWidth: 72 },
});
