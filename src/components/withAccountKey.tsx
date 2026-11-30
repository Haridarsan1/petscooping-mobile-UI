import React from 'react';
import { useAccount } from '../data/session';

/**
 * Remounts a screen when a different account signs in, so local state (selected pet, drafts) and fetched
 * data never leak from one household or role to the next. Tab screens stay mounted across a switch.
 */
export function withAccountKey<P extends object>(Screen: React.ComponentType<P>): React.ComponentType<P> {
  function Keyed(props: P) {
    const id = useAccount()?.id ?? 'signed-out';
    return <Screen key={id} {...props} />;
  }
  Keyed.displayName = `withAccountKey(${Screen.displayName ?? Screen.name ?? 'Screen'})`;
  return Keyed;
}
