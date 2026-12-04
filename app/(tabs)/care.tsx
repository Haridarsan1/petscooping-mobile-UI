import { Redirect } from 'expo-router';

/** /care now lives in Pets. Old links land on Pets; the full learning path is /pets/[id]/lessons. */
export default function CareRoute() {
  return <Redirect href="/pets" />;
}
