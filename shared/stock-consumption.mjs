export function availableQuantity(product,quantity) {
  return !!product?.active && Number.isSafeInteger(quantity) && quantity>0 && quantity<=product.stock;
}
export function serializedProduct(product) {
  return product.serialized ?? product.category==='Mobile Phones';
}
