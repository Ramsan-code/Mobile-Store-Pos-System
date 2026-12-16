export const reloadNetworks = ['Dialog', 'Mobitel', 'Hutch', 'Airtel'];
export const settlementMethods = ['upfront', 'deferred', 'manual'];

export function reloadQuote(config, face) {
  if (!settlementMethods.includes(config?.settlement) ||
      !Number.isInteger(config.rateBps) || config.rateBps < 0 || config.rateBps > 10000 ||
      !Number.isSafeInteger(face) || face <= 0) return;
  return {
    commissionMethod: config.settlement,
    commissionRateBps: config.rateBps,
    expectedCommission: Number((BigInt(face) * BigInt(config.rateBps) + 5000n) / 10000n),
  };
}
