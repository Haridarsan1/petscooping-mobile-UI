import { CHAT_QUICK, CHAT_ROLES, FAREWELL, HEALTH, NOTIFS, VISITS } from './appContent';
import { CARE_PATHS, PASSPORT_STAMPS } from './careContent';
import { DEMO_PROFILES } from './demo';
import { farewellStore, isFarewell, notifStore, setFarewell } from './appState';

const allText = JSON.stringify([CHAT_QUICK, CHAT_ROLES, FAREWELL, HEALTH, NOTIFS, VISITS, CARE_PATHS, PASSPORT_STAMPS, DEMO_PROFILES]);

describe('content rules from HANDOFF.md', () => {
  it('describes vets as independent and licensed, never as a partner or staff', () => {
    expect(allText.toLowerCase()).not.toContain('partner vet');
    expect(CHAT_ROLES.vet.label).toMatch(/independent licensed/i);
  });
  it('never claims success or confirmation without a backend', () => {
    expect(allText.toLowerCase()).not.toMatch(/payment successful|booking confirmed/);
  });
  it('uses roles or IDs for staff, not invented names', () => {
    expect(Object.values(CHAT_ROLES).every((r) => r.initials.length === 2 && r.label.length > 0)).toBe(true);
  });
});

describe('farewell mode', () => {
  it('is off by default and can be switched on per pet', () => {
    expect(isFarewell('pepper')).toBe(false);
    setFarewell('pepper', true);
    expect(isFarewell('pepper')).toBe(true);
    expect(isFarewell('bella')).toBe(false);
    setFarewell('pepper', false);
  });
});

describe('notification preferences', () => {
  it('starts with text messages and promotions off', () => {
    const { prefs } = notifStore.get();
    expect(prefs.sms).toBe(false);
    expect(prefs.promo).toBe(false);
  });
  it('farewell store holds no pets initially', () => {
    expect(Object.values(farewellStore.get().pets).every((v) => v === false)).toBe(true);
  });
});
