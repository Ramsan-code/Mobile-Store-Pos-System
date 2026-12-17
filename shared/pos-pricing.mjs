export function pricingProduct(product,unit) {
  if (unit?.condition !== 'Used' || !unit.purchaseId) return product;
  const own=unit.purchasePricing;
  return {...product,unitPrice:own?.unitPrice,creditPrice:own?.creditPrice,discountPrice:own?.discountPrice,minimumPrice:own?.minimumPrice};
}

export const priceTypes = ['cash', 'credit', 'discount'];

export function sellingPrice(product, type = 'cash') {
  if (type === 'cash') return product.unitPrice;
  if (type === 'credit') return product.creditPrice;
  if (type === 'discount') return product.discountPrice;
}

// Allocate the order discount in cents by cumulative line value. The final line absorbs any remainder.
export function saleMargins(lines, discountCents) {
  const totals = lines.map((line) => Math.round(line.unitPrice * 100) * line.quantity);
  const subtotal = totals.reduce((sum, total) => sum + total, 0);
  if (!Number.isSafeInteger(subtotal) || !Number.isSafeInteger(discountCents) || discountCents < 0 || discountCents > subtotal) return;
  let running = 0n;
  let applied = 0n;
  const margins = lines.map((line, index) => {
    running += BigInt(totals[index]);
    const next = subtotal ? BigInt(discountCents) * running / BigInt(subtotal) : 0n;
    const net = totals[index] - Number(next - applied);
    applied = next;
    const cost = Math.round(line.unitCost * 100) * line.quantity;
    return { net, cost, loss: Math.max(0, cost - net) };
  });
  if (!Number.isSafeInteger(margins.reduce((sum, line) => sum + line.cost, 0))) return;
  return margins;
}
