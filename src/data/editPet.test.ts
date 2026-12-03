import { api, resetApiState } from './api';
import { accountById } from './accounts';
import { setFarewell } from './appState';
import { guardRedirect, can } from './permissions';
import { liveName } from './petNames';
import { birthdayOf, derivedFromBirthday, petFormErrors, NAME_MAX, NOTES_MAX, WEIGHT_MAX, WEIGHT_MIN } from './petForm';
import { signIn, signOut } from './session';
import { DEMO_TODAY } from './petUtils';

const valid = { photo: 'bella' as const, name: 'Bella', breed: 'Golden Retriever', year: 2022, month: 3, weight: 62, traits: [], notes: '' };
const edit = (over: object = {}) => ({ name: 'Bells', breed: 'Mixed breed', image: 'scout' as const, birthYear: 2021, birthMonth: 6, weightLbs: 58, traits: ['Loves water'], careNotes: ' Gate latch sticks. ', ...over });

beforeEach(() => { resetApiState(); setFarewell('pepper', false); signOut(); });
afterAll(() => { resetApiState(); signOut(); });

describe('pet form validation (shared by Add and Edit)', () => {
  it('accepts a complete form', () => expect(petFormErrors(valid)).toEqual({}));
  it('requires a name and caps its length', () => {
    expect(petFormErrors({ ...valid, name: '  ' }).name).toBeTruthy();
    expect(petFormErrors({ ...valid, name: 'x'.repeat(NAME_MAX + 1) }).name).toBeTruthy();
  });
  it('requires a photo and breed', () => {
    expect(petFormErrors({ ...valid, photo: null }).photo).toBeTruthy();
    expect(petFormErrors({ ...valid, breed: null }).breed).toBeTruthy();
  });
  it('keeps weight in range and rejects future birthdays and long notes', () => {
    expect(petFormErrors({ ...valid, weight: WEIGHT_MIN - 1 }).weight).toBeTruthy();
    expect(petFormErrors({ ...valid, weight: WEIGHT_MAX + 1 }).weight).toBeTruthy();
    expect(petFormErrors({ ...valid, year: DEMO_TODAY.year + 1 }).birthday).toBeTruthy();
    expect(petFormErrors({ ...valid, notes: 'x'.repeat(NOTES_MAX + 1) }).notes).toBeTruthy();
  });
  it('works a birthday back from a seeded age label and derives the stage', () => {
    const b = birthdayOf({ ageLabel: '2 years', species: 'dog' });
    expect(derivedFromBirthday(b.year, b.month, 'dog').ageLabel).toBe('2 years');
    expect(birthdayOf({ birthYear: 2020, birthMonth: 2, ageLabel: '1 year', species: 'dog' })).toEqual({ year: 2020, month: 2 });
  });
});

describe('updatePet', () => {
  it('saves every field, trims notes, and every screen that reads the pet sees it', async () => {
    signIn('maya');
    const saved = await api.updatePet('bella', edit());
    expect(saved).toMatchObject({ name: 'Bells', breed: 'Mixed breed', image: 'scout', weightLbs: 58, traits: ['Loves water'], careNotes: 'Gate latch sticks.', birthYear: 2021, birthMonth: 6, edited: true });
    expect((await api.getHousehold()).pets.find((p) => p.id === 'bella')?.name).toBe('Bells');
    const profile = (await api.getPetProfile('bella'))!;
    expect(profile.pet.name).toBe('Bells');
    expect(profile.careNotes).toBe('Gate latch sticks.');
    expect(profile.temperament.map((t) => t.label)).toEqual(['Loves water']);
    expect(profile.subtitle).toContain('58 lbs');
    expect(liveName('bella')).toBe('Bells');
  });
  it('returns null for an unknown pet', async () => {
    signIn('maya');
    expect(await api.updatePet('nope', edit())).toBeNull();
  });
  it('in farewell mode only the photo and notes change', async () => {
    signIn('ruth');
    setFarewell('pepper', true);
    const before = (await api.getHousehold()).pets.find((p) => p.id === 'pepper')!;
    const saved = (await api.updatePet('pepper', edit()))!;
    expect(saved.image).toBe('scout');
    expect(saved.careNotes).toBe('Gate latch sticks.');
    expect(saved.name).toBe(before.name);
    expect(saved.breed).toBe(before.breed);
    expect(saved.weightLbs).toBe(before.weightLbs);
    expect(saved.traits).toEqual(before.traits);
    expect(saved.ageLabel).toBe(before.ageLabel);
  });
  it('Reset demo undoes the edit', async () => {
    signIn('maya');
    await api.updatePet('bella', edit());
    resetApiState();
    expect((await api.getHousehold()).pets.find((p) => p.id === 'bella')?.name).toBe('Bella');
    expect(liveName('bella')).toBeUndefined();
  });
});

describe('who may edit', () => {
  it('the account owner can; household member Alex cannot and is sent home', () => {
    const maya = accountById('maya')!;
    const alex = accountById('alex')!;
    expect(can(maya, 'pets.edit')).toBe(true);
    expect(can(alex, 'pets.edit')).toBe(false);
    expect(guardRedirect(maya, '/pets/bella/edit')).toBeNull();
    expect(guardRedirect(alex, '/pets/bella/edit')).toBe(alex.home);
    expect(guardRedirect(alex, '/pets/bella')).toBeNull();
  });
});
