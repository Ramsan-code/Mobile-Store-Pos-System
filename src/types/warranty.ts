import type { InvoiceBrand, Product, SaleRecord, StockMovement, StockUnit } from './database';
import type { CoveredWarranty, Eligibility, WarrantySnapshot } from '../../shared/warranty-policy.mjs';

export type ClaimStatus = 'Received'|'Under inspection'|'Sent to supplier'|'Sent to service centre'|'Under warranty repair'|
  'Awaiting replacement'|'Repaired and ready for collection'|'Replacement ready for collection'|'Rejected'|
  'Returned to customer'|'Completed'|'Cancelled';
export type Custody = 'Shop'|'Supplier'|'Service centre'|'Customer';
export type ClaimActor = {id:string; name:string; role:'admin'|'manager'|'cashier'};
export type SaleTarget = {
  saleId:string; line:number; replacementId?:string; reference:string; soldAt:string; brand?:InvoiceBrand;
  customerId?:string; customer:string; phone:string; productId:string; product:string; categoryId:string;
  category:string; subcategory:string; imei:string; serial:string; quantity:number; warranty?:WarrantySnapshot;
  eligibility:Eligibility; verified:boolean;
};
export type Inspection = { complaint:string;condition:string;damage:string;accessories:string;inspection:string;assignee:string;expected:string;notes:string };
export type AuditEvent = { action:string; from?:ClaimStatus; to:ClaimStatus; actor:string; actorName:string; at:string; note?:string; changes?:{before:Inspection;after:Inspection} };
export type Dispatch = {
  kind:'Supplier'|'Service centre'; name:string; phone:string; address:string; date:string; reference:string;
  courier:string; expected:string; supplierRef:string; resume:ClaimStatus; at:string; actor:string;
  returned?:{ date:string; diagnosis:string; response:string; resolution:string; reference:string; retained:boolean; actor:string; at:string };
};
export type StockRequest = {productId:string; unitId:string; quantity:number};
export type ReplacementRequest = StockRequest & {
  source:'Shop'|'Supplier'; product:string; imei:string; serial:string; supplierRef:string;
  policy:'Continue Original Warranty'|'Restart Warranty'|'Custom Supplier Warranty';
  duration:number; unit:CoveredWarranty['unit']; start:string; disposition:'Retained by supplier'|'Retained by shop in quarantine'|'Returned to customer';
};
export type Pending = {
  id:string; action:'part'|'replace'; reason:string; requestedBy:string; requester:string; requestedAt:string;
  product:string; quantity:number; imei:string; serial:string; support:string; data:StockRequest|ReplacementRequest;
};
export type Approval = { request:Pending; decision:'Approved'|'Rejected'; actor:string; name:string; at:string; reason:string };
export type Replacement = ReplacementRequest & {
  cost:number; issuedAt:string; actor:string; decisionAt:string; reason:string; warranty?:WarrantySnapshot;
};
export type Claim = {
  id:string; reference:string; status:ClaimStatus; custody:Custody; received:string; createdAt:string; createdBy:string;
  provisional:boolean; initialProvisional:boolean; subject:SaleTarget; quantity:number; contact:string; intake:Inspection; inspection:Inspection;
  photograph?:string; decision:'Pending'|'Approved'|'Rejected'; timeline:AuditEvent[];
  dispatches:Dispatch[]; work:{note:string; source:'Shop'|'Supplier'; at:string; actor:string}[];
  parts:{productId:string;name:string;quantity:number;cost:number;movementId:string}[];
  approvalHistory:Approval[]; pending?:Pending; replacement?:Replacement;
  collection?:{recipient:string; acknowledgment:string; actor:string; staff:string; at:string; delivered:string; imei:string; serial:string};
};
export type Verification = {
  id:string; saleId:string; invoice:string; line:number; product:string; imei:string; serial:string;
  state:'Pending'|'Approved'|'Rejected'; proposal:CoveredWarranty & {starts:string;expires:string};
  evidence:string; evidenceRef:string; reason:string; actor:string; at:string;
  decision?:{actor:string;name:string;at:string;reason:string};
  prior:{state:Verification['state'];proposal:Verification['proposal'];evidence:string;evidenceRef:string;reason:string;actor:string;at:string;decision?:Verification['decision']}[];
};
export type ClaimFilters = { search:string; from:string; to:string; customer:string; category:string; status:string; validity:string; supplier:string; pending:boolean; page:number; size:10|25|50 };
export type ClaimRow = Pick<Claim,'id'|'reference'|'status'|'custody'|'received'|'decision'|'provisional'> & {customer:string;product:string;invoice:string;quantity:number;pending:boolean};
export type ClaimPage = { revision:number; writable:boolean; page:number; count:number; records:ClaimRow[];
  counts:Partial<Record<ClaimStatus|'With supplier or service centre'|'Under repair'|'Ready for collection'|'Replaced products'|'Pending Owner Approval',number>>;
  verifications:Verification[];
};
export type WarrantyCommand = {key:string;revision:number;action:string;id?:string;data:Record<string,unknown>};
export type WarrantyResult = { claim?:Claim; verification?:Verification; product?:Product; unit?:StockUnit; movement?:StockMovement;revision?:number };
export type WarrantyContext = {
  sales:SaleRecord[]; claims:Claim[]; verifications:Verification[]; products:Product[]; units:StockUnit[];
  verifiedSales?:Set<string>; customers?:import("./database").Customer[];
};
