import React from 'react';
import { colors } from '../../theme';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ScaledText';
import Animated from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { speciesLabel } from '../ServiceCard';
import { serviceImages } from '../../data/images';
import { ServiceContent } from '../../data/servicesContent';
import { fromPrice, BookableServiceId } from '../../pricing/services';
import { styles } from './styles';

type AStyle = React.ComponentProps<typeof Animated.View>['style'];

/** Parallax photo with species and "from" price badges. */
export function ServiceHero({ svc, bookable, calm, imgStyle }: { svc: ServiceContent; bookable: BookableServiceId | null; calm: boolean; imgStyle: AStyle }) {
  return (
    <View style={styles.hero}>
      <Animated.View style={[StyleSheet.absoluteFill, imgStyle]}>
        <Image source={serviceImages[svc.hero]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={svc.heroAlt} />
      </Animated.View>
      <LinearGradient colors={['rgba(35,35,38,.25)', 'rgba(35,35,38,0)', 'rgba(35,35,38,.5)']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      {calm ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(243,239,233,.35)' }]} /> : null}
      <View style={styles.heroFoot}>
        <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
          {speciesLabel(svc).map((t) => (
            <View key={t} style={styles.badge}><Text style={styles.badgeTxt}>{t}</Text></View>
          ))}
        </View>
        {bookable ? (
          <View style={[styles.badge, { backgroundColor: colors.card }]}>
            <Text style={styles.badgeTxt}>from ${fromPrice(bookable)}/mo</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}
