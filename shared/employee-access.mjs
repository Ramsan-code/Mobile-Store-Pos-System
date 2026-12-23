// IDs and legacy profiles are deliberately explicit. Adding a registry entry never changes a legacy grant.
const page = (id, path, label, tamil, locked = false) => ({ id, path, label, tamil, locked });
const action = (id, scope, label, tamil, locked = false) => ({ id, scope, label, tamil, locked });

export const pages = [
  page('dashboard', '/', 'Dashboard', 'முகப்பு'),
  page('pos', '/pos', 'Point of Sale', 'விற்பனை'),
  page('products', '/products', 'Products, categories and subcategories', 'பொருட்கள், வகைகள் மற்றும் துணை வகைகள்'),
  page('inventory', '/inventory', 'Inventory', 'சரக்கு'),
  page('customers', '/customers', 'Customers and credit', 'வாடிக்கையாளர்கள் மற்றும் கடன்'),
  page('repairs', '/repairs', 'Repairs', 'பழுதுபார்ப்பு'),
  page('warranty', '/warranty', 'Warranty claims', 'உத்தரவாதக் கோரிக்கைகள்'),
  page('reloads', '/reloads', 'Mobile reloads', 'மொபைல் ரீலோட்'),
  page('leases', '/leases', 'Phone leasing', 'கைபேசி தவணை'),
  page('purchases','/purchases','Purchases','கொள்முதல்'),
  page('suppliers','/suppliers','Suppliers','வழங்குநர்கள்'),
  page('supplier-returns','/supplier-returns','Supplier returns','வழங்குநருக்குத் திருப்புதல்'),
  page('supplier-payments','/supplier-payments','Supplier payments','வழங்குநர் கொடுப்பனவுகள்'),
  page('supplier-statements','/supplier-statements','Supplier statements','வழங்குநர் கணக்கு அறிக்கைகள்'),
  page('finance', '/finance', 'Finance, income and expenses', 'நிதி, வரவு மற்றும் செலவு'),
  page('invoices', '/invoices', 'Invoices and sales history', 'விலைப்பட்டியல் மற்றும் விற்பனை வரலாறு'),
  page('reports', '/reports', 'Reports', 'அறிக்கைகள்'),
  page('employees', '/employees', 'Employees, payroll and advances', 'ஊழியர்கள், ஊதியம் மற்றும் முன்பணம்', true),
  page('accounts', '/users', 'Accounts and permissions', 'கணக்குகள் மற்றும் அனுமதிகள்', true),
  page('shop', '/settings', 'Business settings', 'வணிக அமைப்புகள்', true),
  page('backup', '/backup', 'Backup and restore', 'காப்புப்பிரதி மற்றும் மீட்டமைப்பு', true),
];

