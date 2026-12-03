import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { BottomSheet } from './BottomSheet';
import { Button } from './Button';
import { ChevronDown } from './Icons';
import { api } from '../data/api';
import { petImages } from '../data/images';
import { useT } from '../data/i18n';
import { pickPet, selectPet, useSelectedPetStore } from '../data/selectedPet';
import { useCan, useHouseholdId } from '../data/session';
import { useApi } from '../data/useApi';
import type { Household, Pet } from '../data/types';
import { go } from '../nav';
import { colors, fonts } from '../theme';

/** The household's pets and the one currently shown. `pet` is undefined until the household has loaded. */
export function useCurrentPet(): { pet: Pet | undefined; pets: Pet[]; setPetId: (id: string) => void; household: Household | undefined } {
  const household = useApi<Household>(() => api.getHousehold(), []);
  const hh = useHouseholdId();
  useSelectedPetStore();
  const pets = household?.pets ?? [];
  const id = pets.length ? pickPet(pets.map((p) => p.id), hh) : undefined;
  return { pet: pets.find((p) => p.id === id), pets, setPetId: (p) => selectPet(p, hh), household };
}

/**
 * One compact control at the top of Home, Care and Health: the pet's photo, name and a chevron. It opens a sheet to
 * switch pet. With a single pet there is nothing to switch, so it opens that pet's profile instead.
 */
export function PetSwitcher({ pets, current, onPick, dark }: { pets: Pet[]; current: Pet; onPick: (id: string) => void; dark?: boolean }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const canAdd = useCan('pets.add');
  const many = pets.length > 1;
  const ink = dark ? colors.onFill : colors.charcoal;
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={many ? `${t('Pet')}: ${current.name}. ${t('Switch pet')}` : `${current.name}. ${t('Open profile')}`}
        accessibilityState={many ? { expanded: open } : undefined}
        onPress={() => (many ? setOpen(true) : go(`/pets/${current.id}`))}
        style={styles.btn}
      >
        <Image source={petImages[current.image]} style={styles.avatar} accessibilityLabel="" />
        <Text numberOfLines={1} style={[styles.name, { color: ink }]}>{current.name}</Text>
        {many ? <ChevronDown size={16} color={ink} /> : null}
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={t('Switch pet')}>
        {pets.map((p) => (
          <Pressable key={p.id} accessibilityRole="button" accessibilityState={{ selected: p.id === current.id }} accessibilityLabel={`${p.name}, ${p.breed}`} onPress={() => { onPick(p.id); setOpen(false); }} style={[styles.row, p.id === current.id ? styles.rowOn : null]}>
            <Image source={petImages[p.image]} style={styles.rowImg} accessibilityLabel="" />
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName}>{p.name}</Text>
              <Text style={styles.rowSub}>{p.breed}</Text>
            </View>
            {p.id === current.id ? <Text style={styles.tick}>✓</Text> : null}
          </Pressable>
        ))}
        {canAdd ? <Button label={t('Add pet')} variant="outline" height={48} fontSize={15} onPress={() => { setOpen(false); go('/pets/new'); }} /> : null}
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  btn: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingRight: 8, alignSelf: 'flex-start', maxWidth: 220 },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  name: { fontFamily: fonts.headingBold, fontSize: 17, flexShrink: 1 },
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, borderWidth: 2, borderColor: 'transparent' },
  rowOn: { backgroundColor: colors.card, borderColor: colors.charcoal },
  rowImg: { width: 44, height: 44, borderRadius: 22 },
  rowName: { fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal },
  rowSub: { fontFamily: fonts.bodyMedium, fontSize: 13, color: colors.text3 },
  tick: { fontFamily: fonts.bodyXBold, fontSize: 18, color: colors.sageDark },
});
