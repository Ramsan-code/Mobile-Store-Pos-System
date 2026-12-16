import type { Claim,ClaimActor,ClaimFilters,ClaimPage,ClaimRow,ClaimStatus,SaleTarget,Verification,WarrantyCommand,WarrantyContext,WarrantyResult } from '../src/types/warranty';
import type { Eligibility } from './warranty-policy.mjs';
export const claimStatuses:ClaimStatus[];
export const closedStatuses:ClaimStatus[];
export const warrantyLabels:Eligibility[];
export const dashboardStatuses:(keyof ClaimPage['counts'])[];
export const policyNames:('Continue Original Warranty'|'Restart Warranty'|'Custom Supplier Warranty')[];
export const evidenceTypes:string[];
export class WarrantyError extends Error { code:string;status:number; }
export function verificationId(saleId:string,line:number):string;
export function validPhoto(value:unknown):boolean;
export function validateWarrantyCommand(value:unknown):void;
export function warrantyMutation(context:WarrantyContext,command:WarrantyCommand,actor:ClaimActor,now:Date):WarrantyResult;
export function warrantyRow(claim:Claim):ClaimRow;
export function warrantyPage(context:WarrantyContext,filters:ClaimFilters,revision:number,writable:boolean):ClaimPage;
export type LookupTarget=SaleTarget & {available:number;previous:ClaimRow[];verification?:Verification['state']};
export function warrantyLookup(context:WarrantyContext,search:string,today:string):LookupTarget[];
export function validWarrantyRecords(claims:Claim[],verifications:Verification[],sales:import('../src/types/database').SaleRecord[]):boolean;
