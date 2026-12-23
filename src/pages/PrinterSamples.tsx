import { testCode } from '../../shared/retail-labels.mjs';
import { usePreferences } from '../locales/Preferences';
import MediaImage from '../components/MediaImage';
import { counterLogo } from '../components/StoreBrand';
import { invoiceBrand } from '../repositories/shopSettings';
import type { ShopSettings } from '../types/database';
import { money } from '../utils/presentation';
import { testBars, testLabelLayout, type PrinterSettings } from '../utils/printer';

export const tests = {
  receipt:'Test Receipt Print', barcode:'Test Barcode Label Print', price:'Test Price Label Print',
  voucher:'Test Supplier Payment Voucher', statement:'Test Supplier Statement', repair:'Test Repair Receipt',
  warranty:'Test Warranty Receipt', lease:'Test Lease Receipt', report:'Test A4 Report',
};
export type Sample = keyof typeof tests;
export function paper(kind:Sample,p:PrinterSettings) {
  const label = kind==='barcode'||kind==='price';
  const a4 = !label && (kind==='report'||kind==='statement'||p.paper==='A4');
  const [w,h] = label ? [p.width,p.height] : a4 ? [210,297] : [Number(p.paper),180];
  const turn = label ? p.rotate : p.landscape;
  return {label,a4,width:turn?h:w,height:(turn?w:h)+(label?p.gap:0)};
}

function TestSticker({p,kind,shop}:{p:PrinterSettings;kind:Sample;shop:string}) {
  const {t} = usePreferences();
  const layout=testLabelLayout(p,kind==='barcode');
  if (!layout) return null;
  const {width,height} = paper(kind,p);
  return <div className="sample-sheet" style={{width:width+'mm',height:height+'mm'}}>
    <div className="test-sticker" style={{width:p.width+'mm',height:p.height+'mm',padding:p.inset+'mm',
      transform:p.rotate?'translateX('+p.height+'mm) rotate(90deg)':undefined}}>
      <b>TEST LABEL</b>
      {p.shop && <div>{shop}</div>}
      {p.product && <div>{t(kind==='barcode'?'USB-C cable':'Phone case')}</div>}
      {p.price && <strong>{money(kind==='barcode'?2350:1500)}</strong>}
      {layout.barcode && <>
        <svg width="100%" height={layout.bars+'mm'} viewBox={'0 0 '+testBars.modules+' 1'} preserveAspectRatio="none" role="img" aria-label="Code 128">
          <path fill="black" d={testBars.path}/>
        </svg>
        <span>{testCode}</span>
      </>}
    </div>
  </div>;
}

export function PrinterSample({kind,p,settings,at}:{kind:Sample;p:PrinterSettings;settings:ShopSettings;at:Date}) {
  const {t} = usePreferences();
  const {label,width,a4}=paper(kind,p);
  if (label) return <TestSticker kind={kind} p={p} shop={settings.shopName}/>;
  const brand=invoiceBrand(settings);
  const line=(key:string,value:string,total=false)=><div className={'test-row'+(total?' test-total':'')}>
    <span>{t(key)}</span><strong>{value}</strong></div>;
  const price=(key:string,n:number,total=false)=>line(key,money(n),total);
  const title = {receipt:'Sales invoice',voucher:'Supplier payment voucher',statement:'Supplier statement',repair:'Repair receipt',
    warranty:'Warranty receipt',lease:'Lease receipt',report:'Sales report',price:'',barcode:''}[kind];
  const item=(name:string,qty:number,amount:number)=><div className="test-item">
    <strong>{t(name)}</strong>{line(qty+' × '+money(amount),money(qty*amount))}</div>;
  return <article className={a4?'sample-paper sample-a4':'sample-paper'} style={{width:width+'mm',padding:p.margin+'mm',fontSize:p.font+'pt'}}>
    <header>
      <MediaImage id={brand.logoId} defaultSrc={counterLogo} width={60} height={41} alt=""/>
      {p.shop && <strong>{brand.shopName}</strong>}
      {brand.address && <div>{brand.address}</div>}
      <h3>{t(title)}</h3>
      <b>TEST PRINT — NOT A VALID INVOICE</b>
      <div lang="ta">சோதனை அச்சு · செல்லுபடியாகும் ரசீது அல்ல</div>
      <time>{at.toLocaleString('en-LK',{timeZone:'Asia/Colombo'})}</time>
    </header>
    {kind==='receipt' && <>
      {item('USB-C cable',2,750)}{item('Phone case',1,1000)}
      {price('Subtotal',2500)}{price('Discount',150)}{price('Total',2350,true)}
      {line('Payment method',t('Cash'))}
      <footer>Thank you · <span lang="ta">நன்றி</span></footer>
    </>}
    {kind==='voucher' && <>
      {line('Supplier',t('Sample supplier'))}{line('Reference','TEST-PAY')}
      {line('Payment method',t('Cash'))}{price('Amount paid',15000,true)}
      {price('Outstanding',35000)}<footer>{t('Signature')} __________________</footer>
    </>}
    {kind==='statement' && <>
      {line('Supplier',t('Sample supplier'))}
      <div className="sample-ledger">
        <div><b>{t('Transaction type')}</b><b>{t('Reference')}</b><b>{t('Amount')}</b><b>{t('Balance')}</b></div>
        <div><span>{t('Opening balance')}</span><span>—</span><span>—</span><span>{money(20000)}</span></div>
        <div><span>{t('Purchases')}</span><span>TEST-PO</span><span>{money(30000)}</span><span>{money(50000)}</span></div>
        <div><span>{t('Amount paid')}</span><span>TEST-PAY</span><span>{money(-15000)}</span><span>{money(35000)}</span></div>
      </div>
      {price('Closing balance',35000,true)}
    </>}
    {kind==='repair' && <>
      {line('Reference','TEST-REP')}{line('Customer',t('Sample customer'))}
      {line('Device',t('Sample handset'))}{line('Issue',t('Cracked display'))}
      {line('Status',t('Received'))}{price('Estimated charge',12500,true)}
    </>}
    {kind==='warranty' && <>
      {line('Claim reference','TEST-WAR')}{line('Product',t('Sample handset'))}
      {line('Customer complaint',t('Charging issue'))}{line('Received accessories',t('USB-C cable'))}
      {line('Status',t('Pending inspection'))}
    </>}
    {kind==='lease' && <>
      {line('Reference','TEST-LEASE')}{line('Customer',t('Sample customer'))}
      {line('Device',t('Sample handset'))}{price('Phone principal',65000)}
      {price('Amount paid',15000)}{price('Balance',50000,true)}
      {line('Installments','5 × '+money(10000))}
    </>}
    {kind==='report' && <>
      <div className="sample-ledger">
        <div><b>{t('Payment method')}</b><b>{t('Sales')}</b><b>{t('Discount')}</b><b>{t('Total')}</b></div>
        <div><span>{t('Cash')}</span><span>125</span><span>{money(500)}</span><span>{money(123456789.95)}</span></div>
        <div><span>{t('Card')}</span><span>12</span><span>{money(0)}</span><span>{money(45300)}</span></div>
        <div><span>{t('Credit')}</span><span>3</span><span>{money(200)}</span><span>{money(19000)}</span></div>
      </div>
      {price('Total',123521089.95,true)}
    </>}
    {a4 && <footer>{t('Sample data only')}</footer>}
  </article>;
}
