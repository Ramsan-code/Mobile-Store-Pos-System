import { createPortal } from 'react-dom';
import { usePreferences } from '../locales/Preferences';
import MediaImage from '../components/MediaImage';
import { counterLogo } from '../components/StoreBrand';
import type { Claim } from '../types/warranty';
import type { ShopSettings } from '../types/database';

export type WarrantyReceiptType='acceptance'|'collection';
export default function WarrantyReceipt({claim,type,settings,preview=false}:{
  claim:Claim; type:WarrantyReceiptType;settings:ShopSettings;preview?:boolean;
}) {
  const {t}=usePreferences();
  const brand=claim.subject.brand;
  const collection=claim.collection;
  const delivered=type==='collection';
  const title=delivered?'Warranty collection receipt':claim.initialProvisional?'Provisional warranty intake receipt':'Warranty acceptance receipt';
  const values: [string,string|number|undefined][]=[
    ['Claim reference',claim.reference],['Original invoice',claim.subject.reference],['Customer',claim.subject.customer],
    ['Contact number',claim.contact],['Product',delivered?collection?.delivered:claim.subject.product],
    ['IMEI',delivered?collection?.imei:claim.subject.imei],['Serial number',delivered?collection?.serial:claim.subject.serial],
    ['Claimed quantity',claim.quantity],['Received date',claim.received],['Customer complaint',claim.intake.complaint],
    ['Product condition',claim.intake.condition],['Received accessories',claim.intake.accessories],
    ['Warranty expiry',claim.initialProvisional&&!delivered?t('Warranty Verification Required'):claim.subject.warranty?.available?claim.subject.warranty.expires:undefined],
    ['Expected update or collection',claim.intake.expected],
    ['Staff member',delivered?collection?.staff:claim.createdBy],
    ...(delivered&&collection?([
      ['Collected at',new Date(collection.at).toLocaleString('en-LK',{timeZone:'Asia/Colombo'})],
      ['Recipient name',collection.recipient],['Customer acknowledgment',collection.acknowledgment],
      ['Replacement coverage',claim.replacement?t(claim.replacement.policy):undefined],
      ['Replacement warranty expiry',claim.replacement?.warranty?.available?claim.replacement.warranty.expires:undefined],
      ['Faulty product disposition',claim.replacement?t(claim.replacement.disposition):undefined],
    ] as [string,string|undefined][]):[]),
  ];
  const receipt=<article className={preview?'warranty-receipt-preview':'print-invoice warranty-receipt'}>
    <header>
      <MediaImage id={brand?.logoId??settings.branding.logoId} defaultSrc={counterLogo} width={75} height={51} alt="" className="print-logo"/>
      <h1>{brand?.shopName??settings.shopName}</h1>
      <p>{brand?.phones.filter(Boolean).join(' · ')||settings.phone}</p><p>{brand?.address||settings.address}</p>
      <h2>{t(title)}</h2>
    </header>
    <dl>{values.map(([name,value])=>value?<div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>:null)}</dl>
    {!delivered&&<footer>
      <p>{t('Received for inspection. Warranty approval is subject to the recorded terms and inspection findings.')}</p>
      <p>{t('Customer acknowledgment')} __________________</p>
    </footer>}
  </article>;
  return preview?receipt:createPortal(receipt,window.document.body);
}
