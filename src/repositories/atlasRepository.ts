import type { Database, PaymentMethod, SaleRecord } from '../types/database';

export class AtlasRequestError extends Error {
  constructor(public code: string) { super(code); }
}
export interface CheckoutRequest {
  lines: { productId: string; unitId?: string; quantity: number }[];
  customerId: string;
  method: PaymentMethod;
  discount: number;
  paid: number;
}
const pendingKey = 'pos-atlas-pending-checkout-v1';

export function atlasConnection(credential: string | (() => Promise<string>), uid?: string) {
  const getToken = async () => typeof credential === 'string' ? credential : await credential();
  let expectedRole: string | undefined;
  const checkoutKey = uid ? pendingKey + ':' + uid : pendingKey;
  async function send<T>(action: string, input?: unknown, signal?: AbortSignal): Promise<T> {
    if (!navigator.onLine) throw new AtlasRequestError('offline');
    try {
      const token = await getToken();
      const response = await fetch('/api/atlas', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Atlas-Action': action, 'Content-Type': 'application/json',
          ...(expectedRole && action !== 'account:session' ? { 'X-POS-Expected-Role': expectedRole } : {}) },
        body: input === undefined ? undefined : JSON.stringify(input), signal: signal ?? AbortSignal.timeout(25000),
      });
      const parsed = await response.json();
      if (uid && (response.status === 401 || ['email_unverified', 'account_disabled', 'profile_changed'].includes(parsed.error))) {
        window.dispatchEvent(new Event('pos-session-revalidate'));
      }
      if (!response.ok) throw new AtlasRequestError(parsed.error ?? 'unavailable');
      return parsed as T;
    } catch (error) {
      if (error instanceof AtlasRequestError) throw error;
      throw new AtlasRequestError('unavailable');
    }
  }

  return {
    request: send,
    getToken,
    expectRole: (role: string) => { expectedRole = role; },
    hasPendingCheckout: () => !!sessionStorage.getItem(checkoutKey),
    backup: async () => {
      const { backupMediaCloud, ...database } = await send<Database & { backupMediaCloud?: string }>('backup');
      return { database, cloudName: backupMediaCloud };
    },
    read: (signal?: AbortSignal) => send<Database>('read', undefined, signal),
    save: (database: Database) => send<Database>('save', database),
    recoverCheckout: async () => {
      const pending = JSON.parse(sessionStorage.getItem(checkoutKey) ?? 'null') as { key: string } | null;
      if (!pending) throw new AtlasRequestError('checkout_unconfirmed');
      const result = await send<{ database: Database; sale: SaleRecord }>('lookup_checkout', { key: pending.key });
      sessionStorage.removeItem(checkoutKey);
      return result;
    },
    checkout: async (request: CheckoutRequest, revision: number) => {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(request)));
      const fingerprint = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const old = JSON.parse(sessionStorage.getItem(checkoutKey) ?? 'null') as { fingerprint: string; key: string } | null;
      if (old && old.fingerprint !== fingerprint) throw new AtlasRequestError('pending_checkout');
      const key = old?.key ?? crypto.randomUUID();
      sessionStorage.setItem(checkoutKey, JSON.stringify({ fingerprint, key }));
      try {
        const result = await send<{ database: Database; sale: SaleRecord }>('checkout', { ...request, revision, key });
        sessionStorage.removeItem(checkoutKey);
        return result;
      } catch (error) {
        if (error instanceof AtlasRequestError && !['unavailable', 'atlas_unavailable', 'offline', 'unauthorized', 'forbidden', 'email_unverified', 'account_disabled', 'identity_unavailable', 'profile_changed', 'pending_checkout'].includes(error.code)) {
          sessionStorage.removeItem(checkoutKey);
        }
        throw error;
      }
    },
  };
}
export type AtlasConnection = ReturnType<typeof atlasConnection>;

export function atlasMessage(error: unknown) {
  if (!(error instanceof AtlasRequestError)) return 'Atlas operation failed.';
  switch (error.code) {
    case 'offline': return 'Offline. Atlas changes and checkout are paused.';
    case 'conflict': return 'Another device changed the data. Reload Atlas records before retrying.';
    case 'unauthorized': return 'Sign in again to continue.';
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
    case 'stock': return 'Stock changed or the item is unavailable.';
    case 'credit': return 'The credit balance or limit would be invalid.';
    case 'duplicate': case 'barcode': case 'imei': case 'sku': return 'A record already uses this unique identifier.';
    case 'unavailable': return 'Atlas is unavailable. The operation was not confirmed.';
    default: return 'Atlas rejected this change. Check the entered values.';
  }
}
