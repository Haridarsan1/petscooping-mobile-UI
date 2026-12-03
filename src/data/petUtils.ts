import { TODAY_MONTH, TODAY_YEAR } from './today';
import type { LifeStage, Species } from './types';

/** The real current month, so ages match the calendar. */
export const DEMO_TODAY = { year: TODAY_YEAR, month: TODAY_MONTH };

export function monthsSince(year: number, month: number, today = DEMO_TODAY): number {
  return Math.max(0, (today.year - year) * 12 + (today.month - month));
}

export function ageText(months: number): string {
  if (months < 12) return `${months} ${months === 1 ? 'month' : 'months'}`;
  const y = Math.floor(months / 12);
  return `${y} ${y === 1 ? 'year' : 'years'}`;
}

/** Under 12 months = new pet; dogs 7+ years and cats 11+ years = senior; otherwise adult. */
export function lifeStage(months: number, species: Species): LifeStage {
  if (months < 12) return 'young';
  if ((species === 'dog' && months >= 84) || (species === 'cat' && months >= 132)) return 'senior';
  return 'adult';
}

export const STAGE_LABEL: Record<LifeStage, string> = { young: 'New pet', adult: 'Adult', senior: 'Senior' };
