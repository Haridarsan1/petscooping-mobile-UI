/** Where a pet's health hub lives. Every link to the records goes through here so none points at a hidden tab. */
export type HealthTabId = 'overview' | 'vaccines' | 'meds' | 'monitoring' | 'documents';
export const healthHref = (petId: string, tab?: HealthTabId) => `/pets/${petId}/records${tab ? `?tab=${tab}` : ''}`;
/** Where a pet's full learning path lives. */
export const lessonsHref = (petId: string) => `/pets/${petId}/lessons`;

/** Where an old /care or /health link leads now. A pet is only needed for the per-pet pages; without one the answer is /pets. */
export function oldLinkTarget(to: 'care' | 'health', petId: string | undefined, params: { tab?: string; pet?: string; full?: string }): string {
  if (!petId) return '/pets';
  if (to === 'care') return params.full ? lessonsHref(petId) : '/pets';
  const wanted = params.tab && ['overview', 'vaccines', 'meds', 'monitoring', 'documents'].includes(params.tab) ? (params.tab as Parameters<typeof healthHref>[1]) : undefined;
  return params.tab || params.pet ? healthHref(petId, wanted) : '/pets';
}
