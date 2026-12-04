import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { LearningPathScreen } from '../../../src/components/care/LearningPathScreen';
import { withAccountKey } from '../../../src/components/withAccountKey';

/** The full learning path for one pet, reached from Pets → Training. Back returns to Pets. */
function Lessons() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <LearningPathScreen petId={String(id)} />;
}
export default withAccountKey(Lessons);
