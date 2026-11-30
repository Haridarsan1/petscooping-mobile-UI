import { DEFAULT_PLAN } from '../pricing';
import { DEMO_CARDS } from './demo';
import { withPreferredDay } from './preferredDay';

const card = DEMO_CARDS.milo.find((c) => c.id === 'm1')!;

describe('withPreferredDay', () => {
  it('leaves the card alone without a preference', () => {
    expect(withPreferredDay(card, DEFAULT_PLAN)).toBe(card);
  });
  it('shows the next visit on the chosen weekday and names the day', () => {
    const c = withPreferredDay(card, { ...DEFAULT_PLAN, preferredDays: { litter: 2 } });
    expect(c.meta).toBe('Tue, Dec 1');
    expect(c.body).toContain('Your preferred day: Tuesdays.');
  });
  it('ignores the preference when litter care is not in the plan', () => {
    expect(withPreferredDay(card, { ...DEFAULT_PLAN, litter: 0, preferredDays: { litter: 2 } })).toBe(card);
  });
  it('never touches other cards', () => {
    const other = DEMO_CARDS.bella[0];
    expect(withPreferredDay(other, { ...DEFAULT_PLAN, preferredDays: { litter: 2 } })).toBe(other);
  });
});
