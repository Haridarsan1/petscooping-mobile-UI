import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { OldLinkRedirect } from '../src/components/OldLinkRedirect';
import { withAccountKey } from '../src/components/withAccountKey';

/** Old /health link. It now redirects: /pets, or /pets/<id>/records with ?tab= kept. */
function Health() {
  const params = useLocalSearchParams<{ tab?: string; pet?: string }>();
  return <OldLinkRedirect to="health" params={params} />;
}
export default withAccountKey(Health);
