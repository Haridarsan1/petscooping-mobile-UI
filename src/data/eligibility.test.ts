import { DEMO_HOUSEHOLD } from './demo';
import { eligibility } from './eligibility';

const [bella, milo] = DEMO_HOUSEHOLD.pets;

describe('eligibility', () => {
  it('excludes a cat from yard care and says why', () => {
    const e = eligibility('yard', 'Yard waste removal', [milo]);
    expect(e.isEligibleForAny).toBe(false);
    expect(e.reason).toBe('Yard waste removal is for dogs only. Milo is a cat.');
  });
  it('excludes a dog from litter care and says why', () => {
    expect(eligibility('litter', 'Litter box care', [bella]).reason).toBe('Litter box care is for cats only. Bella is a dog.');
  });
  it('for a mixed household it notes who the service is for', () => {
    const e = eligibility('yard', 'Yard waste removal', [bella, milo]);
    expect(e.isEligibleForAny).toBe(true);
    expect(e.reason).toBeNull();
    expect(e.note).toMatch(/For Bella\. Milo is a cat/);
  });
  it('grooming and vet apply to every pet', () => {
    expect(eligibility('groom', 'Grooming at home', [bella, milo]).note).toBeNull();
    expect(eligibility('vet', 'Home vet care', [milo]).reason).toBeNull();
  });
  it('handles several excluded pets', () => {
    const tom = { ...milo, id: 't', name: 'Tom' };
    expect(eligibility('train', 'Training', [milo, tom]).reason).toBe('Training is for dogs only. Milo and Tom are cats.');
  });
});
