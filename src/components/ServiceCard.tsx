import { useReduceMotion } from '../theme/useReduceMotion';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from './ScaledText';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight, CheckIcon } from './Icons';
import { PressScale } from './PressScale';
import { serviceImages } from '../data/images';
import { availabilityLabel } from '../data/coverage';
import { useT } from '../data/i18n';
import type { ServiceContent } from '../data/servicesContent';
import { chunky, colors, fonts, radius } from '../theme';
import { Badge } from './Badge';

export const speciesLabel = (s: ServiceContent) => [s.speciesNote];

type Props = {
  service: ServiceContent;
  /** monthly "from" price; omitted for non-bookable services */
  from?: number;
  inPlan?: boolean;
  nextVisit?: string;
  /** when set the card is dimmed and this is shown as the reason */
  ineligibleReason?: string | null;
  /** softer note when only some pets are eligible */
  note?: string | null;
  index?: number;
  onPress: () => void;
  /** farewell card uses a muted palette and no price */
  calm?: boolean;
};

/** Photo card used on the Services hub: photo, name, promise, species, "from" price and plan status. */
export function ServiceCard({ service: s, from, inPlan, nextVisit, ineligibleReason, note, index = 0, onPress, calm }: Props) {
  const reduce = useReduceMotion();
  const tr = useT();
  const dim = !!ineligibleReason;
  const label = [
    s.name,
    s.promise,
    speciesLabel(s)[0],
    from !== undefined ? `From $${from} per month, demonstration pricing. ${availabilityLabel()}` : 'Not a plan you buy',
    inPlan ? `In your plan${nextVisit ? `, next visit ${nextVisit}` : ''}` : '',
    ineligibleReason ?? note ?? '',
  ].filter(Boolean).join('. ');

  return (
    <Animated.View entering={reduce ? FadeIn.duration(150) : calm ? FadeIn.duration(700) : FadeInDown.springify().damping(8).stiffness(170).delay(60 + index * 35)}>
      <PressScale
        accessibilityRole="link"
        accessibilityLabel={label}
        onPress={onPress}
        scaleTo={calm ? 1 : 0.97}
        tilt={!calm}
        style={[styles.card, chunky, { opacity: dim ? 0.62 : 1, backgroundColor: calm ? colors.sageLight : colors.card }]}
      >
        <View style={styles.photo}>
          <Image source={serviceImages[s.hero]} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel="" />
          <LinearGradient colors={['rgba(35,35,38,0)', 'rgba(35,35,38,.45)']} locations={[0.5, 1]} style={StyleSheet.absoluteFill} />
          {calm ? <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(235,243,236,.35)' }]} /> : null}
          <View style={styles.badges}>
            {speciesLabel(s).map((lab) => (
              <Badge key={lab} label={tr(lab)} tone="light" />
            ))}
          </View>
          {inPlan ? (
            <Badge label={tr('In your plan')} tone="leaf" icon={<CheckIcon size={12} color={colors.leafInk} strokeWidth={3.4} />} style={styles.inPlan} />
          ) : null}
        </View>
        <View style={{ padding: 14, gap: 6 }}>
          <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 17, color: colors.charcoal }}>{s.name}</Text>
          <Text style={{ fontFamily: fonts.bodyMedium, fontSize: 14, lineHeight: 19, color: colors.text2 }}>{s.promise}</Text>
          {ineligibleReason ? (
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 17, color: colors.goldDark }}>{ineligibleReason}</Text>
          ) : note ? (
            <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, lineHeight: 17, color: colors.text3 }}>{note}</Text>
          ) : null}
          <View style={styles.foot}>
            <View style={{ gap: 1, flex: 1 }}>
              {from !== undefined ? (
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 16, color: colors.charcoal }}>
                  from ${from}<Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text3 }}>/mo</Text>
                </Text>
              ) : (
                <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 14, color: colors.sageDark }}>Care, not a plan you buy</Text>
              )}
              {inPlan && nextVisit ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sageDark }}>Next visit {nextVisit}</Text> : null}
            </View>
            <View style={styles.chev}><ChevronRight size={16} color={colors.charcoal} /></View>
          </View>
        </View>
      </PressScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, overflow: 'hidden', minHeight: 44 },
  photo: { height: 150, backgroundColor: colors.surface },
  badges: { position: 'absolute', left: 12, top: 12, flexDirection: 'row', gap: 6 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.overlay, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeTxt: { fontFamily: fonts.bodyXBold, fontSize: 13, color: colors.charcoal },
  inPlan: { position: 'absolute', right: 12, top: 12 },
  foot: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  chev: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
});
