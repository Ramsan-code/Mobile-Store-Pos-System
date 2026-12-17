import { createHash } from 'node:crypto';
import { colomboRepairDay, validRepairDay } from '../../shared/repair-dates.mjs';
import { LeaseError, leaseList, leaseMutation, leaseReceipt, leaseStatuses, validateLeaseCommand } from '../../shared/phone-leasing.mjs';
import { AtlasError } from './connection.mjs';

const safeSale = (sale, profile) => {
  if (profile.role === 'admin' || !sale) return sale;
  const { lossApproval, ...projection } = sale;
  return { ...projection, items: projection.items?.map(({ unitCost, pricing, ...line }) => line) };
};
const safePayment = (payment, profile) => {
  if (profile.role === 'admin' || !payment) return payment;
  const { actor, reason, notes, ...projection } = payment;
  return projection;
};

const bounded = (value) => {
  if (Buffer.byteLength(JSON.stringify(value)) > 1024*1024) throw new AtlasError(422,'size');
  return { version:1,...value };
};
const validId = (value) => typeof value==='string'&&value.length>0&&value.length<=150&&!/[\u0000-\u001f]/.test(value);
const date = (value) => typeof value==='string'&&validRepairDay(value);
const shape = (value,keys) => value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).every((key)=>keys.includes(key));
const reject = () => { throw new AtlasError(422,'lease_terms'); };

export const leaseIndexes = [
  ['sales',{'record.paymentMethod':1,'record.lease.start':-1},'lease_start'],
  ['payments',{'record.saleId':1,'record.sequence':1},'lease_payment_sequence'],
];

