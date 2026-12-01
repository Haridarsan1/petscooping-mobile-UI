import React from 'react';
import { View } from 'react-native';
import { RingStamp, StampInner } from '../RingStamp';
import { Text } from '../ScaledText';
import { badges } from '../../data/proOps';
import { colors, fonts } from '../../theme';

const STAMP_COLORS = [colors.coral, colors.sageDark, colors.goldDark];

/** This week's recognition as press-in stamps (earned ones slam in with the passport stamp animation; static with reduce motion). */
export function BadgeStamps({ proId, size = 84 }: { proId: string; size?: number }) {
  const bs = badges(proId);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
      {bs.map((b, i) => (
        <View key={b.id} accessible accessibilityLabel={`${b.title}: ${b.earned ? 'earned' : `${b.count} of ${b.goal}`}. ${b.sub}`} style={{ width: Math.max(size + 12, 96), alignItems: 'center', gap: 4 }}>
          <RingStamp size={size} color={STAMP_COLORS[i % 3]} rot={[-6, 5, -3][i % 3]} delay={150 + i * 150} earned={b.earned} borderWidth={3}>
            <StampInner size={size - 16} color={STAMP_COLORS[i % 3]} earned={b.earned} title={b.title.split(' ').slice(0, 2).join(' ').toUpperCase()} sub={b.earned ? 'THIS WEEK' : `${b.count}/${b.goal}`} titleSize={8} subSize={8} />
          </RingStamp>
          <Text style={{ fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text2, textAlign: 'center' }}>{b.sub}</Text>
        </View>
      ))}
    </View>
  );
}
