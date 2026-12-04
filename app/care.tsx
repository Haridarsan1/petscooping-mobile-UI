import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { OldLinkRedirect } from '../src/components/OldLinkRedirect';
import { withAccountKey } from '../src/components/withAccountKey';

/** Old /care link. It now redirects: /pets, or /pets/<id>/lessons with ?full=1. */
function Care() {
  const params = useLocalSearchParams<{ full?: string }>();
  return <OldLinkRedirect to="care" params={params} />;
}
export default withAccountKey(Care);
