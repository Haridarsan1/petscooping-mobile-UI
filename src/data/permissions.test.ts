import { ACCOUNTS, Permission, accountById } from './accounts';
import { appOfPath, can, guardRedirect, lockedAdminPage } from './permissions';
import { getAccount, lastOf, resetSession, sessionStore, signIn, signOut, switchAccount } from './session';

const A = (id: string) => accountById(id)!;
const allowed = (id: string): Permission[] => ACCOUNTS.find((a) => a.id === id)!.permissions;

describe('can(): every role', () => {
  it('maya (owner) controls plan, payment, pets, members and her account', () => {
    for (const p of ['plan.view', 'plan.edit', 'payment.manage', 'pets.add', 'pets.remove', 'members.invite', 'account.delete', 'visits.view', 'lessons.view', 'chat.use'] as Permission[]) {
      expect(can(A('maya'), p)).toBe(true);
    }
    expect(can(A('maya'), 'admin.access')).toBe(false);
    expect(can(A('maya'), 'route.view')).toBe(false);
  });
  it('alex (household member) can view and chat but cannot change plan, payment or remove pets', () => {
    for (const p of ['plan.view', 'visits.view', 'lessons.view', 'chat.use'] as Permission[]) expect(can(A('alex'), p)).toBe(true);
    for (const p of ['plan.edit', 'payment.manage', 'pets.remove', 'pets.add', 'members.invite', 'account.delete'] as Permission[]) expect(can(A('alex'), p)).toBe(false);
  });
  it('ruth (owner, Lee) has the same owner powers as maya', () => {
    expect(allowed('ruth')).toEqual(allowed('maya'));
    expect(A('ruth').householdId).toBe('lee');
  });
  it('pro-a07 can run the route and complete visits only', () => {
    expect(can(A('pro-a07'), 'route.view')).toBe(true);
    expect(can(A('pro-a07'), 'visit.complete')).toBe(true);
    for (const p of ['homework.assign', 'vaccine.add', 'plan.edit', 'admin.access', 'inbox.view'] as Permission[]) expect(can(A('pro-a07'), p)).toBe(false);
  });
  it('trainer-t01 adds notes and assigns homework, nothing clinical', () => {
    for (const p of ['training.view', 'training.notes', 'homework.assign'] as Permission[]) expect(can(A('trainer-t01'), p)).toBe(true);
    for (const p of ['vaccine.add', 'vet.notes', 'visit.complete', 'plan.edit'] as Permission[]) expect(can(A('trainer-t01'), p)).toBe(false);
  });
  it('vet-v03 adds visit notes and vaccine records, cannot assign homework', () => {
    for (const p of ['vet.view', 'vet.notes', 'vaccine.add'] as Permission[]) expect(can(A('vet-v03'), p)).toBe(true);
    for (const p of ['homework.assign', 'training.notes', 'visit.complete', 'admin.access'] as Permission[]) expect(can(A('vet-v03'), p)).toBe(false);
  });
  it('coordinator: inbox, issues, farewell cases; pricing, service areas and storm mode are locked', () => {
    for (const p of ['admin.access', 'inbox.view', 'chat.reply', 'issues.manage', 'farewell.cases', 'dispatch.view'] as Permission[]) expect(can(A('coordinator'), p)).toBe(true);
    for (const p of ['pricing.edit', 'areas.edit', 'storm.toggle', 'lessons.edit'] as Permission[]) expect(can(A('coordinator'), p)).toBe(false);
  });
  it('admin has the full operations panel', () => {
    for (const p of ['admin.access', 'dispatch.view', 'inbox.view', 'chat.reply', 'storm.toggle', 'pricing.edit', 'areas.edit', 'lessons.edit'] as Permission[]) expect(can(A('admin'), p)).toBe(true);
    expect(can(A('admin'), 'plan.edit')).toBe(false);
  });
  it('signed out can do nothing', () => {
    expect(can(null, 'plan.view')).toBe(false);
  });
  it('staff are roles or IDs, never invented names', () => {
    const staff = ACCOUNTS.filter((a) => a.app !== 'customer').map((a) => a.name);
    expect(staff).toEqual(['Pro A-07', 'Groomer G-02', 'Pro N-01', 'Trainer T-01', 'Independent vet V-03', 'Care Coordinator', 'Operations admin', 'Owner', 'Finance', 'Partner store']);
    expect(JSON.stringify(ACCOUNTS).toLowerCase()).not.toContain('partner vet');
  });
});

