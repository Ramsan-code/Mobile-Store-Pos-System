import { counterFixture } from './counter-fixture.mjs';

export function historyFixture({ sales = 0, longNames = 0 } = {}) {
  const data = counterFixture({ sales });
  const cable = data.products[0];
  const phone = data.products[1];
  const unit = { ...data.stockUnits[0], id: 'qa-unit-sold', imei: '990000000000099', serialNumber: 'QA-HISTORY-SERIAL-99', status: 'Sold' };
  data.stockUnits.push(unit);
  const customer = data.customers[1];
  customer.name = 'QA Credit வாடிக்கையாளர்';
  const issued = '2024-02-29T18:29:59.999Z';
  const sale = {
    ...data.sales[1], id: 'qa-historical-credit', invoiceNumber: 'INV-20240229-003', soldAt: issued, customerName: customer.name,
    subtotal: 27000, discount: 1000, total: 26000, amountPaid: 25000, paymentMethod: 'Credit',
    invoiceBrand: { ...data.sales[1].invoiceBrand, shopName: 'QA Historic Shop' },
    items: [
      { productId: cable.id, productName: longNames ? 'அ'.repeat(longNames) : 'QA Cable – நீளமான உபகரணப் பெயர்', sku: cable.sku,
        quantity: 1, unitPrice: 2000, unitCost: 1000, lineTotal: 2000 },
      { productId: phone.id, productName: 'QA Historical Handset', sku: phone.sku, unitId: unit.id, imei: unit.imei,
        quantity: 1, unitPrice: 25000, unitCost: 19000, lineTotal: 25000 },
    ],
  };
  data.sales.push(sale, {
    ...data.sales[0], id: 'qa-historical-card', invoiceNumber: 'INV-20240301-001', soldAt: '2024-02-29T18:30:00.000Z', paymentMethod: 'Card',
  });
  data.payments.push(
    { id: 'qa-historical-payment-credit', customerId: customer.id, saleId: sale.id, receivedAt: issued,
      method: 'Cash', kind: 'Sale payment', amount: 25000 },
    { id: 'qa-historical-payment-card', customerId: data.customers[0].id, saleId: 'qa-historical-card',
      receivedAt: '2024-02-29T18:30:00.000Z', method: 'Card', kind: 'Sale payment', amount: 1500 },
    { id: 'qa-historical-repayment', customerId: customer.id, receivedAt: '2024-03-01T04:00:00.000Z',
      method: 'Cash', kind: 'Credit repayment', amount: 600 },
  );
  customer.outstanding += 400;
  return data;
}
