const counter = ['checkout', 'invoices', 'repairs', 'reloads'];
const operations = [...counter, 'dashboard', 'catalog', 'customers', 'reports', 'media:product', 'warranty:manage'];
const owner = [...operations, 'finance', 'staff', 'accounts', 'backup', 'shop', 'media:branding'];

export const roles = Object.freeze({
  admin: Object.freeze(owner),
  manager: Object.freeze(operations),
  cashier: Object.freeze(counter),
});

export function permits(role, permission) {
  return Object.hasOwn(roles, role) && roles[role].includes(permission);
}

const routes = new Map([
  ['/', 'dashboard'], ['/pos', 'checkout'], ['/invoices', 'invoices'], ['/repairs', 'repairs'], ['/warranty', 'warranty:manage'],
  ['/reloads', 'reloads'], ['/products', 'catalog'], ['/inventory', 'catalog'],
  ['/customers', 'customers'], ['/leases', 'finance'], ['/finance', 'finance'], ['/reports', 'reports'],
  ['/employees', 'staff'], ['/users', 'accounts'], ['/backup', 'backup'],
]);

export function canVisit(role, path) {
  const normalized = path.toLowerCase().replace(/\/+$/, '') || '/';
  return normalized === '/login' || normalized === '/settings' || permits(role, routes.get(normalized.replace(/^(\/(?:leases|warranty))\/[^/]+$/, '$1')));
}
