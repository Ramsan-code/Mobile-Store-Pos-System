import { retailLabels } from '../../shared/retail-labels.mjs';
import { hasAccess } from '../../shared/employee-access.mjs';
import { scopedRow } from '../auth/scoped-workspace.mjs';
import { AtlasError } from './connection.mjs';

const pageSizes = [10,25,50];
const validId = (value) => typeof value === 'string' && value.length <= 150 && !/[\u0000-\u001f]/.test(value);
const regex = (term) => ({ $regex:term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'), $options:'i' });
const shape = (input,keys) => input && typeof input === 'object' && !Array.isArray(input) &&
  Object.keys(input).every((key) => keys.includes(key));
const invalid = () => { throw new AtlasError(422,'invalid'); };
const forbid = () => { throw new AtlasError(403,'forbidden'); };
const idFilter = (ids) => ({ $in:ids });

export function catalogueQueries({db,transaction,readRoot,decode,limitResponse}) {
  const products = db.collection('products');
  const stock = db.collection('stock_units');
  const media = db.collection('media');
  async function categories(session) {
    return (await db.collection('categories').find({},{session,projection:{'record.id':1,'record.parentId':1}})
      .toArray()).map(({record}) => record);
  }

  return (operation,input,profile) => transaction(async (session) => {
    const {revision,settings} = await readRoot(session);
    if (operation === 'labels') {
      if (!hasAccess(profile,'catalog.labels')) forbid();
      if (!shape(input,['ids']) || !Array.isArray(input.ids) || !input.ids.length || input.ids.length > 50 ||
          !input.ids.every(id => validId(id) && id)) invalid();
      const items = (await products.find({_id:idFilter(input.ids)},{session}).sort({_id:1}).toArray())
        .map(row => decode(row.record));
      const devices = items.filter(item => item.serialized ?? item.category === 'Mobile Phones');
      const units = hasAccess(profile,'page.inventory') && devices.length ?
        await stock.find({'record.productId':idFilter(devices.map(item=>item.id)),'record.status':'In stock'},{session})
          .sort({_id:1}).limit(501).toArray() : [];
      if (units.length > 500) invalid();
      return limitResponse(retailLabels(items,units.map(row=>decode(row.record)),settings.shopName));
    }
    if (operation === 'units') {
      if (!shape(input,['id','after','revision']) || !validId(input.id) || !input.id ||
          !Number.isSafeInteger(input.revision) || input.after !== undefined && (!validId(input.after) || !input.after)) invalid();
      if (!hasAccess(profile,'page.inventory')) forbid();
      if (input.revision !== revision) throw new AtlasError(409,'conflict');
      if (!await products.findOne({_id:input.id},{session,projection:{_id:1}})) throw new AtlasError(404,'product_missing');
      const rows = await stock.find({'record.productId':input.id,...(input.after && {_id:{$gt:input.after}})},{session})
        .sort({_id:1}).limit(51).toArray();
      const records = rows.slice(0,50).map(({record}) => scopedRow('stockUnits',decode(record),profile,'products'));
      return limitResponse({revision,records,next:rows.length > 50 ? rows[49]._id : null});
    }
    if (operation !== 'list' && operation !== 'counts') throw new AtlasError(400,'action');
    if (operation === 'counts' && !shape(input,[])) invalid();
    if (operation === 'list' && (!shape(input,['parent','child','query','page','size','missingMinimum','unassigned']) ||
        !validId(input.parent) || !validId(input.child) || typeof input.query !== 'string' || input.query.length > 120 ||
        !Number.isSafeInteger(input.page) || input.page < 1 || !pageSizes.includes(input.size) ||
        typeof input.missingMinimum !== 'boolean' || typeof input.unassigned !== 'boolean')) invalid();

    const cats = await categories(session);
    const ids = cats.map(({id})=>id);
    if (operation === 'counts') {
      const grouped = await products.aggregate([{$group:{_id:'$record.category',count:{$sum:1}}}],{session}).toArray();
      const known = new Set(ids);
      const direct = new Map();
      let total = 0;
      let unassigned = 0;
      for (const { _id,count } of grouped) {
        total += count;
        if (known.has(_id)) direct.set(_id,count);
        else unassigned += count;
      }
      const counts = Object.fromEntries(cats.map(({id,parentId})=>[id,(direct.get(id) ?? 0) +
        (!parentId ? cats.filter((row)=>row.parentId===id).reduce((sum,row)=>sum+(direct.get(row.id) ?? 0),0) : 0)]));
      return limitResponse({revision,total,counts,...(profile.role==='admin' && {unassigned})});
    }

    const {parent,child,missingMinimum,unassigned,size} = input;
    if (unassigned && profile.role !== 'admin' || missingMinimum && !hasAccess(profile,'catalog.minimum.view')) forbid();
    const root = cats.find(({id,parentId})=>id===parent && !parentId);
    const selected = child && cats.find(({id,parentId})=>id===child && parentId===parent);
    if (parent && !root || child && (!parent || !selected) || unassigned && parent) invalid();
    const filter = {
      ...(unassigned ? {'record.category':{$nin:ids}} : child ? {'record.category':child} : parent
        ? {'record.category':idFilter([parent,...cats.filter((row)=>row.parentId===parent).map(({id})=>id)])} : {}),
      ...(missingMinimum && {'record.minimumPrice':{$exists:false}}),
    };
    const term = input.query.trim();
    if (term) {
      const matches = ['name','model','sku','barcode','brand'].map((field)=>({['record.'+field]:regex(term)}));
      if (/^\d{14,16}$/.test(term) && hasAccess(profile,'page.inventory')) {
        const units = await stock.find({$or:[{imeiKey:term},{'record.imei':term}]},{session,projection:{'record.productId':1}}).limit(2).toArray();
        if (units.length) matches.push({_id:idFilter(units.map(({record})=>record.productId))});
      }
      filter.$or = matches;
    }
    const count = await products.countDocuments(filter,{session});
    const page = Math.min(input.page,Math.max(1,Math.ceil(count/size)));
    const documents = await products.find(filter,{session}).sort({_id:1}).skip((page-1)*size).limit(size).toArray();
    const records = documents.map(({record})=>scopedRow('products',decode(record),profile,'products'));
    const images = [...new Set(records.flatMap(({imageId})=>imageId ? [imageId] : []))];
    const photos = images.length ? await media.find({_id:idFilter(images),'record.purpose':'product'},{session}).limit(size).toArray() : [];
    return limitResponse({revision,count,page,records,media:photos.map(({record})=>decode(record))});
  });
}
