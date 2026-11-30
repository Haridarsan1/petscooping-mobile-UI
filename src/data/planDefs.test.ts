import { planDefs } from './planDefs';
import { serviceById } from './servicesContent';
import { GROOM_PER_SESSION } from '../pricing';
import { BOOKABLE, SERVICE_SPECIES, isEligible } from '../pricing/services';

describe('plan screen services come from servicesContent', () => {
  const defs = planDefs({ dogs: 1, cats: 1 });

  it('lists exactly the bookable services, in order', () => {
    expect(defs.map((d) => d.key)).toEqual(BOOKABLE);
  });

  it.each(BOOKABLE)('%s exists in servicesContent with matching species rules', (id) => {
    const s = serviceById(id)!;
    const d = defs.find((x) => x.key === id)!;
    expect(s).toBeDefined();
    expect(s.bookable).toBe(true);
    expect(s.species).toEqual(SERVICE_SPECIES[id]);
    expect(d.name).toBe(s.name);
    expect(d.short).toBe(s.short);
    expect(d.species).toBe(s.speciesNote);
    expect(d.icon).toBe(s.icon);
    expect(d.tint).toBe(s.tint.bg);
    expect(d.ink).toBe(s.tint.ink);
  });

  it.each([
    { dogs: 0, cats: 0 },
    { dogs: 1, cats: 0 },
    { dogs: 0, cats: 2 },
    { dogs: 2, cats: 1 },
  ])('availability follows species rules for %j', (h) => {
    for (const d of planDefs(h)) {
      const expected = (h.dogs > 0 && isEligible(d.key, 'dog')) || (h.cats > 0 && isEligible(d.key, 'cat'));
      expect(d.ok).toBe(expected);
    }
  });

  it('writes the grooming price from the pricing engine', () => {
    expect(defs.find((d) => d.key === 'groom')!.desc).toContain(`$${GROOM_PER_SESSION} `);
  });
});

describe('before/after feature flag', () => {
  it('is off for yard care until real photos exist, and only yard has it', () => {
    expect(serviceById('yard')!.beforeAfter).toBe(false);
    expect(SERVICES_WITH_FLAG()).toEqual(['yard']);
  });
});
function SERVICES_WITH_FLAG() {
  return BOOKABLE.filter((id) => serviceById(id)!.beforeAfter !== undefined);
}
