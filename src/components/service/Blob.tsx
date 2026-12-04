import React from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Hue } from '../../theme/serviceColors';

/** A soft, slightly uneven shape in a tint, sitting behind an illustration. Decorative. Tint only, never a strong fill. */
export function Blob({ hue, size = 150, children }: { hue: Hue; size?: number; children?: React.ReactNode }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 200 200" style={{ position: 'absolute' }}>
        <Path fill={hue.tint} d="M46 38c28-26 82-24 112 4 28 26 40 70 18 104-20 32-66 50-104 36C36 168 16 130 20 94c2-24 12-42 26-56z" />
      </Svg>
      {children}
    </View>
  );
}
