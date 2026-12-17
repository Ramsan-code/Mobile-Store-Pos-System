import { canAccessPath, pageForPath } from '../../shared/employee-access.mjs';
import type { AccountProfile } from './firebaseAuth';

export type WorkspaceScope = 'counter' | 'history' | 'finance' | 'full' | `employee:${string}`;
export function accountHome(profile: AccountProfile, paths: string[]) {
  const priority = profile.role === 'cashier' ? ['/pos', ...paths] : paths;
  return priority.find((path) => canAccessPath(profile,path)) ?? '/settings';
}

export function accountScope(profile: AccountProfile, path: string): WorkspaceScope {
  const page = canAccessPath(profile,path) ? pageForPath(path)?.id : undefined;
  if (page && ['purchases','suppliers','supplier-returns','supplier-payments','supplier-statements'].includes(page)) return 'employee:account';
  if (page === 'products') return 'employee:catalog';
  if (page === 'pos') return 'counter';
  if (page === 'invoices') return 'history';
  if (page === 'finance') return 'finance';
  if (profile.role === 'admin') return ['leases','warranty'].includes(page ?? '') ? 'counter' : 'full';
  return `employee:${!page || page === 'shop' ? 'account' : page}`;
}
