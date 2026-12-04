import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { HealthHubScreen } from '../../../src/components/health/HealthHubScreen';
import { withAccountKey } from '../../../src/components/withAccountKey';

/** One pet's health hub: Overview, Vaccines, Meds, Monitoring and Documents. ?tab= picks the section. Back returns to Pets. */
function Records() {
  const { id, tab } = useLocalSearchParams<{ id: string; tab?: string }>();
  return <HealthHubScreen petId={String(id)} tab={tab ? String(tab) : undefined} />;
}
export default withAccountKey(Records);
