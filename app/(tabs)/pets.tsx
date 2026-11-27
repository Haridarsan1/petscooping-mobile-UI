import React from 'react';
import { PetProfileView } from '../../src/components/PetProfileView';

/** Pets tab: shows the first pet's profile; Home's switcher and /pets/[id] reach the others. */
export default function PetsTab() {
  return <PetProfileView petId="bella" showBack={false} />;
}
