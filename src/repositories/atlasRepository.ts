import type { DiscountAdjustment } from '../../shared/checkout-pricing.mjs';
import type { Claim,ClaimFilters,ClaimPage,Verification,WarrantyCommand,WarrantyResult } from '../types/warranty';
import type { LookupTarget } from '../../shared/warranty-workflow.mjs';
import type { LeaseCommand, LeaseFilters, LeaseList, LeaseOperation, LeaseSale } from '../../shared/phone-leasing.mjs';
import type { PaymentRecord } from '../types/database';
import type { FinancePage, FinancePerson, FinanceQuery } from '../../shared/finance-ledger.mjs';
import type { Customer, Database, MediaRecord, PaymentMethod, PriceType, Product, SaleRecord, StockUnit } from '../types/database';

export class AtlasRequestError extends Error {
  constructor(public code: string, public product?: string) { super(code); }
}
export interface CheckoutRequest {
  lines: { productId: string; unitId?: string; quantity: number; priceType?: PriceType; priceOverride?: number; lineDiscount?: DiscountAdjustment; pricingVersion?: number }[];
  customerId: string;
  method: PaymentMethod;
  discount?: number;
  billDiscount?: DiscountAdjustment;
  paid: number;
  lossApprovalReason?: string;
}
const pendingKey = 'pos-atlas-pending-checkout-v1';
const counterSections = ['categories', 'products', 'stockUnits', 'customers', 'media'] as const;
type CounterSection = typeof counterSections[number];
type LegacyReceipt = { database: Database; sale: SaleRecord };
export type CounterReceipt = {
  version: 1; revision: number; sale: SaleRecord; media: MediaRecord | null;
  changes: {
    products: Pick<Product, 'id' | 'stock'>[];
    stockUnits: Pick<StockUnit, 'id' | 'status'>[];
    customers: Pick<Customer, 'id' | 'outstanding'>[];
  } | null;
};
export type CounterWorkspace = { database: Database; saleCount: number };
type WorkspaceRoot = Pick<Database, 'schemaVersion' | 'revision' | 'settings'>;
function emptyWorkspace(root: WorkspaceRoot): Database {
  const { schemaVersion, revision, settings } = root;
  return { schemaVersion, revision, settings, categories: [], products: [], stockUnits: [], customers: [], media: [],
    users: [], employees: [], suppliers: [], stockMovements: [], sales: [], payments: [], returns: [],
    expenses: [], incomes: [], repairs: [], reloads: [], salaryPayments: [], auditLogs: [] };
}
export type CatalogueFilters = { parent:string;child:string;query:string;page:number;size:10|25|50;missingMinimum:boolean;unassigned:boolean };
export type CataloguePage = { revision:number;count:number;page:number;records:Product[];media:MediaRecord[] };
export type CatalogueCounts = { revision:number;total:number;counts:Record<string,number>;unassigned?:number };
export type HistoryAction = 'sales' | 'payments' | 'customers' | 'units';
export type HistoryPage<T> = { version: 1; revision: number; records: T[]; next: string | null };
export type HistoricalInvoice = {
  version: 1; sale: SaleRecord; media: MediaRecord | null; legacyBrand?: SaleRecord['invoiceBrand'];
  units: Pick<StockUnit, 'id' | 'imei' | 'serialNumber'>[]; customer: Customer | null; balanceAtSale: number;
};