describe('guardRedirect', () => {
  it('sends signed-out visitors to /sign-in, except the public pages', () => {
    expect(guardRedirect(null, '/')).toBe('/sign-in');
    expect(guardRedirect(null, '/services')).toBe('/sign-in');
    expect(guardRedirect(null, '/pro')).toBe('/sign-in');
    expect(guardRedirect(null, '/admin/inbox')).toBe('/sign-in');
    expect(guardRedirect(null, '/sign-in')).toBeNull();
    expect(guardRedirect(null, '/welcome')).toBeNull();
  });
  it('keeps customers in the customer app and sends them home otherwise', () => {
    for (const id of ['maya', 'alex', 'ruth']) {
      expect(guardRedirect(A(id), '/')).toBeNull();
      expect(guardRedirect(A(id), '/services/yard')).toBeNull();
      expect(guardRedirect(A(id), '/profile')).toBeNull();
      expect(guardRedirect(A(id), '/pro')).toBe('/');
      expect(guardRedirect(A(id), '/admin')).toBe('/');
    }
  });
  it('lets staff open only their own app', () => {
    expect(guardRedirect(A('pro-a07'), '/pro')).toBeNull();
    expect(guardRedirect(A('pro-a07'), '/pro/visit/s2')).toBeNull();
    expect(guardRedirect(A('pro-a07'), '/')).toBe('/pro');
    expect(guardRedirect(A('pro-a07'), '/admin')).toBe('/pro');
    expect(guardRedirect(A('coordinator'), '/admin/inbox')).toBeNull();
    expect(guardRedirect(A('coordinator'), '/')).toBe('/admin/inbox');
    expect(guardRedirect(A('admin'), '/pro')).toBe('/admin');
  });
  it('applies per-route permissions', () => {
    expect(guardRedirect(A('alex'), '/checkout')).toBe('/');
    expect(guardRedirect(A('alex'), '/plan/manage')).toBe('/');
    expect(guardRedirect(A('maya'), '/checkout')).toBeNull();
    expect(guardRedirect(A('trainer-t01'), '/pro/session/ts2')).toBeNull();
    expect(guardRedirect(A('vet-v03'), '/pro/session/ts2')).toBe('/pro');
    expect(guardRedirect(A('trainer-t01'), '/pro/vet/vv1')).toBe('/pro');
    expect(guardRedirect(A('vet-v03'), '/pro/vet/vv1')).toBeNull();
    expect(guardRedirect(A('pro-a07'), '/pro/visit/s2')).toBeNull();
    expect(guardRedirect(A('trainer-t01'), '/pro/visit/s2')).toBe('/pro');
    expect(guardRedirect(A('admin'), '/admin/lessons')).toBeNull();
    // an admin-app role opening a page it may not use stays put and sees a locked message
    expect(guardRedirect(A('coordinator'), '/admin/lessons')).toBeNull();
    expect(lockedAdminPage(A('coordinator'), '/admin/lessons')).toMatchObject({ page: 'Lesson studio' });
    expect(guardRedirect(A('maya'), '/admin/lessons')).toBe('/');
  });
  it('lands every account on a route its own guard accepts', () => {
    for (const a of ACCOUNTS) {
      expect(guardRedirect(a, a.home)).toBeNull();
      expect(appOfPath(a.home)).toBe(a.app);
    }
  });
});

describe('admin ops pages', () => {
  it('coordinator and admin open customers, schedule, staff and reports; customers and staff roles do not', () => {
    for (const path of ['/admin/customers', '/admin/customers/rivera', '/admin/schedule', '/admin/staff', '/admin/staff/pro-a07', '/admin/reports', '/admin/farewell']) {
      expect(guardRedirect(A('coordinator'), path)).toBeNull();
      expect(guardRedirect(A('admin'), path)).toBeNull();
      expect(guardRedirect(A('maya'), path)).toBe('/');
      expect(guardRedirect(A('pro-a07'), path)).toBe('/pro');
    }
  });
  it('only the admin may reassign, invite staff, edit pricing and service areas', () => {
    for (const p of ['schedule.reassign', 'staff.invite', 'pricing.edit', 'areas.edit'] as Permission[]) {
      expect(can(A('admin'), p)).toBe(true);
      expect(can(A('coordinator'), p)).toBe(false);
    }
    for (const p of ['customers.message', 'customers.note', 'customers.reschedule', 'farewell.cases'] as Permission[]) expect(can(A('coordinator'), p)).toBe(true);
  });
});