export const actions = [
  action('printer.test','shop','Run test prints and scanner checks','சோதனை அச்சு மற்றும் ஸ்கேனர் சோதனைகளை இயக்கு'),
  action('catalog.labels','products','Print barcode and price labels','பார்கோடு மற்றும் விலைச் சீட்டுகளை அச்சிடு'),
  action('catalog.create','products','Create products','பொருட்களை உருவாக்கு'),
  action('catalog.edit','products','Edit product details','பொருள் விவரங்களைத் திருத்து'),
  action('catalog.price','products','Change selling prices','விற்பனை விலைகளை மாற்று'),
  action('catalog.minimum.manage','products','Manage minimum selling prices','குறைந்தபட்ச விற்பனை விலைகளை நிர்வகி',true),
  action('catalog.minimum.view','products','View minimum selling prices','குறைந்தபட்ச விற்பனை விலைகளைப் பார்'),
  action('catalog.cost','products','View purchase costs','கொள்முதல் செலவுகளைப் பார்'),
  action('catalog.cost.write','products','Change purchase costs','கொள்முதல் செலவுகளை மாற்று'),
  action('catalog.delete','products','Delete unused products','பயன்படுத்தாத பொருட்களை நீக்கு'),
  action('catalog.archive','products','Archive and restore products','பொருட்களைக் காப்பகப்படுத்து அல்லது மீட்டமை'),
  action('catalog.categories','products','Manage categories and subcategories','வகைகள் மற்றும் துணை வகைகளை நிர்வகி'),
  action('catalog.media','products','Manage product images','பொருள் படங்களை நிர்வகி'),
  action('inventory.cost','inventory','View stock costs','சரக்கு செலவுகளைப் பார்'),
  action('inventory.cost.write','inventory','Change recorded device costs','சாதனங்களின் பதிவுசெய்த செலவுகளை மாற்று'),
  action('inventory.move','inventory','Record stock movements','சரக்கு நகர்வுகளைப் பதிவு செய்'),
  action('pos.sell','pos','Complete sales','விற்பனையை முடி'),
  action('pos.discount','pos','Use discounted prices and checkout discounts','தள்ளுபடி விலைகளையும் விற்பனைத் தள்ளுபடிகளையும் பயன்படுத்து'),
  action('pos.discount.bill','pos','Allow total bill discount','மொத்தக் கட்டணத் தள்ளுபடியை அனுமதி'),
  action('pos.discount.line','pos','Allow product discounts','பொருள் தள்ளுபடியை அனுமதி'),
  action('pos.discount.percent','pos','Allow percentage discounts','சதவீதத் தள்ளுபடியை அனுமதி'),
  action('pos.discount.fixed','pos','Allow fixed discounts','நிலையான தொகைத் தள்ளுபடியை அனுமதி'),
  action('pos.discount.adjust','pos','Allow reductions through price adjustment','விலை மாற்றத்தின் மூலம் தள்ளுபடியை அனுமதி'),
  action('pos.price.adjust','pos','Adjust the checkout selling price','விற்பனைத் திரையில் விலையை மாற்று'),
  action('pos.minimum.view','pos','View checkout minimum selling prices','விற்பனைத் திரையில் குறைந்தபட்ச விலைகளைப் பார்'),
  action('pos.profit','pos','View checkout gross profit','விற்பனை மொத்த இலாபத்தைப் பார்'),
  action('pos.request','pos','Request below-cost approval','செலவுக்குக் குறைந்த விற்பனைக்கு ஒப்புதல் கோரு'),
  action('pos.approve','pos','Approve below-cost sales','செலவுக்குக் குறைந்த விற்பனையை அங்கீகரி',true),
  action('pos.print','pos','Print sales receipts','விற்பனை ரசீதுகளை அச்சிடு'),
  action('pos.cost','pos','View checkout purchase costs','விற்பனைத் திரையில் கொள்முதல் செலவுகளைப் பார்'),
  action('invoices.print','invoices','Print invoices','விலைப்பட்டியலை அச்சிடு'),
  action('invoices.cost','invoices','View historical sale costs','முந்தைய விற்பனை செலவுகளைப் பார்'),
  action('customers.edit','customers','Create and edit customers','வாடிக்கையாளர்களை உருவாக்கு மற்றும் திருத்து'),
  action('customers.archive','customers','Archive and restore customers','வாடிக்கையாளர்களைக் காப்பகப்படுத்து அல்லது மீட்டமை'),
  action('customers.delete','customers','Delete unused customers','பயன்படுத்தாத வாடிக்கையாளர் பதிவுகளை நீக்கு'),
  action('customers.credit','customers','View credit ledgers','கடன் பேரேட்டைப் பார்'),
  action('customers.pay','customers','Record credit repayments','கடன் திருப்பிச் செலுத்தலைப் பதிவு செய்'),
  action('repairs.intake','repairs','Register repairs','பழுதுபார்ப்பைப் பதிவு செய்'),
  action('repairs.notes','repairs','Update repair details','பழுதுபார்ப்பு விவரங்களைத் திருத்து'),
  action('repairs.status','repairs','Update repair status','பழுதுபார்ப்பு நிலையை மாற்று'),
  action('repairs.cost','repairs','View internal repair costs','உள் பழுதுபார்ப்பு செலவுகளைப் பார்'),
  action('repairs.charge','repairs','Set repair charges','பழுதுபார்ப்புக் கட்டணத்தை அமை'),
  action('repairs.pay','repairs','Record repair payments','பழுதுபார்ப்புப் பணத்தைப் பதிவு செய்'),
  action('repairs.parts','repairs','Consume repair parts','பழுதுபார்ப்பு உதிரிபாகங்களைப் பயன்படுத்து'),
  action('repairs.print','repairs','Print repair receipts','பழுதுபார்ப்பு ரசீதுகளை அச்சிடு'),
  action('reloads.record','reloads','Record reloads','ரீலோடுகளைப் பதிவு செய்'),
  action('reloads.cost','reloads','View reload costs and profit','ரீலோட் செலவு மற்றும் இலாபத்தைப் பார்'),
  action('reloads.setup','reloads','Configure provider commission','நிறுவனக் கமிஷனை அமை',true),
  action('warranty.intake','warranty','Look up sales and register claims','விற்பனையைத் தேடி கோரிக்கைகளைப் பதிவு செய்'),
  action('warranty.inspect','warranty','Record inspection','ஆய்வைப் பதிவு செய்'),
  action('warranty.dispatch','warranty','Track supplier and service-centre custody','வழங்குநர் மற்றும் சேவை மையக் காவலைப் பதிவு செய்'),
  action('warranty.repair','warranty','Record warranty repair progress','உத்தரவாதப் பழுதுபார்ப்பு முன்னேற்றத்தைப் பதிவு செய்'),
  action('warranty.collect','warranty','Record readiness and collection','தயார் நிலையையும் ஒப்படைப்பையும் பதிவு செய்'),
  action('warranty.request','warranty','Request Owner approval','உரிமையாளர் ஒப்புதலைக் கோரு'),
  action('warranty.print','warranty','Print warranty receipts','உத்தரவாத ரசீதுகளை அச்சிடு'),
  action('warranty.approve','warranty','Approve coverage, stock, replacements and cancellations','உத்தரவாதம், சரக்கு, மாற்று மற்றும் ரத்துக்கு ஒப்புதல் அளி',true),
  action('warranty.verify','warranty','Approve historical warranty verification','முந்தைய உத்தரவாதச் சரிபார்ப்புக்கு ஒப்புதல் அளி',true),
  action('leases.create','leases','Create leases','தவணை ஒப்பந்தத்தை உருவாக்கு'),
  action('leases.pay','leases','Record lease repayments','தவணைத் தொகையைப் பதிவு செய்'),
  action('leases.print','leases','Print lease receipts and statements','தவணை ரசீதுகளையும் அறிக்கைகளையும் அச்சிடு'),
  action('leases.reverse','leases','Reverse lease repayments','தவணைத் தொகை பதிவைத் திருப்புக',true),
  action('purchases.draft','purchases','Prepare purchase drafts','கொள்முதல் வரைவுகளைத் தயாரி'),
  action('purchases.imei','purchases','Enter purchase IMEIs','கொள்முதல் IMEI எண்களை உள்ளிடு'),
  action('purchases.inspect','purchases','Record device inspections','சாதன ஆய்வைப் பதிவு செய்'),
  action('purchases.cost','purchases','View purchase costs','கொள்முதல் செலவுகளைப் பார்'),
  action('purchases.confirm','purchases','Confirm purchases and stock','கொள்முதலையும் இருப்பையும் உறுதி செய்',true),
  action('purchases.reverse','purchases','Reverse purchases','கொள்முதலைத் திரும்பப்பெறு',true),
  action('purchases.ownership','purchases','Verify ownership and view restricted evidence','உரிமையையும் பாதுகாக்கப்பட்ட சான்றுகளையும் சரிபார்',true),
  action('suppliers.edit','suppliers','Manage suppliers','வழங்குநர்களை நிர்வகி',true),
  action('suppliers.balance','suppliers','View supplier balances','வழங்குநர் நிலுவைகளைப் பார்'),
  action('supplier-returns.request','supplier-returns','Prepare supplier returns','திருப்புதல் கோரிக்கைகளைத் தயாரி'),
  action('supplier-returns.cost','supplier-returns','View return costs','திருப்புதல் செலவுகளைப் பார்'),
  action('supplier-returns.approve','supplier-returns','Approve and dispatch returns','திருப்புதலை அங்கீகரித்து அனுப்பு',true),
  action('supplier-returns.resolve','supplier-returns','Confirm supplier resolutions','வழங்குநர் தீர்வுகளை உறுதி செய்',true),
  action('supplier-payments.history','supplier-payments','View supplier payment history','வழங்குநர் கொடுப்பனவு வரலாற்றைப் பார்'),
  action('supplier-payments.print','supplier-payments','Print payment vouchers','கொடுப்பனவு சான்றை அச்சிடு'),
  action('supplier-payments.post','supplier-payments','Post or reverse supplier payments','வழங்குநர் கொடுப்பனவைப் பதிவு செய் அல்லது திருப்பு',true),
  action('supplier-statements.print','supplier-statements','Print supplier statements','வழங்குநர் கணக்கு அறிக்கையை அச்சிடு'),
  action('finance.income','finance','Record income','வரவைப் பதிவு செய்'),
  action('finance.expense','finance','Record expenses','செலவைப் பதிவு செய்'),
  action('finance.export','finance','Export finance records','நிதிப் பதிவுகளை ஏற்றுமதி செய்'),
  action('finance.correct','finance','Correct financial entries','நிதிப் பதிவுகளைச் சரிசெய்',true),
  action('reports.export','reports','Export reports','அறிக்கைகளை ஏற்றுமதி செய்'),
  action('reports.cost','reports','View historical costs and profit','முந்தைய செலவுகளையும் இலாபத்தையும் பார்'),
  action('reports.financial','reports','View financial totals','நிதி மொத்தங்களைப் பார்'),
  action('backup.restore','backup','Restore a backup','காப்புப்பிரதியை மீட்டமை',true),
];

