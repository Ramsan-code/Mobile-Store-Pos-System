const has = (rows, id, key) => rows.some((row) => row?.[key] === id);
const hasLine = (rows, predicate) => rows.some((row) => Array.isArray(row?.items) && row.items.some((line) => line && predicate(line)));

export function removalBlock(database, collection, row) {
  if (collection === 'products') {
    if (row.stock !== 0 || has(database.stockUnits, row.id, 'productId')) return 'Remove or adjust stock before deleting this product.';
    if (has(database.stockMovements, row.id, 'productId') ||
        [database.sales, database.returns].some((rows) => hasLine(rows, (line) => line.productId === row.id || (row.sku && line.sku === row.sku)))) {
      return 'This product has stock or sales history. Archive it instead.';
    }
    return;
  }
  if (collection === 'categories') {
    if (has(database.products, row.id, 'category') || has(database.categories, row.id, 'parentId')) {
      return 'Move products and remove or move subcategories before deleting this category.';
    }
    return;
  }
  if (collection === 'customers') {
    if (row.outstanding !== 0) return 'Settle the outstanding balance before removing this customer.';
    const name = row.name.trim().toLowerCase();
    if ([database.incomes, database.expenses].some((rows) => rows?.some((item) => item.party?.type === 'customer' && item.party.id === row.id)) ||
        [database.sales, database.payments, database.reloads, database.repairs, database.returns].some((rows) => has(rows, row.id, 'customerId')) ||
        database.sales.some((sale) => !sale.customerId && sale.customerName.trim().toLowerCase() === name)) {
      return 'This customer has transaction or repair history. Archive them instead.';
    }
    return;
  }
  if (collection === 'stockUnits') {
    if (row.status !== 'In stock') return 'Only available, unsold units can be removed.';
    if ([database.sales, database.returns].some((rows) => hasLine(rows, (line) => line.unitId === row.id || (row.imei && line.imei === row.imei))) ||
        (row.imei && has(database.repairs, row.imei, 'imei'))) {
      return 'An invoice, return or repair references this device.';
    }
    return;
  }
  return 'This record must be retained.';
}
