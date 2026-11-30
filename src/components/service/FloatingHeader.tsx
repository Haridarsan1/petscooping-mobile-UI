import React from 'react';
import { AnimatedPressable as Pressable } from '../motion/AnimatedPressable';
import { Text } from '../ScaledText';
import Animated from 'react-native-reanimated';
import { BackButton } from '../BackButton';
import { ChevronRight } from '../Icons';
import { PawBurst } from '../PawBurst';
import { go } from '../../nav';
import { colors, fonts, shadows } from '../../theme';
import { styles } from './styles';

type Props = {
  top: number;
  calm: boolean;
  headBg: AStyle;
  pillStyle: AStyle;
  /** show the live plan pill (bookable services only) */
  showPill: boolean;
  planTotal: number;
  planShown: number;
  burst: boolean;
};

type AStyle = React.ComponentProps<typeof Animated.View>['style'];

/** Floating back button, scroll backdrop and the live "Your plan" pill. */
export function FloatingHeader({ top, calm, headBg, pillStyle, showPill, planTotal, planShown, burst }: Props) {
  const y = Math.max(52, top);
  return (
    <>
      <Animated.View pointerEvents="none" style={[styles.headBg, { height: y + 56, backgroundColor: calm ? colors.surface : colors.cream }, headBg]} />
      <BackButton fallback="/services" translucent label="Back to Services" style={{ position: 'absolute', left: 16, top: y }} />
      {showPill ? (
        <Animated.View style={[{ position: 'absolute', right: 16, top: y }, pillStyle]}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Your plan, ${planTotal} dollars per month. Opens your plan.`} onPress={() => go('/plan')} style={[styles.pill, shadows.chip]}>
            <Text style={{ fontFamily: fonts.bodyXBold, fontSize: 13, color: '#fff' }}>Your plan · ${planShown}/mo</Text>
            <ChevronRight size={14} color="#fff" strokeWidth={2.4} />
          </Pressable>
          <PawBurst active={burst} count={10} spread={46} />
        </Animated.View>
      ) : null}
    </>
  );
}