const byId = new Map([
  ...pages.map((entry) => ['page.' + entry.id, entry]),
  ...actions.map((entry) => [entry.id, entry]),
]);
export const employeeRoles = ['manager','cashier','repairer'];
const cashierBase = ['page.pos','pos.sell','pos.discount','pos.request','pos.print','page.invoices','invoices.print',
  'page.repairs','repairs.intake','repairs.print','page.reloads','reloads.record'];
const repairerBase = ['page.dashboard','page.customers','page.repairs','repairs.intake','repairs.notes','repairs.status','repairs.print'];
const managerBase = [...cashierBase, 'page.dashboard','page.products','page.inventory','page.customers','page.reports','page.warranty',
  'catalog.create','catalog.edit','catalog.price','catalog.cost','catalog.cost.write','catalog.delete','catalog.archive','catalog.categories','catalog.media',
  'inventory.cost','inventory.cost.write','inventory.move','pos.cost','invoices.cost','customers.edit','customers.archive','customers.delete','customers.credit','customers.pay',
  'repairs.notes','repairs.status','repairs.cost','repairs.charge','repairs.pay','repairs.parts',
  'reloads.cost','reports.export','reports.financial','reports.cost','warranty.intake','warranty.inspect','warranty.dispatch',
  'warranty.repair','warranty.collect','warranty.request','warranty.print'];
