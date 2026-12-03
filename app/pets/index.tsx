import { Redirect } from 'expo-router';

/** The pets list lives in the Account tab. This route keeps older links working. */
export default function PetsRedirect() {
  return <Redirect href="/account" />;
}
