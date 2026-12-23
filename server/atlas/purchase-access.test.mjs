import { describe, expect, it } from 'vitest';
import { purchaseWritable } from './purchase-access.mjs';

const owner = { _id:'approved-owner', role:'admin', status:'active', shopId:'shop' };
const env = {
  VERCEL_ENV:'production', POS_AUTH_MODE:'firebase', VITE_POS_AUTH_MODE:'firebase',
  POS_ALLOWED_ORIGIN:'https://shop.example.invalid', POS_RECOVERY_KEY:'abcdef0123456789'.repeat(4),
  POS_PURCHASE_RELEASE:'purchasing-v1',
  FIREBASE_PROJECT_ID:'example-project', VITE_FIREBASE_PROJECT_ID:'example-project',
  MONGODB_URI:'mongodb+srv://example.mongodb.net/', MONGODB_DB:'example_db',
  POS_PURCHASE_TARGET:'https://shop.example.invalid|example-project|example.mongodb.net|example_db',
  POS_PURCHASE_PRIVATE_KEY:'0123456789abcdef'.repeat(4),
};

describe('production purchasing policy (no provider connections)', () => {
  it('requires every binding, policy approval, and a usable evidence key', () => {
    expect(purchaseWritable(env,owner,{})).toBe(true);
    for (const key of Object.keys(env)) {
      expect(purchaseWritable({...env,[key]:undefined},owner,{}), key).toBe(false);
    }
    for (const change of [
      {VERCEL_ENV:'preview'}, {POS_PURCHASE_APPROVED_SHA:'b'.repeat(40)}, {POS_PURCHASE_RELEASE:'true'}, {POS_RECOVERY_KEY:env.POS_PURCHASE_PRIVATE_KEY}, {MONGODB_DB:'other'},
      {MONGODB_URI:'mongodb+srv://other.mongodb.net/'}, {POS_ALLOWED_ORIGIN:'https://other.example.invalid'},
      {FIREBASE_PROJECT_ID:'other',VITE_FIREBASE_PROJECT_ID:'other'}, {FIREBASE_AUTH_EMULATOR_HOST:'localhost'},
      {POS_PURCHASE_PRIVATE_KEY:'4'.repeat(64)}, {POS_PURCHASE_PRIVATE_KEY:'invalid'},
    ]) expect(purchaseWritable({...env,...change},owner,{})).toBe(false);
  });
  it('allows active Owners and only delegated staff across routine builds', () => {
    const manager={...owner,role:'manager',access:{version:2,grants:['page.purchases','purchases.draft']}};
    expect(purchaseWritable({...env,VERCEL_GIT_COMMIT_SHA:'b'.repeat(40)},manager,{})).toBe(true);
    expect(purchaseWritable(env,{...owner,_id:'another-owner'},{})).toBe(true);
    manager.access.grants=['page.purchases','purchases.confirm'];
    expect(purchaseWritable(env,manager,{})).toBe(false);
  });
  it('requires separate loopback approval and rejects the acceptance database in production', () => {
    const project='gunam-pos-acceptance-20261215';
    const local={...env,VERCEL_ENV:undefined,FIREBASE_PROJECT_ID:project,VITE_FIREBASE_PROJECT_ID:project,
      POS_ALLOWED_ORIGIN:'http://127.0.0.1:5173',MONGODB_DB:'gunam_pos_acceptance_test',POS_PURCHASE_RELEASE:'acceptance-v1',
      POS_PURCHASE_TARGET:'http://127.0.0.1:5173|'+project+'|example.mongodb.net|gunam_pos_acceptance_test'};
    expect(purchaseWritable(local,owner,{local:true})).toBe(true);
    expect(purchaseWritable({...local,POS_PURCHASE_RELEASE:'purchasing-v1'},owner,{local:true})).toBe(false);
    expect(purchaseWritable({...env,MONGODB_DB:local.MONGODB_DB,POS_PURCHASE_TARGET:env.POS_PURCHASE_TARGET.replace('example_db',local.MONGODB_DB)},owner,{})).toBe(false);
  });
  it('rejects unassigned staff, QA injection and local or hosted test switches', () => {
    for (const change of [{_id:''}, {role:'manager'}, {status:'disabled'}, {shopId:'other'}]) {
      expect(purchaseWritable(env,{...owner,...change},{})).toBe(false);
    }
    for (const options of [{local:true}, {identity:{}}, {testPurchasePosting:true},
      {local:true,identity:{},testPurchasePosting:true}]) expect(purchaseWritable(env,owner,options)).toBe(false);
  });
});
