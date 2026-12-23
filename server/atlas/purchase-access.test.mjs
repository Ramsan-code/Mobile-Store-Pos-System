import { describe, expect, it } from 'vitest';
import { purchaseWritable } from './purchase-access.mjs';

const owner = { _id:'approved-owner', role:'admin', status:'active', shopId:'shop' };
const env = {
  VERCEL_ENV:'production', POS_AUTH_MODE:'firebase', VITE_POS_AUTH_MODE:'firebase',
  POS_ALLOWED_ORIGIN:'https://shop.example.invalid', VERCEL_GIT_COMMIT_SHA:'a'.repeat(40),
  POS_PURCHASE_APPROVED_SHA:'a'.repeat(40), POS_PURCHASE_OWNER_UID:owner._id,
  FIREBASE_PROJECT_ID:'example-project', VITE_FIREBASE_PROJECT_ID:'example-project',
  MONGODB_URI:'mongodb+srv://example.mongodb.net/', MONGODB_DB:'example_db',
  POS_PURCHASE_TARGET:'https://shop.example.invalid|example-project|example.mongodb.net|example_db',
  POS_PURCHASE_PRIVATE_KEY:'0123456789abcdef'.repeat(4),
};

describe('production purchasing policy (no provider connections)', () => {
  it('requires every binding, the approved build, and a usable evidence key', () => {
    expect(purchaseWritable(env,owner,{})).toBe(true);
    for (const key of Object.keys(env)) {
      expect(purchaseWritable({...env,[key]:undefined},owner,{}), key).toBe(false);
    }
    for (const change of [
      {VERCEL_ENV:'preview'}, {VERCEL_GIT_COMMIT_SHA:'b'.repeat(40)}, {MONGODB_DB:'other'},
      {MONGODB_URI:'mongodb+srv://other.mongodb.net/'}, {POS_ALLOWED_ORIGIN:'https://other.example.invalid'},
      {FIREBASE_PROJECT_ID:'other',VITE_FIREBASE_PROJECT_ID:'other'}, {FIREBASE_AUTH_EMULATOR_HOST:'localhost'},
      {POS_PURCHASE_PRIVATE_KEY:'4'.repeat(64)}, {POS_PURCHASE_PRIVATE_KEY:'invalid'},
    ]) expect(purchaseWritable({...env,...change},owner,{})).toBe(false);
  });
  it('rejects other accounts, delegated staff, QA injection and local or hosted test switches', () => {
    for (const change of [{_id:'other'}, {role:'manager'}, {status:'disabled'}, {shopId:'other'}]) {
      expect(purchaseWritable(env,{...owner,...change},{})).toBe(false);
    }
    for (const options of [{local:true}, {identity:{}}, {testPurchasePosting:true},
      {local:true,identity:{},testPurchasePosting:true}]) expect(purchaseWritable(env,owner,options)).toBe(false);
  });
});
