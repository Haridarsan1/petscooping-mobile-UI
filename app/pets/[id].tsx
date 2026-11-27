import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { PetProfileView } from '../../src/components/PetProfileView';

export default function PetProfileRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PetProfileView petId={String(id)} />;
}
