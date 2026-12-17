import { canAccessPath } from './employee-access.mjs';

const counter = ['checkout', 'invoices', 'repairs', 'reloads'];
const operations = [...counter, 'dashboard', 'catalog', 'customers', 'reports', 'media:product', 'warranty:manage'];
const owner = [...operations, 'finance', 'staff', 'accounts', 'backup', 'shop', 'media:branding'];

export const roles = Object.freeze({
  admin: Object.freeze(owner),
  manager: Object.freeze(operations),
  cashier: Object.freeze(counter),
  repairer: Object.freeze([]),
});

export function permits(role, permission) {
  return Object.hasOwn(roles, role) && roles[role].includes(permission);
}

export function canVisit(role, path) {
  return canAccessPath({ role },path);
}
