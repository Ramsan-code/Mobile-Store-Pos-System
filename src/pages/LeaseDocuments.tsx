import { createPortal } from 'react-dom';
import { usePreferences } from '../locales/Preferences';
import type { PaymentRecord } from '../types/database';
import { leaseBalance, leaseComponents, leaseReceipt, paymentMovement, type LeaseSale } from '../../shared/phone-leasing.mjs';
import { dayInColombo, money } from '../utils/presentation';

export const leaseMoney=(value:number)=>money(value/100);
export const leaseLabels={phone:'Phone principal',service:'Service charge',interest:'Interest'} as const;
export type LeasePrint = 'Lease receipt'|'Installment schedule'|'Customer lease statement'|PaymentRecord;

export default function LeaseDocument({ sale, payments, document }: { sale:LeaseSale; payments:PaymentRecord[]; document:LeasePrint }) {
  const {t}=usePreferences();
  const payment=typeof document==='object'?document:undefined;
  const title=typeof document==='string'?document:document.kind==='Lease reversal'?'Reversal receipt':'Repayment receipt';
  const terms=sale.lease;
  const balance=leaseBalance(sale,payments,dayInColombo(new Date()));
  const line=sale.items[0];
  const shop=sale.invoiceBrand;
  const original=payment?.reverses&&payments.find((event)=>event.id===payment.reverses);
  const values=[
    [t('Lease number'),terms.number],[t('Invoice'),sale.invoiceNumber],
    [t('Customer'),sale.customerName],[t('Phone'),terms.customerPhone],
    [t('Device model'),terms.model??line.productName],[t('IMEI'),line.imei],[t('Serial number'),terms.serial],
    ...(payment ? [
      [t('Transaction reference'),leaseReceipt(payment)],[t('Date'),dayInColombo(payment.receivedAt)],
      [t('Amount (LKR)'),money(paymentMovement(payment))],[t('Payment method'),t(payment.method)],
      ...(payment.components?leaseComponents.map((key)=>[t(leaseLabels[key]),leaseMoney((payment.kind==='Lease reversal'?-1:1)*payment.components![key])]):[]),
      [t('Reference number'),payment.reference],[t('Notes'),payment.notes],
      [t('Original receipt'),original?leaseReceipt(original):undefined],[t('Reversal reason'),payment.reason],
      [t('Reversal type'),payment.reversalKind?t(payment.reversalKind):undefined],
      [t('Recorded by'),payment.actor],
    ] : [
      [t('Selling price'),leaseMoney(terms.price)],[t('Service charge'),leaseMoney(terms.service)],
      [t('Down payment'),leaseMoney(terms.downCents)],[t('Monthly flat interest (%)'),(terms.rateBps/100).toFixed(2)],
      [t('Total interest'),leaseMoney(terms.interest)],[t('Total payable'),leaseMoney(terms.total)],
      [t('Total payments received'),leaseMoney(title==='Lease receipt'?terms.downCents:balance.collected)],
      [t('Outstanding installment balance'),leaseMoney(title==='Lease receipt'?terms.balance:balance.balance)],
    ]),
  ];
  return createPortal(<article className="print-invoice lease-print">
    <header><h1>{shop?.shopName}</h1><p>{shop?.phones.join(' · ')}</p><p>{shop?.address}</p><h2>{t(title)}</h2></header>
    <dl>{values.map(([name,value])=>value&&<div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
    {!payment && title!=='Lease receipt' && <table>
      <thead><tr><th scope="col">{t('Due date')}</th><th scope="col">{t('Amount (LKR)')}</th>
        {title==='Customer lease statement'&&<th scope="col">{t('Balance')}</th>}</tr></thead>
      <tbody>{balance.installments.map((item)=><tr key={item.number}><td>{item.due}</td><td>{leaseMoney(item.amount)}</td>
        {title==='Customer lease statement'&&<td>{leaseMoney(item.balance)}</td>}</tr>)}</tbody>
    </table>}
    {title==='Customer lease statement'&&<section><h2>{t('Payment history')}</h2>
      {payments.slice().sort((a,b)=>(a.sequence??0)-(b.sequence??0)).map((event)=><p key={event.id}>
        {dayInColombo(event.receivedAt)} · {t(event.kind)} · {money(event.kind==='Lease reversal'?-event.amount:event.amount)}
        <br/>{leaseReceipt(event)} {payments.some((row)=>row.reverses===event.id)&&t('Reversed')}
      </p>)}</section>}
    {shop?.footer&&<footer>{shop.footer}</footer>}
  </article>,window.document.body);
}