export function atlasConnection(credential: string | (() => Promise<string>), uid?: string) {
  const getToken = async () => typeof credential === 'string' ? credential : await credential();
  let expectedRole: string | undefined;
  let permissionVersion: number | undefined;
  const checkoutKey = uid ? pendingKey + ':' + uid : pendingKey;
  async function send<T>(action: string, input?: unknown, signal?: AbortSignal): Promise<T> {
    if (!navigator.onLine) throw new AtlasRequestError('offline');
    try {
      const token = await getToken();
      const response = await fetch('/api/atlas', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Atlas-Action': action, 'Content-Type': 'application/json',
          ...(expectedRole && action !== 'account:session' ? { 'X-POS-Expected-Role': expectedRole, ...(permissionVersion !== undefined && { 'X-POS-Permission-Version': String(permissionVersion) }) } : {}) },
        body: input === undefined ? undefined : JSON.stringify(input), signal: signal ?? AbortSignal.timeout(25000),
      });
      const parsed = await response.json();
      if (uid && (response.status === 401 || ['email_unverified', 'account_disabled', 'profile_changed'].includes(parsed.error))) {
        window.dispatchEvent(new Event('pos-session-revalidate'));
      }
      if (uid && response.status === 403 && parsed.error === 'forbidden') window.dispatchEvent(new Event('pos-permissions-check'));
      if (!response.ok) throw new AtlasRequestError(parsed.error ?? 'unavailable',typeof parsed.product === 'string' ? parsed.product : undefined);
      return parsed as T;
    } catch (error) {
      if (error instanceof AtlasRequestError) throw error;
      throw new AtlasRequestError('unavailable');
    }
  }

  async function counterRequest<T extends { version: 1 }>(action: string, input?: unknown, signal?: AbortSignal) {
    try {
      const result = await send<T>('counter:v1:' + action, input, signal);
      if (result?.version !== 1) throw new AtlasRequestError('counter_version');
      return result;
    } catch (error) {
      if (error instanceof AtlasRequestError && error.code === 'action') throw new AtlasRequestError('counter_version');
      throw error;
    }
  }

  async function historyRequest<T extends { version: 1 }>(action: string, input: unknown, signal?: AbortSignal) {
    try {
      const result = await send<T>('history:v1:' + action, input, signal);
      if (result?.version !== 1) throw new AtlasRequestError('counter_version');
      return result;
    } catch (error) {
      if (error instanceof AtlasRequestError && error.code === 'action') throw new AtlasRequestError('counter_version');
      throw error;
    }
  }

  async function counterPage<K extends CounterSection>(section: K, revision: number, signal: AbortSignal): Promise<Database[K]> {
    type Page = { version: 1; revision: number; records: Database[K]; next: string | null };
    const records: Database[K][number][] = [];
    let after: string | undefined;
    do {
      const page = await counterRequest<Page>('page', { section, after, revision }, signal);
      if (page.revision !== revision || !Array.isArray(page.records) || page.records.length > 64 ||
        (page.next !== null && (typeof page.next !== 'string' || !page.next || page.next === after || !page.records.length))) {
        throw new AtlasRequestError('counter_version');
      }
      records.push(...page.records);
      after = page.next ?? undefined;
    } while (after);
    return records as Database[K];
  }

  async function counter(signal = AbortSignal.timeout(25000)): Promise<CounterWorkspace> {
    const { schemaVersion, revision, settings, saleCount } = await counterRequest<
      Pick<Database, 'schemaVersion' | 'revision' | 'settings'> & { version: 1; saleCount: number }
    >('bootstrap', undefined, signal);
    const [categories, products, stockUnits, customers, media] = await Promise.all([
      counterPage('categories', revision, signal), counterPage('products', revision, signal),
      counterPage('stockUnits', revision, signal), counterPage('customers', revision, signal),
      counterPage('media', revision, signal),
    ]);
    return { saleCount, database: { ...emptyWorkspace({ schemaVersion, revision, settings }), categories, products, stockUnits, customers, media } };
  }

  async function scopedWorkspace(scope: string, signal = AbortSignal.timeout(25000)) {
    type Section = Exclude<keyof Database, keyof WorkspaceRoot | 'warrantyClaims' | 'warrantyVerifications'>;
    const root = await send<WorkspaceRoot & { sections: Section[] }>('workspace:v1:root', { scope }, signal);
    const database = emptyWorkspace(root);
    await Promise.all(root.sections.map(async (section) => {
      const records: Database[Section][number][] = [];
      let after: string | undefined;
      do {
        const page: HistoryPage<Database[Section][number]> = await send('workspace:v1:page', { scope, section, revision: root.revision, after }, signal);
        if (page.version !== 1 || page.revision !== root.revision || !Array.isArray(page.records) || page.records.length > 64 ||
            page.next !== null && (!page.next || page.next === after || !page.records.length)) throw new AtlasRequestError('counter_version');
        records.push(...page.records);
        after = page.next ?? undefined;
      } while (after);
      Object.assign(database, { [section]: records });
    }));
    return database;
  }

  async function scopeChanges(scope: string, before: Database, next: Database,minimumPriceReasons?:Record<string,string>) {
    const changes: Record<string, { id: string; record: unknown }[]> = {};
    for (const section of Object.keys(before) as (keyof Database)[]) {
      if (section === 'auditLogs') continue;
      const original = before[section];
      const updated = next[section];
      if (!Array.isArray(original) || !Array.isArray(updated) || original === updated) continue;
      const previous = new Map((original as {id:string}[]).map((row) => [row.id, row]));
      const delta: { id: string; record: unknown }[] = [];
      for (const row of updated as {id:string}[]) {
        if (JSON.stringify(previous.get(row.id)) !== JSON.stringify(row)) delta.push({ id: row.id, record: row });
        previous.delete(row.id);
      }
      for (const id of previous.keys()) delta.push({ id, record: null });
      if (delta.length) changes[section] = delta;
    }
    if (Object.keys(changes).length) return send<{revision:number}>('workspace:v1:save', { scope, revision: before.revision, changes,minimumPriceReasons });
    return {revision:before.revision};
  }

  async function recover<T>(lookup: (key: string) => Promise<T>) {
    const pending = JSON.parse(sessionStorage.getItem(checkoutKey) ?? 'null') as { key: string } | null;
    if (!pending) throw new AtlasRequestError('checkout_unconfirmed');
    const result = await lookup(pending.key);
    sessionStorage.removeItem(checkoutKey);
    return result;
  }

  async function submitCheckout<T>(request: CheckoutRequest, revision: number,
    submit: (input: CheckoutRequest & { revision: number; key: string }) => Promise<T>) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(request)));
    const fingerprint = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const old = JSON.parse(sessionStorage.getItem(checkoutKey) ?? 'null') as { fingerprint: string; key: string } | null;
    if (old && old.fingerprint !== fingerprint) throw new AtlasRequestError('pending_checkout');
    const key = old?.key ?? crypto.randomUUID();
    sessionStorage.setItem(checkoutKey, JSON.stringify({ fingerprint, key }));
    try {
      const result = await submit({ ...request, revision, key });
      sessionStorage.removeItem(checkoutKey);
      return result;
    } catch (error) {
      if (error instanceof AtlasRequestError && !['unavailable', 'atlas_unavailable', 'offline', 'unauthorized', 'forbidden',
        'email_unverified', 'account_disabled', 'identity_unavailable', 'profile_changed', 'pending_checkout', 'counter_version', 'idempotency'].includes(error.code)) {
        sessionStorage.removeItem(checkoutKey);
      }
      throw error;
    }
  }

  return {
    request: send,
    purchasing: <T>(operation:string,input:unknown,signal?:AbortSignal) => send<T>('purchase:v1:'+operation,input,signal),
    getToken,
    expectRole: (role: string, version?: number) => { expectedRole = role; permissionVersion = version; },
    scopedWorkspace,
    scopedSave: async (scope:string,before:Database,next:Database) => {
      await scopeChanges(scope,before,next);
      return scopedWorkspace(scope);
    },
    catalogueSave: (before:Database,next:Database,reasons?:Record<string,string>) => scopeChanges('products',before,next,reasons),
    labels: (ids:string[],signal?:AbortSignal) =>
      send<import('../../shared/retail-labels.mjs').LabelData>('catalog:v1:labels',{ids},signal),
    cataloguePage: (filters:CatalogueFilters,signal:AbortSignal) => send<CataloguePage>('catalog:v1:list',filters,signal),
    catalogueCounts: (signal:AbortSignal) => send<CatalogueCounts>('catalog:v1:counts',{},signal),
    catalogueUnits: (id:string,revision:number,after?:string,signal?:AbortSignal) =>
      send<{revision:number;records:StockUnit[];next:string|null}>('catalog:v1:units',{id,revision,after},signal),
    hasPendingCheckout: () => !!sessionStorage.getItem(checkoutKey),
    backup: async () => {
      const result = await send<(Database | {archive:object;mediaSource:Database}) & {backupMediaCloud?:string}>('backup');
      if ('archive' in result) return {database:result.mediaSource,archive:result.archive,cloudName:result.backupMediaCloud};
      const { backupMediaCloud, ...database } = result;
      return { database, cloudName: backupMediaCloud };
    },
    read: (signal?: AbortSignal) => send<Database>('read', undefined, signal),
    warrantyList: (filters:ClaimFilters, revision?:number, signal?:AbortSignal) =>
      send<ClaimPage>('warranty:v1:list',{...filters,revision},signal),
    warrantyLookup: (search:string, signal?:AbortSignal) => send<{records:LookupTarget[]}>('warranty:v1:lookup',{search},signal),
    warrantyDetail: (id:string, signal?:AbortSignal) =>
      send<{claim:Claim;revision:number;writable:boolean}>('warranty:v1:detail',{id},signal),
    warrantyVerification: (id:string, signal?:AbortSignal) =>
      send<{verification:Verification;revision:number;writable:boolean}>('warranty:v1:verification',{id},signal),
    warrantyWrite: (command:WarrantyCommand) => send<WarrantyResult>('warranty:v1:write',command),
    leaseList: (filters:LeaseFilters, revision?:number, signal?:AbortSignal) =>
      send<LeaseList & {revision:number;posting:boolean}>('lease:v1:list',{...filters,revision},signal),
    leaseDetail: (id:string, signal?:AbortSignal) =>
      send<{sale:LeaseSale;payments:PaymentRecord[];revision:number;posting:boolean}>('lease:v1:detail',{id},signal),
    leaseWrite: (operation:LeaseOperation, command:LeaseCommand) =>
      send<{sale:LeaseSale;payment:PaymentRecord|null;revision:number}>('lease:v1:'+operation,command),
    financeSession: async (signal?: AbortSignal) => {
      const session = await send<WorkspaceRoot & { version: 1; parties: FinancePerson[] }>('finance:v1:session', {}, signal);
      return { database: emptyWorkspace(session), parties: session.parties };
    },
    financePage: (query: FinanceQuery, signal?: AbortSignal) =>
      send<FinancePage & { selectedParty: FinancePerson | null }>('finance:v1:page', query, signal),
    financeExportPage: (query: FinanceQuery) => send<FinancePage & { selectedParty: FinancePerson | null }>('finance:v1:export',query),
    financeWrite: (operation: 'create' | 'edit', command: unknown) =>
      send<{ revision: number }>('finance:v1:' + operation, command),
    historySession: async (signal?: AbortSignal): Promise<Database> => {
      const session = await historyRequest<WorkspaceRoot & { version: 1; media: MediaRecord[] }>('session', {}, signal);
      return { ...emptyWorkspace(session), media: session.media };
    },
    history: <T>(action: HistoryAction, filters: Record<string, unknown>, signal?: AbortSignal) =>
      historyRequest<HistoryPage<T>>(action, filters, signal),
    invoice: (invoice: string, signal?: AbortSignal) => historyRequest<HistoricalInvoice>('invoice', { invoice }, signal),
    counter,
    save: (database: Database,minimumPriceReasons?: Record<string,string>) =>
      send<Database>('save',minimumPriceReasons ? {snapshot:database,minimumPriceReasons} : database),
    quoteCheckout: (input: Pick<CheckoutRequest,'lines'|'billDiscount'>, revision: number, signal: AbortSignal) =>
      counterRequest<{version:1;total:number;maximumBillBps?:number}>('quote',{...input,revision},signal),
    recoverCheckout: () => recover((key) => send<LegacyReceipt>('lookup_checkout', { key })),
    recoverCounter: () => recover((key) => counterRequest<CounterReceipt>('lookup', { key })),
    checkout: (request: CheckoutRequest, revision: number) =>
      submitCheckout(request, revision, (input) => send<LegacyReceipt>('checkout', input)),
    checkoutCounter: (request: CheckoutRequest, revision: number) =>
      submitCheckout(request, revision, (input) => counterRequest<CounterReceipt>('checkout', input)),
  };
}
export type AtlasConnection = ReturnType<typeof atlasConnection>;

