import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { programsFor, usePrograms } from '../../data/programs';
import { BOOK_TILES, BookTile, serviceForTile, tileLine, usd } from '../../data/booking';
import { serviceImages } from '../../data/images';
import type { HouseholdKey } from '../../data/households';
import { usePlan } from '../../data/planStore';
import { useSchedule } from '../../data/schedule';
import type { Pet } from '../../data/types';
import { go } from '../../nav';
import { colors, fonts, radius } from '../../theme';

const PHOTO = (tile: BookTile, species: 'dog' | 'cat') =>
  tile === 'scoop' ? (species === 'dog' ? serviceImages.yardAfter : serviceImages.litter)
  : tile === 'groom' ? (species === 'dog' ? serviceImages.groomDog : serviceImages.groomCat)
  : tile === 'vet' ? serviceImages.vet : serviceImages.trainDog;

/** Four big service tiles. Each says what the plan still includes this month, or a "from" price (demo). */
export function ServiceTiles({ pet, pets, household }: { pet: Pet; pets: Pet[]; household: HouseholdKey }) {
  const [plan] = usePlan();
  useSchedule();
  usePrograms();
  const counts = { dogs: pets.filter((p) => p.species === 'dog').length, cats: pets.filter((p) => p.species === 'cat').length };
  return (
    <View accessibilityRole="menu" style={s.grid}>
      {BOOK_TILES.map((t) => {
        const service = serviceForTile(t.id, pet.species);
        let line = tileLine(t.id, service, plan, household, counts);
        const progs = t.id === 'train' ? programsFor('train') : [];
        if (progs.length && line.startsWith('from')) line = `Programs from ${usd(Math.min(...progs.map((g) => g.price)))} · demo`;
        const off = !service;
        return (
          <Pressable
            key={t.id}
            accessibilityRole="button"
            accessibilityState={{ disabled: off }}
            accessibilityLabel={`${t.label}. ${line}`}
            onPress={() => (off ? undefined : go(t.id === 'train' ? `/book/programs?service=train&pet=${pet.id}` : `/book/slot?service=${t.id}&pet=${pet.id}`))}
            style={[s.tile, off ? { opacity: 0.6 } : null]}
          >
            <Image source={PHOTO(t.id, pet.species)} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
            <LinearGradient colors={['transparent', colors.scrim]} style={StyleSheet.absoluteFill} start={{ x: 0.5, y: 0.25 }} end={{ x: 0.5, y: 1 }} />
            <View style={s.text}>
              <Text style={s.label}>{t.label}</Text>
              <Text style={s.line} numberOfLines={2}>{line}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', flexGrow: 1, height: 136, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, justifyContent: 'flex-end' },
  text: { padding: 12, gap: 1 },
  label: { fontFamily: fonts.heading, fontSize: 18, color: colors.onFill },
  line: { fontFamily: fonts.bodyXBold, fontSize: 13, lineHeight: 17, color: colors.onFill },
});
