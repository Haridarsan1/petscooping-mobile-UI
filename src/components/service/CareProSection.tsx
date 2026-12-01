import React from 'react';
import { View } from 'react-native';
import { Text } from '../ScaledText';
import { Image } from 'expo-image';
import { petImages } from '../../data/images';
import { PetProfile } from '../../data/types';
import { colors, fonts } from '../../theme';
import { styles } from './styles';
import { Badge } from '../Badge';

/** "Your Care Pro will know": temperament chips and notes for each selected pet. */
export function CareProSection({ profiles }: { profiles: (PetProfile | null)[] | undefined }) {
  return (
    <View style={{ gap: 12 }}>
      <Text accessibilityRole="header" style={styles.h2}>Your Care Pro will know</Text>
      <View style={[styles.card, { gap: 12 }]}>
        {(profiles ?? []).map((pf) =>
          pf ? (
            <View key={pf.pet.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Image source={petImages[pf.pet.image]} style={{ width: 32, height: 32, borderRadius: 16 }} accessibilityLabel="" />
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 15, color: colors.charcoal }}>{pf.pet.name}</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {pf.temperament.map((t) => (
                  <Badge key={t.label} label={t.label} tone={t.tone === 'gold' ? 'gold' : 'sage'} />
                ))}
              </View>
              <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>{pf.careNotes}</Text>
            </View>
          ) : null,
        )}
        <Text style={styles.caption}>Pet notes and temperament are shown to your Care Pro before every visit.</Text>
      </View>
    </View>
  );
}
