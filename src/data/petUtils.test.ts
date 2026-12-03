import { TODAY_MONTH, TODAY_YEAR } from './today';
import { ageText, lifeStage, monthsSince } from './petUtils';

describe('pet utils', () => {
  it('computes months from the demo date', () => {
    expect(monthsSince(2023, 5)).toBe((TODAY_YEAR - 2023) * 12 + TODAY_MONTH - 5);
    expect(monthsSince(2026, 2)).toBe((TODAY_YEAR - 2026) * 12 + TODAY_MONTH - 2);
    expect(monthsSince(2030, 1)).toBe(0);
  });
  it('formats ages', () => {
    expect(ageText(9)).toBe('9 months');
    expect(ageText(1)).toBe('1 month');
    expect(ageText(12)).toBe('1 year');
    expect(ageText(42)).toBe('3 years');
  });
  it('picks life stage by species', () => {
    expect(lifeStage(9, 'dog')).toBe('young');
    expect(lifeStage(42, 'dog')).toBe('adult');
    expect(lifeStage(84, 'dog')).toBe('senior');
    expect(lifeStage(84, 'cat')).toBe('adult');
    expect(lifeStage(132, 'cat')).toBe('senior');
  });
});
