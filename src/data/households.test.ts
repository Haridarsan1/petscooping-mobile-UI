import { api } from './api';
import { resetDemo } from './demoMode';
import { planStore } from './planStore';
import { signIn } from './session';
import { quotePlan } from '../pricing';

beforeEach(() => resetDemo());

describe('Lee household (Ruth, senior beagle Pepper)', () => {
  it('shows Pepper, a senior beagle, as the only pet', async () => {
    signIn('ruth');
    const h = await api.getHousehold();
    expect(h.owner.firstName).toBe('Ruth');
    expect(h.pets.map((p) => [p.id, p.species, p.stage, p.breed])).toEqual([['pepper', 'dog', 'senior', 'Beagle']]);
  });
  it('has senior comfort lessons, wellness check-in reminders and gentler grooming on Home', async () => {
    signIn('ruth');
    const feed = await api.getHomeFeed('pepper');
    const text = JSON.stringify(feed.cards).toLowerCase();
    expect(text).toContain('wellness check-in');
    expect(text).toContain('gentler grooming');
    expect(feed.cards.some((c) => c.href === '/care/lesson/gentle-play')).toBe(true);
    const paths = await api.getCarePaths();
    expect(paths[0].label).toBe('Senior comfort');
    expect(await api.getLesson('gentle-play')).toMatchObject({ petName: 'Pepper', petImage: 'pepper' });
  });
  it('keeps vet care with independent licensed veterinarians', async () => {
    signIn('ruth');
    const text = JSON.stringify([await api.getHealthWallet(), await api.getHomeFeed('pepper')]).toLowerCase();
    expect(text).toContain('independent licensed veterinarian');
    expect(text).not.toContain('partner vet');
  });
  it('has its own plan, separate from the Rivera household', () => {
    signIn('maya');
    expect(quotePlan(planStore.get()).total).toBe(454);
    planStore.set({ groom: 2 });
    signIn('ruth');
    expect(quotePlan(planStore.get()).total).toBe(197);
    signIn('alex');
    expect(planStore.get().groom).toBe(2); // Alex shares Maya's household and plan
  });
  it('never mixes pets between households and can remove a pet only from the signed-in one', async () => {
    signIn('maya');
    expect((await api.getHousehold()).pets.map((p) => p.id)).toEqual(['bella', 'milo']);
    await api.removePet('milo');
    expect((await api.getHousehold()).pets.map((p) => p.id)).toEqual(['bella']);
    signIn('ruth');
    expect((await api.getHousehold()).pets.map((p) => p.id)).toEqual(['pepper']);
    resetDemo();
    signIn('maya');
    expect((await api.getHousehold()).pets).toHaveLength(2);
  });
});
