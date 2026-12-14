import { readFileSync } from 'node:fs';
import { Readable } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { atlasConfig } from './connection.mjs';
import { atlasHandler } from './handler.mjs';
import { checkout } from './checkout.mjs';
import { workspaceInitializationState } from './repository.mjs';
import { validateSnapshot, validateUpdate } from './schema.mjs';

const seed = JSON.parse(readFileSync(new URL('../../src/data/db.json',import.meta.url),'utf8'));
const env = { MONGODB_DEV_TOKEN:'a-local-testing-token-over-thirty-two-characters', MONGODB_DB:'kunam_test' };
async function call(handler, patch = {}) {
  const req = Object.assign(Readable.from([]),{ method:'POST',socket:{remoteAddress:'127.0.0.1'},
    headers:{host:'127.0.0.1:5173',origin:'http://127.0.0.1:5173',authorization:'Bearer '+env.MONGODB_DEV_TOKEN,'x-atlas-action':'read',...patch} });
  const res = { writeHead(status){this.status=status;},end(data){this.data=JSON.parse(data);} };
  await handler(req,res);
  return res;
}
describe('Atlas data boundary', () => {
  it('allows first settings save for a Firebase workspace without inserting a legacy demo administrator', () => {
    const empty = Object.fromEntries(Object.entries(seed).map(([key,value]) => [key,Array.isArray(value) ? [] : value]));
    const updated = { ...empty, settings: { ...empty.settings, phone: '' } };
    expect(() => validateUpdate(empty, updated, { requireLegacyAdmin: false })).not.toThrow();
    expect(() => validateUpdate(empty, updated)).toThrow('owner');
  });

  it('treats linked Firebase identities separately from existing workspace data', async () => {
    const rows = new Map([['auth_profiles', { _id: 'firebase-owner' }]]);
    const db = { collection: (name) => ({
      findOne: async (query) => {
        const row = rows.get(name);
        return query._id && row?._id !== query._id ? null : row ?? null;
      },
    }) };
    await expect(workspaceInitializationState(db)).resolves.toBe('empty');
    rows.set('sales', { _id: 'existing-sale' });
    await expect(workspaceInitializationState(db)).resolves.toBe('existing_data');
    rows.set('shop_settings', { _id: 'shop' });
    await expect(workspaceInitializationState(db)).resolves.toBe('initialized');
  });

  it('validates driver configuration and blocks hosted, missing-config and unauthorized requests', async () => {
    expect(()=>atlasConfig({})).toThrow('configuration');
    expect(()=>atlasConfig({MONGODB_URI:'https://example.invalid'})).toThrow('configuration');
    const repository = vi.fn(async()=>({read:()=>seed}));
    expect((await call(atlasHandler(env,{repository}))).status).toBe(403);
    expect((await call(atlasHandler({}, {local:true,repository}))).status).toBe(503);
    const local=atlasHandler(env,{local:true,repository});
    expect((await call(local,{authorization:'Bearer incorrect'})).status).toBe(401);
    expect((await call(local,{origin:'https://example.invalid'})).status).toBe(403);
    expect(repository).not.toHaveBeenCalled();
    expect((await call(local)).data).toEqual(seed);
    const failed=await call(atlasHandler(env,{local:true,repository:async()=>{throw new Error('private connection diagnostic');}}));
    expect(failed.data).toEqual({error:'unavailable'});
  });

  it('validates the source, rejects unknown fields, duplicate IMEIs and changed financial history', () => {
    expect(validateSnapshot(seed,{migration:true})).toBe(seed);
    const duplicate=structuredClone(seed);
    duplicate.stockUnits[1].imei=duplicate.stockUnits[0].imei;
    expect(()=>validateSnapshot(duplicate)).toThrow('imei');
    expect(()=>validateSnapshot({...seed,products:seed.products.map((row)=>({...row,password:'invalid'}))})).toThrow('products');
    expect(()=>validateUpdate(seed,{...seed,sales:seed.sales.map((row)=>({...row,total:5}))})).toThrow('history');
  });

  it('keeps exact selling and cost snapshots and calculates credit from authoritative prices', () => {
    const current=structuredClone(seed);
    const product=current.products.find((row)=>row.id==='prd-003');
    product.unitPrice=500.17;
    product.costPrice=200.07;
    const client={key:'a1323588-59e3-484f-a9a8-ba61b8cad83d',revision:current.revision,
      lines:[{productId:product.id,quantity:3}],customerId:current.customers[0].id,method:'Credit',discount:0.01,paid:300.01};
    const {next,sale}=checkout(current,client,new Date('2026-12-07T20:00:00Z'));
    expect(sale.invoiceNumber).toMatch(/^INV-20261208-/);
    expect(sale.total).toBe(1500.50);
    expect(sale.items[0].unitCost).toBe(200.07);
    expect(next.customers[0].outstanding).toBe(current.customers[0].outstanding+1200.49);
    expect(next.products.find((row)=>row.id===product.id).stock).toBe(product.stock-3);
    expect(next.payments.at(-1).amount).toBe(300.01);
    expect(()=>checkout(current,{...client,lines:[{productId:product.id,quantity:product.stock+1}]})).toThrow('stock');
  });
});
