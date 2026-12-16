import { isDeepStrictEqual } from 'node:util';
import { AtlasError } from '../atlas/connection.mjs';
import { collections, minor } from '../atlas/schema.mjs';
import { requirePermission } from './identity.mjs';
import { permits } from '../../shared/permissions.mjs';

const writes = {
  categories: 'catalog', products: 'catalog', stockUnits: 'catalog', stockMovements: 'catalog',
  customers: 'customers', payments: 'customers', repairs: 'repairs', reloads: 'reloads',
  incomes: 'finance', expenses: 'finance', employees: 'staff', salaryPayments: 'staff',
};

export function visibleSale(sale, role) {
  if (!sale || role === 'admin') return sale;
  const { lease: _lease, ...projection } = sale;
  if (role !== 'cashier' || !sale.items) return projection;
  const { lossApproval: _lossApproval, ...visible } = projection;
  return { ...visible, items: sale.items.map(({ unitCost, ...line }) => line) };
}

export function visibleWorkspace(database, role) {
  const view = { ...database, users: [], auditLogs: [] };
  if (role === 'admin') return view;
  Object.assign(view, { employees: [], salaryPayments: [], suppliers: [], returns: [] });
  if (role === 'manager') return {
    ...view, sales:database.sales.map((sale)=>visibleSale(sale,role)),
    payments:database.payments.map((row)=>{
      if (!row.components) return row;
      const { actor,at,reference,notes,reason,allocations,reversalKind,...visible }=row;
      return visible;
    }),
  };
  return {
    ...view, incomes: [], expenses: [], payments: [], stockMovements: [],
    customers: database.customers.map((row) => ({ ...row, email: '', ...(row.address === undefined ? {} : { address: '' }) })),
    products: database.products.map((row) => ({ ...row, costPrice: 0 })),
    stockUnits: database.stockUnits.map((row) => ({ ...row, costPrice: 0 })),
    repairs: database.repairs.map(({ parts, ...row }) => ({ ...row, estimatedCost: 0, actualCost: 0 })),
    reloads: database.reloads.map((row) => ({ ...row, providerCost: 0, profit: 0 })),
    sales: database.sales.map((row) => visibleSale(row, role)),
  };
}

function deny() { throw new AtlasError(403, 'forbidden'); }

export async function authorizedUpdate(current, proposed, profile, verifyMedia) {
  const visible = visibleWorkspace(current, profile.role);
  if (!proposed || Object.keys(proposed).length !== Object.keys(visible).length ||
      Object.keys(visible).some((key) => !Object.hasOwn(proposed, key)) ||
      proposed.schemaVersion !== current.schemaVersion) throw new AtlasError(422, 'invalid');
  const next = { ...current };
  const actions = [];
  if (!isDeepStrictEqual(proposed.settings, visible.settings)) {
    requirePermission(profile, 'shop');
    next.settings = proposed.settings;
    actions.push('shop_profile_changed');
  }
  for (const key of Object.keys(collections)) {
    const rows = proposed[key];
    if (!Array.isArray(rows) || rows.some((row) => !row || typeof row.id !== 'string')) throw new AtlasError(422, 'invalid');
    // Existing demo UI appends local audit events. Only server-generated events are persisted here.
    if (key === 'auditLogs' || isDeepStrictEqual(rows, visible[key])) continue;
    if (key === 'media') {
      const stored = new Map(current.media.map((row) => [row.id, row]));
      for (const row of rows) {
        const previous = stored.get(row.id);
        if (isDeepStrictEqual(row, previous)) continue;
        if (previous && previous.purpose !== row.purpose) deny();
        requirePermission(profile, row.purpose === 'product' ? 'media:product' : 'media:branding');
        if (row.storageProvider === 'hybrid') await verifyMedia(row);
      }
      next.media = rows;
      actions.push('media_reference_changed');
    } else if (key === 'customers' && profile.role === 'cashier') {
      const stored = new Map(current.customers.map((row) => [row.id, row]));
      if (rows.length !== current.customers.length) deny();
      next.customers = rows.map((row, index) => {
        const original = stored.get(row.id);
        if (!original || !isDeepStrictEqual(row, { ...visible.customers[index], outstanding: row.outstanding })) deny();
        if (minor(row.outstanding) < minor(original.outstanding)) deny();
        return { ...original, outstanding: row.outstanding };
      });
    } else {
      if (!writes[key]) deny();
      requirePermission(profile, writes[key]);
      if (profile.role === 'cashier' && (key === 'repairs' || key === 'reloads')) {
        const stored = new Map(current[key].map((row) => [row.id, row]));
        const projection = new Map(visible[key].map((row) => [row.id, row]));
        next[key] = rows.map((row) => {
          const original = stored.get(row.id);
          if (key === 'reloads' && original) {
            if (!isDeepStrictEqual(row, projection.get(row.id))) deny();
            return original;
          }
          if (key === 'repairs') {
            if (original) {
              if (!isDeepStrictEqual(row, projection.get(row.id))) deny();
              return original;
            }
            if (row.estimatedCost !== 0 || row.actualCost !== 0 || row.status !== 'Received' || row.parts !== undefined) deny();
            return row;
          }
          return row;
        });
      } else if (key==='payments' && profile.role==='manager') {
        const original=new Map(current.payments.filter((row)=>row.components).map((row)=>[row.id,row]));
        const projected=new Map(visible.payments.map((row)=>[row.id,row]));
        next.payments=rows.map((row)=>{
          if (!original.has(row.id)) return row;
          if (!isDeepStrictEqual(projected.get(row.id),row)) deny();
          return original.get(row.id);
        });
      } else next[key] = rows;
      if (key === 'products' && rows.some((row) => {
        const old = current.products.find((item) => item.id === row.id);
        return ['unitPrice', 'creditPrice', 'discountPrice'].some((field) => row[field] !== old?.[field]);
      })) actions.push('product_price_changed');
      if (key === 'stockMovements') actions.push('stock_adjusted');
    }
  }
  if (!permits(profile.role, 'shop') && next.products.some((row) => row.imageId && !next.media.some((image) => image.id === row.imageId && image.purpose === 'product'))) {
    // Preserve pre-existing assignments while requiring product-purpose media on new links.
    if (next.products.some((row) => row.imageId !== current.products.find((old) => old.id === row.id)?.imageId &&
        row.imageId && !next.media.some((image) => image.id === row.imageId && image.purpose === 'product'))) deny();
  }
  return { next, actions: [...new Set(actions.length ? actions : ['workspace_saved'])] };
}
