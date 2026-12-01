import React from 'react';
import { Badge } from './Badge';
import { availabilityLabel, isCovered } from '../data/coverage';
import { DEMO_HOME_ZIP } from '../data/demo';

/** "Available in 78704 · demo": coverage for the household's ZIP, from the demo coverage list. */
export function AvailabilityBadge({ zip = DEMO_HOME_ZIP }: { zip?: string }) {
  const ok = isCovered(zip);
  return <Badge dot small label={availabilityLabel(zip)} tone={ok ? 'sage' : 'gold'} />;
}

