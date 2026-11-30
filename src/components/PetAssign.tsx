import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedPressable as Pressable } from './motion/AnimatedPressable';
import { Text } from './ScaledText';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { CheckIcon } from './Icons';
import { petImages } from '../data/images';
import type { Pet } from '../data/types';
import { colors, fonts } from '../theme';

type Props = {
  /** pets that are eligible for the service */
  pets: Pet[];
  excluded: string[];
  onToggle: (pet: Pet) => void;
  serviceName: string;
};

/** Pet avatar toggles: which eligible pets use a service. Each is a switch with a 52 px touch target. */
export function PetAssign({ pets, excluded, onToggle, serviceName }: Props) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {pets.map((p) => {
        const on = !excluded.includes(p.id);
        return (
          <Pressable
            key={p.id}
            accessibilityRole="switch"
            accessibilityLabel={`${p.name} for ${serviceName}`}
            accessibilityState={{ checked: on }}
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              onToggle(p);
            }}
            style={[styles.pet, { borderColor: on ? colors.charcoal : colors.border, opacity: on ? 1 : 0.55 }]}
          >
            <Image source={petImages[p.image]} style={{ width: 32, height: 32, borderRadius: 16 }} accessibilityLabel="" />
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal }}>{p.name}</Text>
            <View style={[styles.check, { backgroundColor: on ? colors.inverse : colors.surface }]}>{on ? <CheckIcon size={10} color="#fff" strokeWidth={3.4} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pet: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6, paddingLeft: 8, paddingRight: 10, borderRadius: 999, borderWidth: 1.5, backgroundColor: colors.card },
  check: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
