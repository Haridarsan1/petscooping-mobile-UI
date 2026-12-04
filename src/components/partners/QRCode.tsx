import React from 'react';
import { View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { qrModules } from '../../data/partners';

/** A real, scannable QR code for a demo partner code (payload pawkeep://partner/CODE), drawn with SVG. */
export function QRCode({ code, size = 140 }: { code: string; size?: number }) {
  const m = qrModules(code);
  if (!m) return null;
  const n = m.length + 8; // 4-module quiet zone so phone cameras can read it
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`QR code for partner code ${code}, demo`} style={{ width: size, height: size, borderRadius: 8, overflow: 'hidden', backgroundColor: '#fff' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${n} ${n}`}>
        <Rect width={n} height={n} fill="#fff" />
        {m.flatMap((row, y) => row.map((on, x) => (on ? <Rect key={`${x}-${y}`} x={x + 4} y={y + 4} width={1.02} height={1.02} fill="#000" /> : null)))}
      </Svg>
    </View>
  );
}
