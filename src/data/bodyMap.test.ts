import { SPOTS, SPOT_LABEL, shieldFill, spotInfo, spotsFor, vaccineStamps } from './bodyMap';
import { addSymptom, recordsStore, resetRecords, recordWeight, profileOf } from './petRecords';
import { GROOM_STEPS, YARD_ZONES, groomDone, sceneFor, vanPosition, zonesClean } from './visitScene';
import { resetTimeline } from './timeline';

beforeEach(() => { resetRecords(); resetTimeline(); });

describe('body map', () => {
  it('has six spots, each labeled with one word', () => {
    expect(SPOTS).toHaveLength(6);
    for (const s of SPOTS) expect(SPOT_LABEL[s].split(' ')).toHaveLength(1);
  });
  it('is grey when nothing is on record, green from a vet check, never red', () => {
    const m = spotsFor('milo');
    expect(m.find((i) => i.spot === 'ears')?.status).toBe('ok');
    expect(m.find((i) => i.spot === 'paws')?.status).toBe('none');
    expect(spotsFor('bella').every((i) => ['ok', 'watch', 'none'].includes(i.status))).toBe(true);
  });
  it('turns gold when the owner logs a symptom that points at a spot, and keeps other spots alone', () => {
    addSymptom('bella', ['Limping'], '');
    expect(spotInfo('bella', 'paws').status).toBe('watch');
    expect(spotInfo('bella', 'coat').status).toBe('none');
    expect(spotInfo('bella', 'paws').line).toMatch(/You logged this/);
  });
  it('a symptom with no body spot (appetite) changes no dot', () => {
    const before = spotsFor('bella').map((i) => i.status);
    addSymptom('bella', ['Appetite'], '');
    expect(spotsFor('bella').map((i) => i.status)).toEqual(before);
  });
  it('weight is green inside the vet’s range, gold outside, grey with no range', () => {
    const range = profileOf('bella')?.healthyRange;
    if (range) {
      recordWeight('bella', range.min + 1, 'vet-v03');
      expect(spotInfo('bella', 'weight').status).toBe('ok');
      recordWeight('bella', range.max + 20, 'vet-v03');
      expect(spotInfo('bella', 'weight').status).toBe('watch');
    }
    recordsStore.set((s) => ({ profiles: { ...s.profiles, milo: { ...s.profiles.milo, healthyRange: null } } }));
    expect(spotInfo('milo', 'weight').status).not.toBe('ok');
  });
  it('vaccine stamps use only green, gold and grey; the shield is a share of records up to date', () => {
    for (const s of vaccineStamps('bella')) expect(['green', 'gold', 'grey']).toContain(s.tone);
    const sh = shieldFill('bella');
    expect(sh.total).toBeGreaterThan(0);
    expect(sh.fill).toBeCloseTo(sh.ok / sh.total);
    expect(sh.fill).toBeLessThanOrEqual(1);
  });
});

describe('visit scenes', () => {
  it('picks a scene by service', () => {
    expect(sceneFor('Yard waste removal · Fri, Nov 27')).toBe('yard');
    expect(sceneFor('Grooming at home')).toBe('groom');
    expect(sceneFor('Home vet care')).toBe('map');
  });
  it('yard zones only ever turn clean as the visit moves forward, ending with all four', () => {
    const z = [0, 1, 2, 3, 4].map(zonesClean);
    expect(z).toEqual([0, 0, 1, 3, YARD_ZONES]);
    for (let i = 1; i < z.length; i++) expect(z[i]).toBeGreaterThanOrEqual(z[i - 1]);
    expect(zonesClean(99)).toBe(YARD_ZONES);
    expect(zonesClean(-3)).toBe(0);
  });
  it('grooming steps tick off in order and finish at four', () => {
    expect(GROOM_STEPS).toEqual(['bath', 'brush', 'nails', 'ears']);
    expect([0, 1, 2, 3, 4].map(groomDone)).toEqual([0, 0, 1, 3, 4]);
  });
  it('the van drives to the gate and stays there', () => {
    expect([0, 1, 2, 3, 4].map(vanPosition)).toEqual([0, 0.45, 1, 1, 1]);
  });
});