export function leaseActions({db,transaction,readRoot,decode,advanceRevision,appendRecords,updateCheckoutRecords,recordActivity}) {
  async function read(name,filter,session) {
    return (await db.collection(name).find(filter,{session}).toArray()).map(({record})=>decode(record));
  }
  async function one(name,id,session) {
    const document=await db.collection(name).findOne({_id:id},{session});
    return document&&decode(document.record);
  }
  const saleFilter={'record.paymentMethod':'Lease'};
  const paymentFilter={'record.kind':{$in:['Lease down payment','Lease repayment','Lease reversal']}};
  return async (operation,input,profile,posting) => {
    try {
      return await transaction(async(session)=>{
        const root=await readRoot(session);
        if (operation==='list') {
          if (!shape(input,['search','customer','from','to','status','page','size','revision']) ||
              typeof input.search!=='string'||input.search.length>140 || !(input.customer===''||validId(input.customer)) ||
              !(input.from===''||date(input.from)) || !(input.to===''||date(input.to)) ||
              (input.from&&input.to&&input.from>input.to) || !['',...leaseStatuses].includes(input.status) ||
              !Number.isSafeInteger(input.page)||input.page<1||![10,25,50].includes(input.size) ||
              (input.revision!==undefined&&!Number.isSafeInteger(input.revision))) reject();
          if (input.revision!==undefined&&root.revision!==input.revision) throw new AtlasError(409,'conflict');
          const filter={...saleFilter,...(input.customer&&{'record.customerId':input.customer}),
            ...((input.from||input.to)&&{'record.lease.start':{...(input.from&&{$gte:input.from}),...(input.to&&{$lt:nextDay(input.to)})}})};
          const sales=await read('sales',filter,session);
          const payments=[];
          for(let start=0;start<sales.length;start+=100) {
            const ids=sales.slice(start,start+100).map(({id})=>id);
            payments.push(...await read('payments',{...paymentFilter,'record.saleId':{$in:ids}},session));
          }
          return bounded({ ...leaseList(sales,payments,input,colomboRepairDay()),revision:root.revision,posting });
        }
        if (operation==='detail') {
          if (!shape(input,['id'])||!validId(input.id)) reject();
          const sale=await one('sales',input.id,session);
          if (!sale?.lease) throw new AtlasError(404,'lease_missing');
          return bounded({sale:safeSale(sale,profile),payments:(await read('payments',{...paymentFilter,'record.saleId':sale.id},session)).map((row)=>safePayment(row,profile)),revision:root.revision,posting});
        }
        if (!posting) throw new AtlasError(403,'lease_posting_disabled');
        validateLeaseCommand(operation,input);
        const requestId='lease:'+input.key;
        const requestCollection=db.collection('checkout_requests');
        const hash=createHash('sha256').update(JSON.stringify([operation,Object.entries(input.entry).sort(([a],[b])=>a.localeCompare(b))])).digest('hex');
        const previous=await requestCollection.findOne({_id:requestId},{session});
        if (previous) {
          if (previous.actor!==profile._id||previous.fingerprint!==hash) throw new AtlasError(409,'idempotency');
          return bounded({sale:safeSale(await one('sales',previous.saleId,session),profile),payment:previous.paymentId?safePayment(await one('payments',previous.paymentId,session),profile):null,
            revision:root.revision});
        }
        const now=new Date();
        if (input.revision!==root.revision) throw new AtlasError(409,'conflict');
        const entry=input.entry;
        const workspace={...root,sales:[],payments:[],customers:[],products:[],categories:[],stockUnits:[]};
        if (operation==='create') {
          const product=await one('products',entry.productId,session);
          const customer=await one('customers',entry.customerId,session);
          const unit=await one('stock_units',entry.unitId,session);
          const category=product&&await one('categories',product.category,session);
          const prefix='INV-'+colomboRepairDay(now).replaceAll('-','')+'-';
          const invoices=await db.collection('sales').find({'record.invoiceNumber':{$regex:'^'+prefix}},{session,projection:{'record.invoiceNumber':1}}).toArray();
          workspace.sales=invoices.map(({record})=>record);
          workspace.customers=[customer].filter(Boolean);
          workspace.products=[product].filter(Boolean);
          workspace.stockUnits=[unit].filter(Boolean);
          const parent=category?.parentId&&await one('categories',category.parentId,session);
          workspace.categories=[category,parent].filter(Boolean);
        } else {
          const sale=await one('sales',entry.saleId,session);
          if (!sale?.lease) throw new AtlasError(404,'lease_missing');
          workspace.sales=[sale];
          workspace.payments=await read('payments',{...paymentFilter,'record.saleId':entry.saleId},session);
        }
        const result=leaseMutation(workspace,operation,input,profile._id,now);
        if (operation === 'create' && profile.role !== 'admin' && result.sale.total < workspace.products[0].unitPrice) {
          throw new AtlasError(403,'discount_forbidden');
        }
        if (operation === 'create' && result.sale.lossApproval && profile.role !== 'admin') throw new AtlasError(403,'loss_approval');
        await advanceRevision(root.revision,session);
        if (operation==='create') {
          await updateCheckoutRecords('products',[result.product],'stock',session);
          await updateCheckoutRecords('stock_units',[result.unit],'status',session);
          await appendRecords('sales',[result.sale],session);
          await appendRecords('stock_movements',[result.movement],session);
          if (result.sale.lossApproval) await recordActivity(db,profile._id,'below_cost_sale_approved',result.sale.id,session,result.sale.lossApproval);
        }
        if (result.payment) await appendRecords('payments',[result.payment],session);
        const audit=operation==='reverse' ? {
          originalPaymentId:result.payment.reverses,originalReceipt:leaseReceipt({ id:result.payment.reverses,kind:'Lease repayment' }),
          reversalReference:leaseReceipt(result.payment),amount:result.payment.amount,parts:result.payment.components,
          allocations:result.payment.allocations,reason:result.payment.reason,paymentAt:result.payment.receivedAt,reversalKind:result.payment.reversalKind,
        } : undefined;
        await recordActivity(db,profile._id,operation==='create'?'lease_created':operation==='pay'?'lease_payment_recorded':'lease_payment_reversed',
          result.payment?.id??result.sale.id,session,audit);
        await requestCollection.insertOne({_id:requestId,actor:profile._id,fingerprint:hash,saleId:result.sale.id,
          ...(result.payment&&{paymentId:result.payment.id}),createdAt:now},{session});
        return bounded({sale:safeSale(result.sale,profile),payment:safePayment(result.payment??null,profile),revision:root.revision+1});
      }, ['create','pay','reverse'].includes(operation) && posting ? profile : undefined);
    } catch (error) {
      if (error instanceof LeaseError) throw new AtlasError(error.status,error.code);
      throw error;
    }
  };
}
const nextDay=(day)=>new Date(Date.parse(day)+86400000).toISOString().slice(0,10);
