import React from 'react';
import { View } from 'react-native';
import { ServiceIcon } from './ServiceIcon';
import { Text } from '../ScaledText';
import { serviceColor } from '../../theme/serviceColors';
import { fonts, radius, type } from '../../theme';

/** The top of a screen that belongs to one service: a soft tint of the service color, its icon, the title and the step. */
export function ServiceHeader({ service, title, step, quiet = false }: { service: string; title: string; step?: string; quiet?: boolean }) {
  const c = serviceColor(service, quiet);
  return (
    <View style={{ backgroundColor: c.tint, borderRadius: radius.xl, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <ServiceIcon service={service} size={48} quiet={quiet} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text accessibilityRole="header" style={[type.h1, { fontSize: 24, lineHeight: 30, color: c.ink }]}>{title}</Text>
        {step ? <Text style={{ fontFamily: fonts.bodyBold, fontSize: 14, color: c.ink }}>{step}</Text> : null}
      </View>
    </View>
  );
}
