import React from 'react';
import { View } from 'react-native';
import { Illustration, IllustrationName } from '../illustrations';
import { serviceColor } from '../../theme/serviceColors';
import { colors } from '../../theme';

const ART: Record<string, IllustrationName> = { yard: 'yard', litter: 'litterBox', groom: 'brush', vet: 'stethoscope', train: 'treat' };

/**
 * A service's icon on a round tint with a ring in the service color. Decorative: the text next to it names the service.
 * `quiet` (farewell) swaps in muted sage.
 */
export function ServiceIcon({ service, size = 40, quiet = false }: { service: string; size?: number; quiet?: boolean }) {
  const c = serviceColor(service, quiet);
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.tint, borderWidth: 2, borderColor: c.fill, alignItems: 'center', justifyContent: 'center' }}>
      <Illustration name={ART[service] ?? 'van'} size={Math.round(size * 0.58)} />
    </View>
  );
}

/** Text color to use on a service's strong fill (dark on the bright sunny, white on the rest). */
export const onServiceFill = (service: string) => (service === 'groom' ? colors.onBright : colors.onFill);
