import type { Branding, Database, InvoiceBrand, InvoiceSettings, Product, ShopSettings, UserRole } from '../types/database';

export const defaultBranding: Branding = {
  logoId: null, backgrounds: [], activeBackground: null, enabled: true,
  opacity: 0.65, blur: 0, position: 'center', overlay: 0.25,
  primary: '#126348', secondary: '#102e25', accent: '#f2c54b',
};
export const defaultInvoice: InvoiceSettings = {
  useShopLogo: true, logoId: null, footer: '', thanks: '',
  showPhone: true, showEmail: true, showAddress: true,
};
export const defaultProfile = {
  shopName: 'Gunam Mobile', phone: '+94 11 234 5678',
  address: 'No. 42, Main Street, Colombo 04, Sri Lanka', secondaryPhone: '', additionalPhones: [], email: '',
};

export function invoiceBrand(settings: ShopSettings): InvoiceBrand {
  const { invoice } = settings;
  return {
    shopName: settings.shopName,
    phones: invoice.showPhone ? [settings.phone, settings.secondaryPhone, ...settings.additionalPhones].filter(Boolean) : [],
    email: invoice.showEmail ? settings.email : '',
    address: invoice.showAddress ? settings.address : '',
    logoId: invoice.useShopLogo ? settings.branding.logoId : invoice.logoId,
    footer: invoice.footer, thanks: invoice.thanks,
  };
}

export const legacyInvoiceBrand = {
  shopName: 'Gunam Mobile', phones: [defaultProfile.phone], address: defaultProfile.address,
  email: '', logoId: null, footer: '', thanks: '',
};

export function tracksUnits(product: Product) {
  return product.serialized ?? product.category === 'Mobile Phones';
}

export function canOpen(role: UserRole | undefined, path: string) {
  if (/^\/warranty(?:\/[^/]+)?\/?$/i.test(path)) return role === 'admin' || role === 'manager';
  if (/^\/leases(?:\/[^/]+)?\/?$/i.test(path)) return role === 'admin';
  if (path === '/settings' || path === '/' || path === '/login') return true;
  if (['/pos', '/customers', '/repairs', '/reloads', '/invoices'].includes(path)) return !!role;
  if (['/products', '/inventory', '/finance', '/reports'].includes(path)) return role === 'admin' || role === 'manager';
  return role === 'admin';
}

export function audited(db: Database, action: string, target?: string): Database {
  return { ...db, auditLogs: [...db.auditLogs, { id: crypto.randomUUID(), action, target, at: new Date().toISOString() }] };
}

export function validPhone(phone: string) {
  const compact = phone.replace(/[\s().-]/g, '');
  if (compact.startsWith('+94')) return /^\+94[1-9]\d{8}$/.test(compact);
  if (compact.startsWith('0') && !compact.startsWith('00')) return /^0[1-9]\d{8}$/.test(compact);
  return /^(?:\+|00)?[1-9]\d{6,14}$/.test(compact);
}

function luminance(hex: string) {
  const channels = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  return channels.reduce((sum, value, index) =>
    sum + [0.2126, 0.7152, 0.0722][index] * (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4), 0);
}

export function brandPalette(branding: Branding) {
  const safe = (key: 'primary' | 'secondary' | 'accent') =>
    /^#[0-9a-f]{6}$/i.test(branding[key]) ? branding[key] : defaultBranding[key];
  const dark = (key: 'primary' | 'secondary') => luminance(safe(key)) <= 0.16 ? safe(key) : defaultBranding[key];
  const secondary = dark('secondary');
  const accent = safe('accent');
  return {
    '--custom-primary': dark('primary'), '--custom-secondary': secondary,
    '--custom-accent': accent, '--custom-accent-text': luminance(accent) > 0.179 ? '#000000' : '#ffffff',
  };
}