const legacy = { manager: managerBase, cashier: cashierBase, repairer: [] };
const templates = { manager: managerBase, cashier: [...cashierBase,'page.dashboard','page.products','page.customers'], repairer: repairerBase };

export function delegable(role, id) {
  const entry = byId.get(id);
  return employeeRoles.includes(role) && !!entry && !entry.locked &&
    !((role === 'cashier' || role === 'repairer') && (id === 'page.warranty' || entry.scope === 'warranty'));
}

export function normalizeGrants(role, values) {
  const known = new Set(Array.isArray(values) ? values.filter((id) => delegable(role, id)) : []);
  return [...known].filter((id) => {
    const entry = byId.get(id);
    return (id === 'printer.test' || !entry.scope || known.has('page.' + entry.scope)) &&
      (id !== 'reports.cost' || known.has('reports.financial')) &&
      (id !== 'inventory.cost.write' || known.has('inventory.cost')) &&
      (id !== 'catalog.cost.write' || known.has('catalog.cost')) &&
      (id !== 'customers.pay' || known.has('customers.credit')) &&
      (id !== 'repairs.parts' || known.has('repairs.cost'));
  }).sort();
}

export function suggestedTemplate(role) {
  return normalizeGrants(role, Object.hasOwn(templates, role) ? templates[role] : []);
}

export function effectiveGrants(profile) {
  if (profile.role === 'admin') return [...byId.keys()].sort();
  const ids = Object.hasOwn(profile, 'access') ? profile.access?.grants
    : Array.isArray(profile.permissions) ? profile.permissions
    : Object.hasOwn(legacy, profile.role) ? legacy[profile.role] : [];
  return normalizeGrants(profile.role, ids);
}

export function accessVersion(profile) {
  return Number.isSafeInteger(profile.access?.version) && profile.access.version >= 0 ? profile.access.version : 0;
}

export function hasAccess(profile, permission) {
  return byId.has(permission) && effectiveGrants(profile).includes(permission);
}

export function pageForPath(path) {
  const normalized = path.toLowerCase().replace(/\/+$/, '') || '/';
  const base = normalized.replace(/^(\/(?:leases|warranty))\/[^/]+$/, '$1');
  return pages.find((entry) => entry.path === base);
}

export function canAccessPath(profile, path) {
  const normalized = path.toLowerCase().replace(/\/+$/, '') || '/';
  if (['/login','/settings'].includes(normalized)) return true;
  const entry = pageForPath(path);
  return !!entry && hasAccess(profile, 'page.' + entry.id);
}

export const warrantyPermissions = Object.freeze({
  create:'warranty.intake', edit:'warranty.intake', inspect:'warranty.inspect',
  dispatch:'warranty.dispatch', 'receive-back':'warranty.dispatch', repair:'warranty.repair',
  ready:'warranty.collect', collect:'warranty.collect', 'plan-replacement':'warranty.request',
  request:'warranty.request', 'verify-request':'warranty.request', coverage:'warranty.approve',
  cancel:'warranty.approve', approval:'warranty.approve', 'verify-decide':'warranty.verify', 'verify-correct':'warranty.verify',
});