export function atlasMessage(error: unknown) {
  if (!(error instanceof AtlasRequestError)) return 'Atlas operation failed.';
  switch (error.code) {
    case 'offline': return 'Offline. Atlas changes and checkout are paused.';
    case 'conflict': return 'Another device changed the data. Reload Atlas records before retrying.';
    case 'unauthorized': return 'Sign in again to continue.';
    case 'permission_conflict': return 'Permissions changed on another device. Reload the account and try again.';
    case 'invalid_permissions': return 'Check the permissions and enter a change reason.';
    case 'profile_changed': return 'Your permissions changed. Reloading your session.';
    case 'forbidden': return 'You do not have permission to access this workspace or perform this action.';
    case 'account_unlinked': return 'Your email is verified. Ask your POS administrator to link your account, then select Retry.';
    case 'email_unverified': return 'Verify your email to continue.';
    case 'account_disabled': return 'This account is disabled. Contact the shop owner.';
    case 'identity_unavailable': return 'Authentication is unavailable. Try again.';
    case 'atlas_unavailable': return 'Could not connect to the POS database. Select Retry to try again.';
    case 'account_busy': return 'Another account operation is in progress. Try again.';
    case 'configuration': return 'Atlas configuration is missing or invalid.';
    case 'uninitialized': return 'The Atlas database has not been initialized.';
    case 'checkout_unconfirmed': return 'The server has no confirmed sale for this checkout yet.';
    case 'pending_checkout': return 'A previous checkout is unconfirmed. Retry it with the original payment and cart details.';
    case 'counter_version': return 'The POS server version does not match this app. Refresh before continuing.';
    case 'history_changed': return 'History changed. Restart from the first page.';
    case 'history_date': return 'Enter a valid date range.';
    case 'invoice_missing': return 'No matching invoice was found.';
    case 'size': return 'These records exceed the size limit. Narrow your search and retry.';
    case 'record_in_use': return 'This record is in use and cannot be removed or archived.';
    case 'delete': return 'This record must be retained.';
    case 'customer_inactive': return 'Choose an active customer.';
    case 'warranty_invalid': return 'Check the warranty information and required fields.';
    case 'warranty_policy': return 'Enter a valid warranty duration and provider.';
    case 'warranty_invoice': return 'No verified Gunam POS sale was found.';
    case 'warranty_line': return 'The product does not match the original sale.';
    case 'warranty_identifier': return 'Check the IMEI or serial number.';
    case 'warranty_eligibility': return 'This product has no currently valid recorded warranty.';
    case 'warranty_verification': return 'Warranty verification is required before proceeding.';
    case 'warranty_duplicate': return 'There is an existing claim, verification or replacement for this request.';
    case 'warranty_missing': return 'Warranty record not found.';
    case 'warranty_stock': return 'The requested stock or device is no longer available.';
    case 'warranty_transition': return 'This action is unavailable in the current claim status.';
    case 'warranty_pending': return 'This action requires a decision on the current Owner approval request.';
    case 'warranty_custody': return 'Confirm the product location before proceeding.';
    case 'warranty_collection': return 'Enter the recipient and confirm customer acknowledgment.';
    case 'warranty_supplier_evidence': return 'Provide the supplier authorization and valid warranty dates.';
    case 'warranty_shorter': return 'The replacement warranty cannot shorten the recorded coverage.';
    case 'warranty_evidence': return 'Provide verified historical warranty terms and an evidence reference.';
    case 'warranty_posting_disabled': return 'Warranty changes are disabled in this workspace.';
    case 'lease_terms': return 'Check the lease terms and confirm the handover.';
    case 'lease_stock': return 'Choose an active customer and an available phone with an IMEI.';
    case 'lease_missing': return 'Lease not found.';
    case 'lease_payment': return 'Check the lease payment details.';
    case 'lease_payment_date': return 'The payment date must be between handover and today.';
    case 'lease_overpayment': return 'Enter an amount within the outstanding balance.';
    case 'lease_duplicate': return 'This payment reference has already been recorded for this lease.';
    case 'lease_reversal': return 'This repayment cannot be reversed again.';
    case 'lease_posting_disabled': return 'Lease posting is disabled in this workspace.';
    case 'loss_approval': return 'A below-cost sale requires owner approval and a reason.';
    case 'purchase_posting_disabled': return 'Purchasing is read-only for this account or workspace.';
    case 'purchase_imei': return 'Check quantities and unique device identifiers.';
    case 'supplier_overpayment': return 'This payment exceeds the allocated purchase balance.';
    case 'supplier_duplicate': return 'This supplier phone, invoice, or payment reference is already registered.';
    case 'supplier_return_stock': return 'The original unsold stock is unavailable for this return.';
    case 'purchase_ownership': return 'Enter the ownership decision and supporting evidence.';
    case 'purchase_inspection': return 'Record the required device checks and activation status.';
    case 'purchase_device_price': return 'Check the individual selling prices and warranty terms.';
    case 'purchase_private_configuration': return 'Private seller reference storage is unavailable.';
    case 'purchase_state': return 'This action is unavailable in the current purchase or return status.';
    case 'purchase_reversal': return 'The original transaction cannot be safely reversed.';
    case 'purchase_stock': return 'Check stock availability. Purchased devices must be managed through their purchase.';
    case 'purchase_backup': return 'Check the purchasing recovery keys and ledger before exporting.';
    case 'purchase_missing': return 'The supplier record was not found.';
    case 'purchase_invalid': case 'supplier_invalid': case 'supplier_payment': case 'supplier_return':
    case 'purchase_date': case 'purchase_quantity': return 'Check the required purchasing fields and amounts.';
    case 'price_changed': return 'Prices or stock changed. Reload Atlas records and review your cart.';
    case 'minimum_price': return 'A product is below its minimum selling price.';
    case 'minimum_config': return 'All configured selling prices must meet the minimum selling price.';
    case 'minimum_reason': return 'Enter a reason to reduce or remove the minimum selling price.';
    case 'minimum_remove_first': return 'Remove the configured minimum price before deleting this product.';
    case 'discount_value': return 'Enter a valid discount with up to two decimal places.';
    case 'discount_limit': return 'The combined discount exceeds your employee limit.';
    case 'discount_forbidden': return 'This discount is outside your assigned permissions.';
    case 'price': return 'A selected selling price is no longer available.';
    case 'price_discount': return 'Remove the order discount before using a discount price.';
    case 'stock': return 'Stock changed or the item is unavailable.';
    case 'credit': return 'The credit balance or limit would be invalid.';
    case 'duplicate': case 'serial': case 'barcode': case 'imei': case 'sku': return 'A record already uses this unique identifier.';
    case 'unavailable': return 'Atlas is unavailable. The operation was not confirmed.';
    default: return 'Atlas rejected this change. Check the entered values.';
  }
}
