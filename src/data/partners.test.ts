import { MONEY_CONFIG, splitPayment } from './money';
import { demoPayments } from './moneyDemo';
import { ACCOUNTS, accountById } from './accounts';
import { appOfPath, guardRedirect } from './permissions';
import {
  PARTNERS, SEED_REFERRALS, allStats, applyCode, claimPending, holdCode, partnerByCode, partnerOfHousehold, partnersStore, perksFor, qrModules, qrSvg,
  referralFor, resetPartners, statsFor, totalsOf,
} from './partners';
import { QR_ROWS } from './qrMatrix';

beforeEach(() => resetPartners());

describe('partner list', () => {
  it('has the four kinds, unique codes and clearly made-up names', () => {
    expect(new Set(PARTNERS.map((p) => p.kind))).toEqual(new Set(['shop', 'shelter', 'apartment', 'realtor']));
    expect(new Set(PARTNERS.map((p) => p.code)).size).toBe(PARTNERS.length);
    for (const p of PARTNERS) { expect(p.name).toContain('(demo)'); expect(p.perk).toContain('demo'); }
  });
  it('every partner has a QR matrix that is square with finder patterns', () => {
    for (const p of PARTNERS) {
      const m = qrModules(p.code)!;
      expect(m.length).toBe(m[0].length);
      expect(m[0].slice(0, 7).every(Boolean)).toBe(true); // top-left finder
      expect(qrSvg(p.code)).toContain('<svg');
      expect(Object.keys(QR_ROWS)).toContain(p.code);
    }
    expect(qrModules('PK-NOPE')).toBeNull();
  });
});

describe('codes', () => {
  it('finds a code in any case and with spaces, and rejects others', () => {
    expect(partnerByCode(' pk-bark ')?.id).toBe('bark');
    expect(partnerByCode('PK BARK')?.id).toBe('bark');
    expect(partnerByCode('')).toBeUndefined();
    expect(partnerByCode('SAVE20')).toBeUndefined();
  });
  it('applyCode stores the partner on the household once and keeps the first', () => {
    expect(applyCode('PK-WAGS', 'carter')?.id).toBe('wags');
    expect(partnerOfHousehold('carter')?.id).toBe('wags');
    applyCode('PK-BARK', 'carter');
    expect(partnerOfHousehold('carter')?.id).toBe('wags');
    expect(partnersStore.get().referrals.filter((r) => r.household === 'carter')).toHaveLength(1);
    expect(applyCode('nope', 'lee')).toBeNull();
  });
  it('a code held at welcome moves to the household at sign-in', () => {
    expect(holdCode('PK-LOFT')?.id).toBe('loft');
    expect(partnerOfHousehold('carter')).toBeUndefined();
    claimPending('carter');
    expect(partnerOfHousehold('carter')?.id).toBe('loft');
    expect(partnersStore.get().pending).toBeNull();
    expect(holdCode('bad')).toBeNull();
  });
});

describe('stats and rewards', () => {
  it('rewards owed are one reward per customer who reached paid month 2, whatever later months they paid', () => {
    for (const p of PARTNERS) {
      const mine = SEED_REFERRALS.filter((r) => r.partnerId === p.id);
      const st = statsFor(p);
      expect(st.signups).toBe(mine.length);
      expect(st.paying).toBe(mine.filter((r) => r.paidMonths >= 1).length);
      expect(st.rewardCount).toBe(mine.filter((r) => r.paidMonths >= 2).length);
      expect(st.rewardsOwed).toBe(st.rewardCount * MONEY_CONFIG.partnerReward);
      expect(st.signups).toBeGreaterThanOrEqual(st.paying);
    }
  });
  it('retention is of paying customers, and null with none', () => {
    const bark = statsFor(PARTNERS[0]);
    expect(bark.retention).toBeCloseTo(bark.reached2 / bark.paying);
    expect(statsFor(PARTNERS[0], [])).toMatchObject({ signups: 0, retention: null, rewardsOwed: 0 });
  });
  it('totals add up and a new signup counts as a signup, not as paying', () => {
    const before = totalsOf(allStats());
    applyCode('PK-BARK', 'carter');
    const after = totalsOf(allStats());
    expect(after.signups).toBe(before.signups + 1);
    expect(after.paying).toBe(before.paying);
    expect(after.rewardsOwed).toBe(before.rewardsOwed);
  });
  it('the reward appears in the money split exactly once, at paid month 2', () => {
    const rewards = demoPayments((h) => referralFor(h)).map((p) => splitPayment(p).referral).filter((n) => n > 0);
    expect(rewards.length).toBeGreaterThan(0);
    for (const r of rewards) expect(r).toBe(MONEY_CONFIG.partnerReward);
    // month 3 customer (patel) gets none: only month-2 referred households with a first payment of the month earn it
    const patel = demoPayments((h) => referralFor(h)).filter((p) => p.household === 'patel');
    expect(patel.every((p) => splitPayment(p).referral === 0)).toBe(true);
  });
});

describe('perks', () => {
  it('shop perks are open to everyone and the own partner comes first', () => {
    expect(perksFor('carter').every((p) => p.partner.kind === 'shop')).toBe(true);
    applyCode('PK-PAWS', 'carter');
    const perks = perksFor('carter');
    expect(perks[0]).toMatchObject({ mine: true });
    expect(perks[0].partner.id).toBe('paws');
    expect(perks.every((p) => p.text.includes('demo'))).toBe(true);
  });
});

describe('partner store login', () => {
  const store = accountById('partner-store')!;
  it('is a read-only account confined to /partner', () => {
    expect(store.app).toBe('partner');
    expect(store.permissions).toEqual(['partner.store']);
    expect(appOfPath('/partner')).toBe('partner');
    expect(guardRedirect(store, '/partner')).toBeNull();
    for (const p of ['/', '/admin', '/admin/partners', '/admin/money', '/pro']) expect(guardRedirect(store, p)).toBe('/partner');
  });
  it('is the only account that opens /partner, and only Owner and Finance open Partners', () => {
    for (const a of ACCOUNTS.filter((x) => x.id !== 'partner-store')) expect(guardRedirect(a, '/partner')).toBe(a.home);
    expect(guardRedirect(accountById('bizowner')!, '/admin/partners')).toBeNull();
    expect(guardRedirect(accountById('finance')!, '/admin/partners')).toBeNull();
    expect(guardRedirect(accountById('admin')!, '/admin/partners')).toBe('/admin');
  });
  it('can only see its own partner', () => {
    expect(store.partnerId).toBe('bark');
  });
});
