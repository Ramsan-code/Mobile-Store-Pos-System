import { colomboRepairDay, validRepairDay } from './repair-dates.mjs';

export const warrantyUnits = ['Days', 'Months', 'Years'];
export const warrantyProviders = ['Shop', 'Supplier', 'Manufacturer'];
const coveredKeys = ['available','duration','unit','provider','terms','exclusions'];
const baseKeys = ['categoryId','categoryName','subcategoryName','serialNumber'];
const text = (value,size) => typeof value === 'string' && value.length <= size && !value.includes('\0');
const keysAre = (value,keys) => value && typeof value === 'object' && !Array.isArray(value) &&
  Object.keys(value).every((key)=>keys.includes(key));

export function validWarrantyPolicy(policy) {
  if (!keysAre(policy,coveredKeys)) return false;
  if (policy.available === false) return Object.keys(policy).length === 1;
  return policy.available === true && warrantyUnits.includes(policy.unit) && warrantyProviders.includes(policy.provider) &&
    Number.isSafeInteger(policy.duration) && policy.duration > 0 && policy.duration <= ({Days:36500,Months:1200,Years:100})[policy.unit] &&
    text(policy.terms,1200) && text(policy.exclusions,1200);
}

export function warrantyExpiry(day,duration,unit) {
  if (unit === 'Days') return new Date(Date.parse(day)+duration*86400000).toISOString().slice(0,10);
  const [year,month,date] = day.split('-').map(Number);
  const target=month-1+duration*(unit === 'Years' ? 12 : 1);
  const last=new Date(Date.UTC(year,target+1,0)).getUTCDate();
  return new Date(Date.UTC(year,target,Math.min(date,last))).toISOString().slice(0,10);
}

export function warrantySaleFields(product,unit,categories,soldAt) {
  const category=categories.find(({id})=>id===product.category);
  const parent=category?.parentId && categories.find(({id})=>id===category.parentId);
  const policy=unit?.condition==='Used' ? unit.purchasePricing?.warrantyPolicy??{available:false} : product.warrantyPolicy;
  const starts=colomboRepairDay(new Date(soldAt));
  const warranty=validWarrantyPolicy(policy) && (policy.available
    ? {...policy,starts,expires:warrantyExpiry(starts,policy.duration,policy.unit)} : {available:false});
  return {
    categoryId:product.category, categoryName:(parent||category)?.en ?? product.category,
    ...(parent&&category&&{subcategoryName:category.en}), ...(unit?.serialNumber&&{serialNumber:unit.serialNumber}),
    ...(warranty&&{warranty}),
  };
}

export function validWarrantyLine(line,soldAt) {
  if (baseKeys.some((key)=>line[key]!==undefined&&!text(line[key],5000))) return false;
  if (line.warranty===undefined) return true;
  const snapshot=line.warranty;
  if (!keysAre(snapshot,[...coveredKeys,'starts','expires'])) return false;
  const {starts,expires,...policy}=snapshot;
  if (!validWarrantyPolicy(policy)) return false;
  if (!policy.available) return starts===undefined&&expires===undefined;
  const date=new Date(soldAt);
  return Number.isFinite(+date) && validRepairDay(starts) && validRepairDay(expires) &&
    starts===colomboRepairDay(date) && expires===warrantyExpiry(starts,policy.duration,policy.unit);
}
export function warrantyEligibility(line,day) {
  const warranty=line?.warranty;
  if (!warranty) return 'Warranty information unavailable';
  if (!warranty.available) return 'No warranty';
  if (day<warranty.starts) return 'Warranty information unavailable';
  return day<=warranty.expires?'Warranty valid':'Warranty expired';
}
