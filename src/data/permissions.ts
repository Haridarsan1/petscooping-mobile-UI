import { Account, AppKind, Permission } from './accounts';

/** True when the account may do `action`. No account (signed out) can do nothing. */
export function can(account: Account | null | undefined, action: Permission): boolean {
  return !!account && account.permissions.includes(action);
}

/** The app a path belongs to: customer app, Care team (/pro), PawKeep team (/admin) or the partner store (/partner). */
export function appOfPath(pathname: string): AppKind {
  if (pathname === '/pro' || pathname.startsWith('/pro/')) return 'pro';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return 'admin';
  if (pathname === '/partner' || pathname.startsWith('/partner/')) return 'partner';
  return 'customer';
}

/** Pages anyone can open, signed in or not: the onboarding story and the sign-in page. */
export const PUBLIC_PATHS = ['/sign-in', '/welcome'];
export const isPublicPath = (pathname: string) => PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));

/** Routes inside an app that need a specific permission on top of the app itself. */
export const ROUTE_RULES: { prefix: string; action: Permission }[] = [
  { prefix: '/checkout', action: 'payment.manage' },
  { prefix: '/plan/manage', action: 'plan.edit' },
  { prefix: '/pets/new', action: 'pets.add' },
  { prefix: '/pets/pepper/farewell', action: 'farewell.manage' },
  { prefix: '/pro/apply', action: 'apply.submit' },
  { prefix: '/pro/programs', action: 'programs.create' },
  { prefix: '/pro/session', action: 'training.view' },
  { prefix: '/pro/vet', action: 'vet.view' },
  { prefix: '/pro/patients', action: 'vet.chart' },
  { prefix: '/pro/patient', action: 'vet.chart' },
  { prefix: '/pro/training', action: 'training.plan' },
  { prefix: '/pro/visit', action: 'route.view' },
  { prefix: '/admin/inbox', action: 'inbox.view' },
  { prefix: '/admin/lessons', action: 'lessons.edit' },
  { prefix: '/admin/customers', action: 'customers.view' },
  { prefix: '/admin/schedule', action: 'schedule.view' },
  { prefix: '/admin/staff', action: 'staff.view' },
  { prefix: '/admin/verification', action: 'verification.view' },
  { prefix: '/admin/programs', action: 'verification.view' },
  { prefix: '/admin/money', action: 'money.view' },
  { prefix: '/admin/partners', action: 'partners.view' },
  { prefix: '/partner', action: 'partner.store' },
  { prefix: '/admin/reports', action: 'reports.view' },
  { prefix: '/admin/farewell', action: 'farewell.cases' },
  { prefix: '/visits', action: 'visits.view' },
];

const matches = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix + '/');

/**
 * Route guard. Returns the path to redirect to, or null when the account may stay.
 * - signed out: anything except the public pages goes to /sign-in
 * - signed in: only the account's own app (customer, /pro or /admin), else that role's home
 * - some routes also need a permission (e.g. checkout needs payment.manage); the role's home is used then
 */
export function guardRedirect(account: Account | null, pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (!account) return isPublicPath(path) ? null : '/sign-in';
  if (isPublicPath(path)) return null;
  if (appOfPath(path) !== account.app) return account.home;
  // an applicant only has the application until Operations approves it: nothing else in the Pro app
  if (account.permissions.includes('apply.submit') && !account.permissions.includes('route.view') && !matches(path, '/pro/apply')) return account.home;
  if (/^\/pets\/[^/]+\/edit$/.test(path) && !can(account, 'pets.edit')) return account.home;
  if (/^\/pets\/[^/]+\/routine$/.test(path) && !can(account, 'routine.edit')) return account.home;
  const rule = ROUTE_RULES.find((r) => matches(path, r.prefix));
  // an admin-app role that opens an admin page it lacks the permission for stays put and sees a locked message (see lockedAdminPage)
  if (rule && !can(account, rule.action)) return account.app === 'admin' && appOfPath(path) === 'admin' ? null : account.home;
  return null;
}

const PAGE_NAME: Record<string, string> = {
  '/admin/inbox': 'Inbox', '/admin/lessons': 'Lesson studio', '/admin/customers': 'Customers', '/admin/schedule': 'Schedule', '/admin/staff': 'Staff and partners',
  '/admin/verification': 'Verification', '/admin/programs': 'Programs', '/admin/money': 'Money', '/admin/partners': 'Partners', '/admin/reports': 'Reports', '/admin/farewell': 'Farewell cases',
};
const WHO: Record<string, string> = { 'money.view': 'Owner and Finance roles', 'partners.view': 'Owner, Finance and Operations roles' };
/** For an admin-app role that may not open this admin page: the page name and who can. Null when the page is allowed or is not an admin page. */
export function lockedAdminPage(account: Account | null | undefined, pathname: string): { page: string; who: string; needs: string } | null {
  if (!account || account.app !== 'admin') return null;
  const path = pathname.replace(/\/+$/, '') || '/';
  if (appOfPath(path) !== 'admin') return null;
  const rule = ROUTE_RULES.find((r) => matches(path, r.prefix));
  if (!rule || can(account, rule.action)) return null;
  return { page: PAGE_NAME[rule.prefix] ?? 'This page', who: WHO[rule.action] ?? 'a role with access', needs: rule.action };
}
