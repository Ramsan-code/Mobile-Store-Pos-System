import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { gzipSync, gunzipSync } from 'node:zlib';
import { BSON } from 'mongodb';
import { AtlasError } from './connection.mjs';
import { recoveryKeysReady } from './purchase-access.mjs';
import { verifySellerEvidence } from './purchases.mjs';

const format = 'gunam-atlas-v1';
const maxBytes = 64 * 1024 * 1024;
function check(ok) {
  if (!ok) throw new AtlasError(409,'purchase_backup');
}

function binding(env) {
  check(recoveryKeysReady(env) && env.FIREBASE_PROJECT_ID && env.MONGODB_DB);
  // Both separately escrowed keys and the source namespace are required for recovery.
  return Buffer.from(JSON.stringify([format,env.FIREBASE_PROJECT_ID,env.MONGODB_DB,
    env.POS_PURCHASE_PRIVATE_KEY.toLowerCase(),env.CLOUDINARY_CLOUD_NAME ?? '']));
}

function validate(rows,env) {
  check(rows.shop_settings.length===1 && rows.shop_settings[0]._id==='shop');
  const suppliers=new Set(rows.suppliers.map(item=>item._id));
  const units=new Map(rows.stock_units.map(item=>[item._id,item.record]));
  const purchases=new Map(rows.supplier_purchases.map(({record})=>[record.id,record]));
  const totals=new Map();
  for (const {record:item} of rows.supplier_ledger) {
    check(purchases.get(item.purchaseId)?.supplierId===item.supplierId);
    const sum=totals.get(item.purchaseId) ?? {acquired:0,paid:0,credit:0,adjustment:0,refund:0};
    for (const key of Object.keys(sum)) {
      sum[key]+=item[key] ?? 0;
      check(Number.isSafeInteger(sum[key]));
    }
    totals.set(item.purchaseId,sum);
  }
  for (const row of purchases.values()) {
    check(suppliers.has(row.supplierId));
    if (row.status==='Draft') { check(!totals.has(row.id)); continue; }
    const sum=totals.get(row.id);
    check(sum && sum.acquired===row.total && sum.paid===row.paid && sum.refund<=sum.paid &&
      sum.acquired-sum.paid-sum.credit+sum.adjustment===row.payable);
    for (const line of row.lines) for (const device of line.devices) {
      check(units.get(device.unitId)?.purchaseId===row.id);
    }
  }
  for (const {record} of rows.supplier_returns) check(purchases.get(record.purchaseId)?.supplierId===record.supplierId);
  for (const {record} of rows.stock_movements) if (record.purchaseId) check(purchases.has(record.purchaseId));
  for (const item of rows.supplier_identity) {
    const unit=units.get(item._id.split(':')[1]);
    check(unit && verifySellerEvidence(item,unit,env));
  }
  const identities=new Set(rows.supplier_identity.map(item=>item._id));
  for (const unit of units.values()) if (unit.purchaseId && unit.ownership==='Verified') check(identities.has('shop:'+unit.id));
}

// Keep native BSON types, private records, audit and command history in one snapshot.
export async function createRecovery(db,session,names,env) {
  const aad=binding(env);
  const data={};
  let bytes=0;
  for (const name of names) {
    data[name]=[];
    for await (const item of db.collection(name).find({},{session,promoteValues:false})) {
      const encoded=BSON.serialize(item).toString('base64');
      bytes+=encoded.length+3;
      check(bytes<maxBytes-4096);
      data[name].push(encoded);
    }
  }
  const iv=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',Buffer.from(env.POS_RECOVERY_KEY,'hex'),iv).setAAD(aad);
  const ciphertext=Buffer.concat([cipher.update(gzipSync(JSON.stringify(data))),cipher.final()]);
  const archive={format,iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),payload:ciphertext.toString('base64')};
  const rows=openRecovery(archive,names,env);
  const {branding,invoice,legacyInvoice}=rows.shop_settings[0].settings;
  const mediaSource={settings:{branding:{logoId:branding.logoId,activeBackground:branding.activeBackground,
    backgrounds:branding.backgrounds},invoice:{logoId:invoice.logoId},legacyInvoice:{logoId:legacyInvoice?.logoId}},
    media:rows.media.map(doc=>doc.record),
    products:rows.products.map(({record})=>({imageId:record.imageId})),
    sales:rows.sales.map(({record})=>({invoiceBrand:{logoId:record.invoiceBrand?.logoId}}))};
  if (Buffer.byteLength(JSON.stringify({archive,mediaSource}))>4*1024*1024) throw new AtlasError(413,'size');
  return {archive,mediaSource};
}

export function openRecovery(archive,names,env) {
  check(archive?.format===format);
  const aad=binding(env);
  const decipher=createDecipheriv('aes-256-gcm',Buffer.from(env.POS_RECOVERY_KEY,'hex'),Buffer.from(archive.iv,'base64'));
  decipher.setAAD(aad).setAuthTag(Buffer.from(archive.tag,'base64'));
  const compressed=Buffer.concat([decipher.update(Buffer.from(archive.payload,'base64')),decipher.final()]);
  const data=JSON.parse(gunzipSync(compressed,{maxOutputLength:maxBytes}));
  check(Object.keys(data).length===names.length);
  const rows={};
  for (const name of names) {
    check(Array.isArray(data[name]));
    rows[name]=data[name].map(value=>BSON.deserialize(Buffer.from(value,'base64'),{promoteValues:false}));
  }
  validate(Object.fromEntries(names.map(name=>[name,rows[name].map(item=>BSON.deserialize(BSON.serialize(item)))])),env);
  return rows;
}

// Called only from the isolated operator tool, never from a browser route.
export async function restoreRecovery({client,db},archive,names,env) {
  const rows=openRecovery(archive,names,env);
  check(db.databaseName===env.POS_RESTORE_DB && db.databaseName!==env.MONGODB_DB &&
    db.databaseName.endsWith('_restore_test'));
  return client.withSession(session=>session.withTransaction(async()=>{
    for (const name of names) check(!await db.collection(name).findOne({},{session}));
    for (const name of names) {
      const collection=db.collection(name);
      if (rows[name].length) await collection.insertMany(rows[name],{session});
      const actual=await collection.find({},{session,promoteValues:false}).toArray();
      const encode=items=>items.map(item=>BSON.serialize(item).toString('base64')).sort();
      const expected=encode(rows[name]);
      check(actual.length===expected.length && encode(actual).every((value,index)=>value===expected[index]));
    }
    return {collections:names.length,documents:names.reduce((n,key)=>n+rows[key].length,0)};
  },{readConcern:{level:'snapshot'},writeConcern:{w:'majority'},readPreference:'primary'}));
}
