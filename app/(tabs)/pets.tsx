import React from 'react';
import { PetProfileView } from '../../src/components/PetProfileView';
import { withAccountKey } from '../../src/components/withAccountKey';
import { HOUSEHOLD_PETS } from '../../src/data/accounts';
import { currentHouseholdId } from '../../src/data/session';

/** Pets tab: shows the household's first pet; Home's switcher and /pets/[id] reach the others. */
export default withAccountKey(PetsTab);

function PetsTab() {
  return <PetProfileView petId={HOUSEHOLD_PETS[currentHouseholdId()][0]} showBack={false} />;
}
