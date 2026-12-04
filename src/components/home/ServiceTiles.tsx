import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { ServiceIcon } from '../service/ServiceIcon';
import { serviceColor } from '../../theme/serviceColors';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import { usePrograms } from '../../data/programs';
import { BOOK_TILES, BookTile, serviceForTile, tileLine } from '../../data/booking';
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
export function ServiceTiles({ pet, pets, household, quiet = false }: { pet: Pet; pets: Pet[]; household: HouseholdKey; quiet?: boolean }) {
  const [plan] = usePlan();
  useSchedule();
  usePrograms();
  const counts = { dogs: pets.filter((p) => p.species === 'dog').length, cats: pets.filter((p) => p.species === 'cat').length };
  return (
    <View accessibilityRole="menu" style={s.grid}>
      {BOOK_TILES.map((t) => {
        const service = serviceForTile(t.id, pet.species);
        const line = tileLine(t.id, service, plan, household, counts);
        const off = !service;
        const svc = service ?? 'train';
        const hue = serviceColor(svc, quiet);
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
            <View style={s.icon}><ServiceIcon service={svc} size={36} quiet={quiet} /></View>
            <View style={[s.band, { backgroundColor: hue.tint }]}>
              <Text style={[s.label, { color: hue.ink }]}>{t.label}</Text>
              <Text style={[s.line, { color: hue.ink }]} numberOfLines={2}>{line}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  grid: { marginHorizontal: 20, flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '47.5%', flexGrow: 1, height: 150, borderRadius: radius.xl, overflow: 'hidden', backgroundColor: colors.surface, justifyContent: 'flex-end' },
  icon: { position: 'absolute', top: 8, left: 8 },
  band: { paddingHorizontal: 12, paddingVertical: 8, gap: 1 },
  label: { fontFamily: fonts.heading, fontSize: 17 },
  line: { fontFamily: fonts.bodyXBold, fontSize: 13, lineHeight: 17 },
});
