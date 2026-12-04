import React from 'react';
import { Redirect } from 'expo-router';
import { ScreenSkeleton } from './ScreenSkeleton';
import { useCurrentPet } from './PetSwitcher';
import { oldLinkTarget } from '../data/healthLinks';

/**
 * Old /care and /health links keep working. A named pet (?pet=) wins, otherwise the pet currently shown; the pet is
 * only needed for the pages that are per pet. `to` is where the link used to lead.
 */
export function OldLinkRedirect({ to, params }: { to: 'care' | 'health'; params: { tab?: string; pet?: string; full?: string } }) {
  const { pet, pets } = useCurrentPet();
  const needsPet = to === 'health' ? !!(params.tab || params.pet) : !!params.full;
  if (needsPet && !pet) return <ScreenSkeleton variant="care" />;
  const named = params.pet ? pets.find((p) => p.id === params.pet) : undefined;
  return <Redirect href={oldLinkTarget(to, (named ?? pet)?.id, params) as never} />;
}