describe('session', () => {
  beforeEach(() => resetSession());
  it('signs in, switches and signs out while remembering the last account', () => {
    expect(getAccount()).toBeNull();
    signIn('maya');
    expect(getAccount()?.id).toBe('maya');
    switchAccount('pro-a07');
    expect(getAccount()?.id).toBe('pro-a07');
    signOut();
    expect(getAccount()).toBeNull();
    expect(lastOf()).toBe('pro-a07');
  });
  it('resetSession forgets everyone including welcome back', () => {
    signIn('ruth');
    resetSession();
    expect(sessionStore.get()).toEqual({ accountId: null, lastAccountId: null, switchingTo: null });
  });
  it('persists to localStorage when it exists and survives it being blocked', () => {
    const mem: Record<string, string> = {};
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => mem[k] ?? null,
      setItem: (k: string, v: string) => { mem[k] = v; },
      removeItem: (k: string) => { delete mem[k]; },
    };
    signIn('alex');
    expect(JSON.parse(Object.values(mem)[0])).toEqual({ accountId: 'alex', lastAccountId: 'alex' });
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
      removeItem: () => { throw new Error('blocked'); },
    };
    expect(() => signIn('maya')).not.toThrow();
    expect(getAccount()?.id).toBe('maya');
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });
});

describe('applicants and programs', () => {
  it('an applicant only has the application until approved', () => {
    expect(guardRedirect(A('pro-n01'), '/pro/apply')).toBeNull();
    for (const path of ['/pro', '/pro/schedule', '/pro/visit/s2', '/pro/programs', '/admin', '/']) expect(guardRedirect(A('pro-n01'), path)).toBe('/pro/apply');
  });
  it('nobody else opens the application', () => {
    for (const id of ['pro-a07', 'trainer-t01', 'vet-v03']) expect(guardRedirect(A(id), '/pro/apply')).toBe('/pro');
  });
  it('trainers and vets create programs; Care Pros and applicants cannot', () => {
    expect(guardRedirect(A('trainer-t01'), '/pro/programs')).toBeNull();
    expect(guardRedirect(A('vet-v03'), '/pro/programs')).toBeNull();
    expect(guardRedirect(A('pro-a07'), '/pro/programs')).toBe('/pro');
  });
  it('only the Operations admin reviews programs; the coordinator can view the queue', () => {
    expect(can(A('admin'), 'programs.review')).toBe(true);
    expect(can(A('coordinator'), 'programs.review')).toBe(false);
    expect(guardRedirect(A('coordinator'), '/admin/programs')).toBeNull();
    expect(guardRedirect(A('trainer-t01'), '/admin/programs')).toBe('/pro');
  });
});

describe('Money', () => {
  it('only the Owner and Finance roles see it', () => {
    for (const id of ['bizowner', 'finance']) { expect(can(A(id), 'money.view')).toBe(true); expect(guardRedirect(A(id), '/admin/money')).toBeNull(); }
    for (const id of ['admin', 'coordinator']) { expect(can(A(id), 'money.view')).toBe(false); expect(guardRedirect(A(id), '/admin/money')).toBeNull(); expect(lockedAdminPage(A(id), '/admin/money')).toMatchObject({ page: 'Money', who: 'Owner and Finance roles' }); }
    for (const id of ['maya', 'pro-a07', 'trainer-t01', 'vet-v03']) expect(guardRedirect(A(id), '/admin/money')).toBe(A(id)!.home);
  });
  it('Finance lands on Money and cannot approve credentials or edit pricing', () => {
    expect(A('finance')!.home).toBe('/admin/money');
    for (const p of ['verification.approve', 'pricing.edit', 'programs.review', 'storm.toggle'] as Permission[]) { expect(can(A('finance'), p)).toBe(false); expect(can(A('bizowner'), p)).toBe(false); }
  });
});
