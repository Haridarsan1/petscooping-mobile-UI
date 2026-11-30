import React from 'react';
import Svg, { Ellipse, G } from 'react-native-svg';
import { colors } from '../../theme';

/** The PawKeep paw mark (one pad, four toes). */
export function PawMark({ size = 28, color = colors.coral, opacity = 1 }: { size?: number; color?: string; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={opacity} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <G fill={color}>
        <Ellipse cx={50} cy={66} rx={20} ry={15.5} />
        <Ellipse cx={22} cy={46} rx={7.5} ry={10} transform="rotate(24 22 46)" />
        <Ellipse cx={39} cy={31} rx={7.5} ry={10.5} transform="rotate(8 39 31)" />
        <Ellipse cx={61} cy={31} rx={7.5} ry={10.5} transform="rotate(-8 61 31)" />
        <Ellipse cx={78} cy={46} rx={7.5} ry={10} transform="rotate(-24 78 46)" />
      </G>
    </Svg>
  );
}
