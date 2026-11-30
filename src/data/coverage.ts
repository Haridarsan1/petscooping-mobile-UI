import { WAITLIST } from './adminContent';
import { createStore } from './createStore';
import { DEMO_HOME_ZIP, DEMO_ZIPS } from './demo';

/**
 * Demo coverage. The base list is DEMO_ZIPS; an admin can add a waitlist ZIP ("Add to coverage · demo"),
 * which the welcome ZIP check and the availability badge then pick up. Not real service areas.
 */
export const coverageStore = createStore<{ added: Record<string, string> }>({ added: {} });
export const resetCoverage = () => coverageStore.set({ added: {} });

export const coveredZips = (): Record<string, string> => ({ ...DEMO_ZIPS, ...coverageStore.get().added });
export const coverageCity = (zip: string): string | undefined => coveredZips()[zip];
export const isCovered = (zip: string) => zip in coveredZips();

/** Waitlist rows as { zip, city, signups } for ZIPs not yet covered. Signup counts are demo data. */
export type WaitRow = { zip: string; city: string; signups: number };
export const waitlistRows = (): WaitRow[] =>
  WAITLIST.map(([label, signups]) => {
    const [zip, city] = label.split(' · ');
    return { zip, city: `${city}, TX`, signups };
  }).filter((r) => !isCovered(r.zip));

export function addToCoverage(zip: string): boolean {
  const row = WAITLIST.map(([l]) => l.split(' · ')).find(([z]) => z === zip);
  if (!row || isCovered(zip)) return false;
  coverageStore.set((s) => ({ added: { ...s.added, [zip]: `${row[1]}, TX` } }));
  return true;
}

/** "Available in 78704 · demo" (or the honest opposite). Always marked as demo data. */
export const availabilityLabel = (zip: string = DEMO_HOME_ZIP) =>
  isCovered(zip) ? `Available in ${zip} · demo` : `Not available in ${zip} yet · demo`;
