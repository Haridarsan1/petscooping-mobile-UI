import { colors } from './index';

/**
 * COLOR RULES (every color means something; none is decoration)
 *  - One color per service, read from SERVICE_COLORS below by every screen: Scoop leaf, Litter sand, Groom sunny, Vet sky,
 *    Train purple, Farewell muted sage only. Never pick a service color by hand in a screen.
 *  - State colors (STATUS_TONE): scheduled neutral, on the way sky, arrived or in progress sunny, done leaf, needs you or an
 *    issue coral, pending payment sand. Verified stays leaf. Coral is for primary actions and alerts only.
 *  - At most ONE strong hue per card. Tints may sit behind it; never two fills side by side.
 *  - Large areas use tints. Strong fills (fill / lip) appear only on small things: chips, icons, bars and buttons.
 *  - Text on a tint uses that hue's ink and must meet WCAG AA (4.5:1). Every pair is in tokens.test.ts.
 *  - Every light token has a dark pair in tokens.ts: tints become deep and muted, inks become light.
 *  - Farewell or quiet mode removes bright color for that pet: QUIET (sage and neutral) only.
 *  - Admin stays professional: service colors only on schedule blocks, the legend and the Money bars. No tinted page sections.
 */
export type Hue = { fill: string; lip: string; tint: string; ink: string };
export type ServiceKey = 'yard' | 'litter' | 'groom' | 'vet' | 'train';

export const HUE = {
  leaf: { fill: colors.leaf, lip: colors.leafLip, tint: colors.leafTint, ink: colors.leafInk },
  sand: { fill: colors.sand, lip: colors.sandLip, tint: colors.sandTint, ink: colors.sandInk },
  sunny: { fill: colors.sunny, lip: colors.sunnyLip, tint: colors.sunnyTint, ink: colors.sunnyInk },
  sky: { fill: colors.sky, lip: colors.skyLip, tint: colors.skyTint, ink: colors.skyInk },
  purple: { fill: colors.purple, lip: colors.purpleLip, tint: colors.purpleTint, ink: colors.purpleInk },
  peach: { fill: colors.peach, lip: colors.peachLip, tint: colors.peachTint, ink: colors.peachInk },
  coral: { fill: colors.coralFill, lip: colors.coralLip, tint: colors.pinkTint, ink: colors.coralPressed },
} as const satisfies Record<string, Hue>;
export type HueName = keyof typeof HUE;

/** Farewell and quiet mode: sage and neutral only. */
export const QUIET: Hue = { fill: colors.sage, lip: colors.sageLip, tint: colors.sageLight, ink: colors.sageDark };

export const SERVICE_COLORS: Record<ServiceKey, Hue> = {
  yard: HUE.leaf,
  litter: HUE.sand,
  groom: HUE.sunny,
  vet: HUE.sky,
  train: HUE.purple,
};
export const SERVICE_HUE_NAME: Record<ServiceKey, HueName> = { yard: 'leaf', litter: 'sand', groom: 'sunny', vet: 'sky', train: 'purple' };

/** The hue of a service id ("yard", "litter", ...), or the quiet sage set for anything else. `quiet` forces sage. */
export const serviceColor = (id: string, quiet = false): Hue => (quiet ? QUIET : (SERVICE_COLORS as Record<string, Hue>)[id] ?? QUIET);

/** Finds the service in a visit's display text ("Yard care · Today", "Grooming at home"). Quiet sage when unknown. */
export const serviceKeyOf = (text: string): string => (/yard|scoop|waste/i.test(text) ? 'yard' : /litter/i.test(text) ? 'litter' : /groom/i.test(text) ? 'groom' : /vet|wellness/i.test(text) ? 'vet' : /train/i.test(text) ? 'train' : 'other');

/** Visit and booking state, as a flat pill. */
export type VisitState = 'scheduled' | 'soon' | 'onway' | 'arrived' | 'progress' | 'done' | 'issue' | 'needs-you' | 'pending-payment';
export const STATUS_TONE: Record<VisitState, 'neutral' | 'sky' | 'sunny' | 'leaf' | 'coral' | 'sand'> = {
  scheduled: 'neutral', soon: 'neutral', onway: 'sky', arrived: 'sunny', progress: 'sunny', done: 'leaf', issue: 'coral', 'needs-you': 'coral', 'pending-payment': 'sand',
};

/** Maps a schedule status (scheduled, soon, onway, arrived, done) and an optional issue flag to a VisitState. */
export const visitStateOf = (status: string, flag?: string): VisitState => (flag === 'issue' ? 'issue' : status === 'onway' ? 'onway' : status === 'arrived' ? 'arrived' : status === 'done' ? 'done' : status === 'soon' ? 'soon' : 'scheduled');

/** Soft accent per pet, stored with the pet so it is the same on every screen. */
export type PetAccent = 'peach' | 'sky' | 'leaf' | 'purple' | 'sunny' | 'sand';
export const PET_ACCENTS: PetAccent[] = ['peach', 'sky', 'leaf', 'purple', 'sunny', 'sand'];
export const accentHue = (a: string | undefined, quiet = false): Hue => (quiet ? QUIET : (HUE as Record<string, Hue>)[a ?? ''] ?? HUE.peach);
