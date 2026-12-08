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
export function pendingAtlasCheckout() {
  return !!sessionStorage.getItem(pendingKey);
}
export function atlasConnection(token: string) {
  async function send<T>(action: string, input?: unknown): Promise<T> {
    if (!navigator.onLine) throw new AtlasRequestError('offline');
    try {
      const response = await fetch('/api/atlas', {
        method: 'POST', headers: { Authorization: `Bearer ${token}`, 'X-Atlas-Action': action, 'Content-Type': 'application/json' },
        body: input === undefined ? undefined : JSON.stringify(input), signal: AbortSignal.timeout(25000),
      });
      const parsed = await response.json();
      if (!response.ok) throw new AtlasRequestError(parsed.error ?? 'unavailable');
      return parsed as T;
    } catch (error) {
      if (error instanceof AtlasRequestError) throw error;
      throw new AtlasRequestError('unavailable');
    }
  }

  return {
    read: () => send<Database>('read'),
    save: (database: Database) => send<Database>('save', database),
    recoverCheckout: async () => {
      const pending = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null') as { key: string } | null;
      if (!pending) throw new AtlasRequestError('checkout_unconfirmed');
      const result = await send<{ database: Database; sale: SaleRecord }>('lookup_checkout', { key: pending.key });
      sessionStorage.removeItem(pendingKey);
      return result;
    },
    checkout: async (request: CheckoutRequest, revision: number) => {
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(request)));
      const fingerprint = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const old = JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null') as { fingerprint: string; key: string } | null;
      if (old && old.fingerprint !== fingerprint) throw new AtlasRequestError('pending_checkout');
      const key = old?.key ?? crypto.randomUUID();
      sessionStorage.setItem(pendingKey, JSON.stringify({ fingerprint, key }));
      try {
        const result = await send<{ database: Database; sale: SaleRecord }>('checkout', { ...request, revision, key });
        sessionStorage.removeItem(pendingKey);
        return result;
      } catch (error) {
        if (error instanceof AtlasRequestError && !['unavailable', 'offline', 'unauthorized', 'pending_checkout'].includes(error.code)) {
          sessionStorage.removeItem(pendingKey);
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
    case 'unauthorized': return 'Atlas development access was denied.';
    case 'configuration': return 'Atlas development configuration is missing or invalid.';
    case 'uninitialized': return 'The Atlas development database has not been initialized.';
    case 'checkout_unconfirmed': return 'The server has no confirmed sale for this checkout yet.';
    case 'pending_checkout': return 'A previous checkout is unconfirmed. Retry it with the original payment and cart details.';
    case 'stock': return 'Stock changed or the item is unavailable.';
    case 'credit': return 'The credit balance or limit would be invalid.';
    case 'duplicate': case 'barcode': case 'imei': case 'sku': return 'A record already uses this unique identifier.';
    case 'unavailable': return 'Atlas is unavailable. The operation was not confirmed.';
    default: return 'Atlas rejected this change. Check the entered values.';
  }
}
