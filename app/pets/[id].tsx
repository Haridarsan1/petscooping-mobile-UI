import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { HeroEnter } from '../../src/components/motion/HeroEnter';
import { PetProfileView } from '../../src/components/PetProfileView';

export default function PetProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <HeroEnter><PetProfileView petId={String(id)} /></HeroEnter>;
}
