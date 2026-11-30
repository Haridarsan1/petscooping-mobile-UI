import React, { createContext, useContext } from 'react';

/**
 * Farewell care keeps motion slow and quiet: no press bounce, no haptics, no playful stamps. Wrap a screen in
 * <QuietMotion> and every AnimatedPressable / SuccessCheck / swipe inside it turns the playfulness off.
 */
const QuietContext = createContext(false);
export const useQuiet = () => useContext(QuietContext);
export function QuietMotion({ children }: { children: React.ReactNode }) {
  return <QuietContext.Provider value>{children}</QuietContext.Provider>;
}
