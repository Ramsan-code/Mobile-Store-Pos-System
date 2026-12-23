import { pricingProduct } from './pos-pricing.mjs';

export const testCode = 'DEMO-0001';

// Fixed-width Code 128 subset C payload after the GM prefix. The catalogue
// uniqueness check below also covers collisions with manually assigned codes.
export function productCode(product) {
  return product.barcode?.trim() || internalCode('GM',product.id);
}

export function deviceCode(unit) {
  return internalCode('GD',unit.id);
}

function internalCode(prefix,id) {
  let hash = 14695981039346656037n;
  for (const character of id) {
    hash = BigInt.asUintN(64,(hash ^ BigInt(character.codePointAt(0))) * 1099511628211n);
  }
  return prefix + String(hash % 1000000000000n).padStart(12,'0');
}

export function duplicateCode(products, units) {
  const seen = new Set([testCode.toLowerCase()]);
  for (const product of products) {
    const keys = new Set([productCode(product).toLowerCase(),product.sku.trim().toLowerCase()]);
    for (const key of keys) {
      if (key && seen.has(key)) return true;
      if (key) seen.add(key);
    }
  }
  for (const unit of units) {
    const key = deviceCode(unit).toLowerCase();
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return units.some(unit => [unit.imei,unit.imei2,unit.serialNumber].some(value => value && seen.has(value.trim().toLowerCase())));
}

// Only retail fields can leave this boundary. Never spread a source record.
export function retailLabels(products, units, shopName) {
  const records = [];
  for (const product of products) {
    if (!product.active) continue;
    const serialized = product.serialized ?? product.category === 'Mobile Phones';
    const choices = serialized ? units.filter(unit => unit.productId === product.id &&
      unit.status === 'In stock' && /^\d{14,16}$/.test(unit.imei)) : [undefined];
    for (const unit of choices) {
      const {unitPrice,creditPrice,discountPrice} = pricingProduct(product,unit);
      const policy = unit?.condition === 'Used' ? unit.purchasePricing?.warrantyPolicy : product.warrantyPolicy;
      records.push({
        productId:product.id, name:product.name, sku:product.sku, brand:product.brand, model:product.model,
        unitId:unit?.id, imei:unit?.imei, code:unit ? deviceCode(unit) : productCode(product),
        cash:unitPrice, credit:creditPrice, discount:discountPrice,
        warranty:policy?.available ? {duration:policy.duration,unit:policy.unit} : undefined,
      });
    }
  }
  return {shopName,records};
}
