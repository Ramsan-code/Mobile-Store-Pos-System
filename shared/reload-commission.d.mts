export type ReloadNetwork = 'Dialog' | 'Mobitel' | 'Hutch' | 'Airtel';
export type SettlementMethod = 'upfront' | 'deferred' | 'manual';
export interface CommissionConfig { settlement?: SettlementMethod; rateBps?: number }
export interface CommissionQuote { commissionMethod: SettlementMethod; commissionRateBps: number; expectedCommission: number }
export const reloadNetworks: ReloadNetwork[];
export const settlementMethods: SettlementMethod[];
export function reloadQuote(config: CommissionConfig | undefined, face: number): CommissionQuote | undefined;
