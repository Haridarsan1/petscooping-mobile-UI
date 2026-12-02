export type HealthTab = 'overview' | 'vaccines' | 'meds' | 'monitoring' | 'documents';
export const HEALTH_TABS: [HealthTab, string][] = [['overview', 'Overview'], ['vaccines', 'Vaccines'], ['meds', 'Meds'], ['monitoring', 'Monitoring'], ['documents', 'Documents']];
export const isHealthTab = (v: unknown): v is HealthTab => HEALTH_TABS.some(([id]) => id === v);
