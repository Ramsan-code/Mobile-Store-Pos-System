import { purchaseLabels } from '../utils/labels';
import LabelButton from '../components/LabelPrinter';
import MoneyInput from '../components/MoneyInput';
import { useEffect,useRef,useState } from 'react';
import type { FormEvent,ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link,useSearchParams } from 'react-router-dom';
import { useAccess } from '../components/EmployeeAccess';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import { atlasMessage,type AtlasConnection } from '../repositories/atlasRepository';
import { dayInColombo,money } from '../utils/presentation';
import '../purchasing.css';

type Mode='list'|'suppliers'|'returns'|'payments'|'statement';
type SelectItem={id:string;name:string;sku?:string;serialized?:boolean;costPrice?:number;phone?:string;type?:string;address?:string;businessName?:string;notes?:string;active?:boolean;payable?:number;date?:string};
type Device={unitId?:string;imei:string;imei2?:string;serialNumber?:string;condition:'New'|'Used';brand?:string;status?:string;color?:string;ram?:string;storage?:string;model?:string;cost?:number};
type PurchaseLine={id:string;productId:string;productName:string;quantity:number;serialized:boolean;cost?:number|null;net?:number;devices:Device[];replacements?:Device[]};
type Entry={id:string;date:string;reference?:string;status?:string;kind?:string;supplierId:string;supplierName:string;supplierRef?:string;supplierInvoiceRef?:string;actorName?:string;
  purchaseId?:string;purchaseRef?:string;reason?:string;defect?:string;quantity?:number;total?:number;payable?:number;paymentStatus?:string;
  method?:string;paid?:number;credit?:number;acquired?:number;refund?:number;running?:number;voucher?:string;previous?:number;remaining?:number;
  adjustment?:number;discount?:number;attachmentRef?:string;initial?:{paid:number;date:string;method:string;reference:string;notes?:string};lines?:PurchaseLine[];items?:{lineId:string;productName:string;unitId?:string;imei?:string;quantity:number}[];resolution?:string;notes?:string;actor?:string;requested?:string;evidenceRef?:string};
type Result={revision:number;writable?:boolean;records:Entry[];total:number;page:number;supplier?:SelectItem;
  opening?:number;closing?:number;totals?:Record<string,number>;business?:{shopName:string;phone:string;address:string}};
type Command=(action:string,entry:object)=>Promise<void>;
const titles={list:'Purchases',suppliers:'Suppliers',returns:'Supplier returns',payments:'Supplier payments',statement:'Supplier statements'};
const today=()=>dayInColombo(new Date());
const amount=(cents?:number)=>cents===undefined?'—':money(cents/100);
const initial={page:1,size:10,search:'',supplier:'',from:'',to:'',status:'',product:'',imei:''};
const inputText=(form:FormData,key:string)=>String(form.get(key)??'').trim();


export default function Purchasing({mode,connection}:{mode:Mode;connection?:AtlasConnection}) {
  const {t,label}=usePreferences();
  const grant=useAccess();
  const [params]=useSearchParams();
  const supplierParam=params.get('supplier')??'';
  const purchaseParam=params.get('purchase')??'';
  const [query,setQuery]=useState({...initial,supplier:supplierParam});
  const [statementRequested,setStatementRequested]=useState(!!supplierParam);
  const [success,setSuccess]=useState('');
  const [usedOnly,setUsedOnly]=useState(false);
  const pending=useRef<{signature:string;key:string}|null>(null);
  const [state,setState]=useState<{key:string;data?:Result;error?:string}>();
  const [refresh,setRefresh]=useState(0);
  const [editor,setEditor]=useState<'draft'|'supplier'|'payment'|'return'>();
  const [picked,setPicked]=useState<Entry>();
  const [task,setTask]=useState<{action:string;fields:ReactNode;base:object}>();
  const [supplierInfo,setSupplierInfo]=useState<{supplier:SelectItem;balance?:number;excess?:number}>();
  const [paper,setPaper]=useState<{title:string;content:ReactNode}>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const busyLock=useRef(false);
  const usedLinkOpened=useRef(false);
  const listKey=JSON.stringify([query,refresh]);
  const data=state?.key===listKey?state.data:undefined;
  const loadError=state?.key===listKey?state.error:undefined;

  useEffect(()=>{
    if (!connection||mode==='statement'&&(!query.supplier||!statementRequested)) return;
    const stop=new AbortController();
    void connection.purchasing<Result>(mode,query,stop.signal).then((result)=>{
      if (!stop.signal.aborted) setState({key:listKey,data:result});
    }).catch((failure:unknown)=>{
      if (!stop.signal.aborted) setState({key:listKey,error:atlasMessage(failure)});
    });
    return ()=>stop.abort();
  },[connection,listKey,mode,query,statementRequested]);

  useEffect(()=>{
    if(mode!=='list'||params.get('register')!=='used') {usedLinkOpened.current=false;return;}
    if(data?.writable&&grant('purchases.draft')&&grant('purchases.imei')&&!usedLinkOpened.current) {
      usedLinkOpened.current=true;setUsedOnly(true);setEditor('draft');
    }
  },[data,grant,mode,params]);
  useEffect(()=>{
    setQuery((previous)=>({...previous,supplier:supplierParam,page:1}));
    if(mode==='statement') setStatementRequested(!!supplierParam);
  },[mode,supplierParam]);

  const filter=(patch:Partial<typeof initial>)=>{
    if (mode==='statement'&&('supplier' in patch||'from' in patch||'to' in patch)) setStatementRequested(false);
    setQuery((current)=>({...current,page:1,...patch}));
  };
  const read=async<T,>(action:string,input:object)=>{if (!connection) throw new Error('Unavailable');return connection.purchasing<T>(action,input);};
  const command:Command=async(action,entry)=>{
    if (busyLock.current||!data) return;
    if (!['draft','supplier','draft-return'].includes(action)&&!window.confirm(t('Confirm this supplier transaction?'))) return;
    busyLock.current=true;setBusy(true);setError('');setSuccess('');
    try {
      const signature=JSON.stringify([action,entry]);
      if(pending.current?.signature!==signature) pending.current={signature,key:crypto.randomUUID()};
      const result=await read<{id:string;revision:number}>(action,{key:pending.current.key,revision:data.revision,entry});
      pending.current=null;
      setEditor(undefined);setTask(undefined);
      setSuccess(({supplier:'Supplier saved.', 'archive-supplier':'Supplier archived.', draft:'Purchase draft saved.',
        payments:'Supplier payment recorded.', 'draft-return':'Return draft saved.', 'submit-return':'Return submitted for approval.'})[action]??'Supplier transaction saved.');
      if (action==='archive-supplier'||action==='supplier') setSupplierInfo(undefined);
      if (mode==='list'&&action!=='supplier') {
        const id=['ownership','inspect','price-device'].includes(action)?picked?.id:result.id;
        try {setPicked((await read<{record:Entry}>('detail',{id})).record);} catch {setPicked(undefined);}
      } else setPicked(undefined);
      setRefresh((n)=>n+1);
    } catch (failure) {setError(atlasMessage(failure));setRefresh((n)=>n+1);}
    finally {busyLock.current=false;setBusy(false);}
  };
  const choose=async(row:Entry)=>{
    setError('');
    try {
      if (mode==='list') setPicked((await read<{record:Entry}>('detail',{id:row.id})).record);
      else if (mode==='suppliers') setSupplierInfo(await read('supplier',{id:row.id}));
      else setPicked(row);
    } catch (failure) {setError(atlasMessage(failure));}
  };
  async function voucher(row:Entry) {
    try {
      const {voucher,business}=await read<{voucher:Entry;business:Result['business']}>('voucher',{id:row.id});
      setPaper({title:t('Supplier payment voucher'),content:<>
        <h2>{business?.shopName}</h2><p>{business?.address} · {business?.phone}</p>
        <p>{voucher.voucher} · {voucher.date}</p><p>{voucher.supplierName} · {voucher.purchaseRef}{voucher.supplierInvoiceRef&&' · '+voucher.supplierInvoiceRef}</p>
        <dl><dt>{t('Previous outstanding balance')}</dt><dd>{amount(voucher.previous)}</dd><dt>{t('Amount paid')}</dt><dd>{amount(voucher.paid)}</dd>
          <dt>{t('Payment method')}</dt><dd>{t(voucher.method??'')} · {voucher.reference}</dd>
          <dt>{t('Remaining outstanding balance')}</dt><dd>{amount(voucher.remaining)}</dd><dt>{t('Recorded by')}</dt><dd>{voucher.actorName??voucher.actor}</dd></dl>
        <p>{t('Supplier signature')} __________________</p><p>{t('Authorized signature')} __________________</p></>});
    } catch (failure) {setError(atlasMessage(failure));}
  }
  async function statement() {
    if (!data||!query.supplier) return;
    setError('');
    try {
      const entries:Entry[]=[];let page=1;
      do {
        const result=await read<Result>('statement',{...query,page,size:50});
        if (result.revision!==data.revision) throw new Error('Statement changed');
        entries.push(...result.records);
        if (entries.length>=result.total) break;
        page++;
      } while(true);
      setPaper({title:t('Supplier account statement'),content:<>
        <h2>{data.business?.shopName}</h2><p>{data.supplier?.name} · {data.supplier?.phone}</p>
        <p>{data.supplier?.address}</p><p>{query.from||t('All time')} {query.to&&' – '+query.to}</p>
        <p>{t('Opening balance')} {amount(data.opening)}</p><LedgerTable rows={entries}/>
        <p>{t('Total purchases')} {amount(data.totals?.acquired)} · {t('Amount paid')} {amount(data.totals?.paid)}</p>
        <p>{t('Confirmed supplier credits')} {amount(data.totals?.credit)} · {t('Excess supplier credit')} {amount(data.totals?.excess)}</p>
        <p>{t('Supplier refunds')} {amount(data.totals?.refund)} · {t('Closing outstanding balance')} {amount(data.closing)}</p></>});
    } catch {setError('The statement changed. Reload before printing.');setRefresh((n)=>n+1);}
  }

  if (!connection) return <div className="page-content"><h1>{label(titles[mode])}</h1><p>{t('Sign in to an approved purchasing workspace.')}</p></div>;
  const writable=data?.writable===true;
  const pageCount=Math.max(1,Math.ceil((data?.total??0)/query.size));
  const dismiss=()=>{setPicked(undefined);setTask(undefined);setSupplierInfo(undefined);setError('');};
  const prepare=(action:string,base:object,fields:ReactNode)=>{setError('');setTask({action,base,fields});};
  return <div className="page-content module-page purchasing">
    <div className="page-heading"><h1>{label(titles[mode])}</h1><div className="admin-links">
      {mode==='list'&&grant('purchases.draft')&&<>
        <button className="primary-button" disabled={!writable} aria-describedby="purchase-write-status"
          onClick={()=>{setPicked(undefined);setUsedOnly(false);setEditor('draft');}}>{t('New purchase')}</button>
        {grant('purchases.imei')&&<button className="secondary-button" disabled={!writable} aria-describedby="purchase-write-status"
          onClick={()=>{setPicked(undefined);setUsedOnly(true);setEditor('draft');}}>{t('Register used phone')}</button>}
      </>}
      {mode==='list'&&grant('page.products')&&grant('catalog.create')&&<Link className="secondary-button" to="/products" target="_blank">{t('Create product model')}</Link>}
      {mode==='suppliers'&&grant('suppliers.edit')&&<button className="primary-button" disabled={!writable} aria-describedby="purchase-write-status"
        onClick={()=>{setSupplierInfo(undefined);setEditor('supplier');}}>{t('New supplier')}</button>}
      {mode==='payments'&&grant('supplier-payments.post')&&<button className="primary-button" disabled={!writable} aria-describedby="purchase-write-status"
        onClick={()=>setEditor('payment')}>{t('Record supplier payment')}</button>}
      {mode==='returns'&&grant('supplier-returns.request')&&<button className="primary-button" disabled={!writable} aria-describedby="purchase-write-status"
        onClick={()=>{setPicked(undefined);setEditor('return');}}>{t('New supplier return')}</button>}
      {mode==='statement'&&<button className="primary-button" disabled={!query.supplier||!!(query.from&&query.to&&query.from>query.to)}
        aria-describedby="statement-status" onClick={()=>{setStatementRequested(true);setRefresh((value)=>value+1);}}>{t('Generate statement')}</button>}
      {mode==='payments'&&grant('supplier-payments.print')&&!data?.records.some(row=>row.kind==='Payment')&&
        <button className="secondary-button" disabled>{t('Print voucher')}</button>}
      {mode==='statement'&&grant('supplier-statements.print')&&(!statementRequested||!data||loadError)&&
        <button className="secondary-button" disabled aria-describedby="statement-status">{t('Print statement')}</button>}
    </div></div>
    {error&&!editor&&!task&&<p role="alert" className="form-error">{t(error)}</p>}
    {success&&<p role="status">{t(success)}</p>}
    {mode!=='statement'&&<p id="purchase-write-status">
      {!data?t(loadError?'Purchasing actions are unavailable until records load.':'Checking purchasing access…'):
        !writable?t('Purchasing is read-only for this account or workspace.'):
        ['payments','returns'].includes(mode)?t(mode==='payments'?'Choose a confirmed purchase with an outstanding balance.':'Choose a confirmed purchase with eligible unsold items.'):null}
    </p>}
    {mode==='statement'&&<p id="statement-status">{t('Choose a supplier and date range, then generate the statement.')}</p>}
    <section className="panel purchasing-filters">
      {mode!=='statement'&&<label>{t('Search')}<input type="search" value={query.search} onChange={(e)=>filter({search:e.target.value})} maxLength={120}/></label>}
      {mode!=='suppliers'&&<ObjectPicker connection={connection} source="supplier-options" context={mode}
        title="Supplier" value={query.supplier} onChange={(supplier)=>filter({supplier})}/>}
      {mode==='list'&&<>
        <ObjectPicker connection={connection} source="catalogue" title="Product" value={query.product} onChange={(product)=>filter({product})}/>
        <label>{t('IMEI')}<input value={query.imei} inputMode="numeric" maxLength={16} onChange={(e)=>filter({imei:e.target.value})}/></label>
        <label>{t('Status')}<select aria-label={t('Status')} value={query.status} onChange={(e)=>filter({status:e.target.value})}>
          <option value="">{t('All')}</option>{['Draft','Confirmed','Reversed',...(grant('purchases.cost')?['Paid','Partial','Unpaid']:[])].map((status)=><option key={status} value={status}>{t(status)}</option>)}</select></label>
      </>}
      {mode==='returns'&&<label>{t('Status')}<select aria-label={t('Status')} value={query.status} onChange={(event)=>filter({status:event.target.value})}>
        <option value="">{t('All')}</option>{['Draft','Pending','Approved','Dispatched','Resolved','Rejected'].map((status)=><option key={status} value={status}>{t(status)}</option>)}</select></label>}
      {mode!=='suppliers'&&<><label>{t('From date')}<input type="date" value={query.from} onChange={(e)=>filter({from:e.target.value})}/></label>
        <label>{t('To date')}<input type="date" value={query.to} onChange={(e)=>filter({to:e.target.value})}/></label></>}
      {mode==='statement'&&<button type="button" className="secondary-button" onClick={()=>filter({from:'',to:''})}>{t('All time')}</button>}
      <label>{t('Rows per page')}<select aria-label={t('Rows per page')} value={query.size} onChange={(e)=>filter({size:Number(e.target.value)})}>{[10,25,50].map((size)=><option key={size}>{size}</option>)}</select></label>
    </section>
    {loadError?<p role="alert">{t(loadError)} <button className="secondary-button" onClick={()=>setRefresh((n)=>n+1)}>{t('Retry')}</button></p>:
      mode==='statement'&&!statementRequested?null:!data?<p role="status">{t('Please wait…')}</p>:<>
        {mode==='statement'&&<><p>{data.supplier?.name} · {t('Opening balance')} {amount(data.opening)} · {t('Closing outstanding balance')} {amount(data.closing)}</p>
          <p>{t('Total purchases')} {amount(data.totals?.acquired)} · {t('Amount paid')} {amount(data.totals?.paid)} · {t('Confirmed supplier credits')} {amount(data.totals?.credit)} · {t('Supplier refunds')} {amount(data.totals?.refund)}</p>
          {grant('supplier-statements.print')&&<button className="secondary-button" onClick={()=>void statement()}>{t('Print statement')}</button>}<LedgerTable rows={data.records}/></>}
        {mode!=='statement'&&<section className="panel table-wrap"><table><thead><tr>
          <th>{t(mode==='suppliers'?'Supplier':'Reference')}</th><th>{t(mode==='suppliers'?'Phone':'Date')}</th>
          <th>{t(mode==='suppliers'?'Type':'Supplier')}</th><th>{t('Status')}</th><th>{t('Total')}</th><th>{t('Outstanding')}</th><th>{t('Actions')}</th>
        </tr></thead><tbody>{data.records.map((record)=>{
          const supplier=record as unknown as SelectItem;
          return <tr key={record.id}><td>{record.voucher??record.reference??supplier.name}</td><td>{record.date??supplier.phone}</td>
            <td>{record.supplierName??t(supplier.type??'')}</td><td>{t(record.status??record.kind??(mode==='suppliers'?(supplier.active===false?'Archived':'Active'):''))}{record.paymentStatus&&record.total!==undefined&&' · '+t(record.paymentStatus)}</td><td>{amount(record.total??record.paid)}</td>
            <td>{amount(record.payable??record.remaining)}</td><td><button className="secondary-button" onClick={()=>void choose(record)}>{t(mode==='payments'?'View payment':'View')}</button>
            {mode==='payments'&&record.kind==='Payment'&&grant('supplier-payments.print')&&<button className="secondary-button" onClick={()=>void voucher(record)}>{t('Print voucher')}</button>}
            {mode==='payments'&&record.kind==='Payment'&&record.status!=='Reversed'&&writable&&grant('supplier-payments.post')&&<button className="secondary-button"
              onClick={()=>prepare('reverse-payment',{purchaseId:record.purchaseId,paymentId:record.id},<Field name="reason" label="Reason" required/>)}>{t('Reverse payment')}</button>}</td></tr>;
        })}</tbody></table>{!data.records.length&&<p>{t('No supplier transactions found.')}</p>}</section>}
        <div className="catalogue-pagination"><button className="secondary-button" disabled={data.page<=1} onClick={()=>filter({page:data.page-1})}>{t('Previous page')}</button>
          <p>{t('Page {page} of {pages}',{page:data.page,pages:pageCount})}</p><button className="secondary-button" disabled={data.page>=pageCount}
            onClick={()=>filter({page:data.page+1})}>{t('Next page')}</button></div></>}
    {editor==='supplier'&&<Dialog title="Supplier profile" close={()=>setEditor(undefined)}>
      <form className="module-form" onSubmit={(event)=>{
        event.preventDefault();const fields=new FormData(event.currentTarget);
        void command('supplier',{...(supplierInfo?.supplier.id&&{id:supplierInfo.supplier.id}),...Object.fromEntries(fields)});
      }}><Field name="name" label="Name" required value={supplierInfo?.supplier.name}/><Field name="phone" label="Phone" required value={supplierInfo?.supplier.phone}/>
      <Choice name="type" label="Supplier type" options={['Individual','Wholesale supplier','Distributor','Company']} value={supplierInfo?.supplier.type}/>
      <Field name="businessName" label="Business name" value={supplierInfo?.supplier.businessName}/>
      <Field name="address" label="Address" value={supplierInfo?.supplier.address}/><Field name="notes" label="Notes" value={supplierInfo?.supplier.notes}/>
      <Save busy={busy} error={error} text="Save supplier"/><button type="button" className="secondary-button" onClick={()=>setEditor(undefined)}>{t('Cancel')}</button></form></Dialog>}
    {editor==='draft'&&<Draft connection={connection} close={()=>setEditor(undefined)} original={picked?.status==='Draft'?picked:undefined}
      command={command} busy={busy} error={error} addSupplier={grant('suppliers.edit')} addProduct={grant('page.products')&&grant('catalog.create')} usedOnly={usedOnly}/>}
    {editor==='payment'&&<Dialog title="Record supplier payment" close={()=>setEditor(undefined)}>
      <PaymentEditor key={purchaseParam} connection={connection} supplierId={query.supplier||supplierParam} purchaseId={purchaseParam}
        command={command} busy={busy} error={error}/>
    </Dialog>}
    {editor==='return'&&<Dialog title="New supplier return" close={()=>setEditor(undefined)}>
      <ReturnEditor connection={connection} original={picked?.status==='Draft'?picked:undefined} supplierId={query.supplier||supplierParam}
        purchaseId={purchaseParam} command={command} busy={busy} error={error}/>
    </Dialog>}
    {supplierInfo&&!editor&&!task&&<Dialog title={supplierInfo.supplier.name} close={dismiss}>
      <p>{supplierInfo.supplier.phone} · {t(supplierInfo.supplier.type??'')}</p><p>{supplierInfo.supplier.address}</p>
      {supplierInfo.balance!==undefined&&<p>{t('Outstanding')} {amount(supplierInfo.balance)} · {t('Excess supplier credit')} {amount(supplierInfo.excess)}</p>}
      <div className="admin-links">{grant('page.purchases')&&<Link to={'/purchases?supplier='+supplierInfo.supplier.id}>{t('Purchases')}</Link>}
      {grant('page.supplier-payments')&&<Link to={'/supplier-payments?supplier='+supplierInfo.supplier.id}>{t('Supplier payments')}</Link>}
      {grant('page.supplier-statements')&&<Link to={'/supplier-statements?supplier='+supplierInfo.supplier.id}>{t('Supplier statements')}</Link>}
      {writable&&grant('suppliers.edit')&&<button className="secondary-button" onClick={()=>setEditor('supplier')}>{t('Edit')}</button>}
      {writable&&supplierInfo.supplier.active!==false&&grant('suppliers.edit')&&<button className="secondary-button"
        onClick={()=>prepare('archive-supplier',{id:supplierInfo.supplier.id},<Field name="reason" label="Reason" required/>)}>{t('Archive supplier')}</button>}</div></Dialog>}
    {picked&&!editor&&!task&&<Dialog title={picked.reference??picked.id} close={dismiss}>
      <p>{picked.supplierName} · {picked.date} · {t(picked.status??'')}</p>
      {mode==='list'&&<>
        <p>{t('Purchase ID')} {picked.id} · {t('Recorded by')} {picked.actor}</p>
        {picked.total!==undefined&&<p>{t('Total')} {amount(picked.total)} · {t('Amount paid')} {amount(picked.paid??picked.initial?.paid??0)}
          {' · '}{t('Outstanding')} {amount(picked.payable)} {t(picked.paymentStatus??'')}</p>}
        {picked.status==='Confirmed' && <LabelButton bulk items={purchaseLabels(picked.lines??[])}/>}
        <ul>{picked.lines?.map((line)=><li key={line.id}><strong>{line.productName}</strong> · {line.id} · {line.quantity} · {amount(line.net)}
          {line.devices.length>0&&<ul>{[...line.devices,...(line.replacements??[])].map((unit)=><li key={unit.imei}>{unit.imei}{unit.imei2&&' / '+unit.imei2} · {t(unit.condition)}{unit.status&&' · '+t(unit.status)}{unit.unitId&&<small> · {unit.unitId}</small>}
            <small> {unit.brand} {unit.model} {unit.ram} {unit.storage}</small>
            {unit.unitId&&unit.status==='In stock'&&<LabelButton items={[{productId:line.productId,unitId:unit.unitId}]}/>}
            {unit.unitId&&unit.condition==='Used'&&writable&&<div className="admin-links">
              {grant('purchases.ownership')&&<>{unit.status!=='In stock'&&unit.status!=='Sold'&&<button className="secondary-button" onClick={()=>prepare('ownership',{unitId:unit.unitId},<OwnershipFields/>)}>{t('Verify ownership')}</button>}
                <button className="secondary-button" onClick={()=>void read<{maskedNic:string;reference:string;proofType:string;decision:string}>('identity',{id:unit.unitId})
                  .then((record)=>prepare('identity-view',{},<><p>{record.maskedNic}</p><p>{t(record.proofType)} · {record.reference}</p><p>{t(record.decision)}</p></>))
                  .catch((failure)=>setError(atlasMessage(failure)))}>{t('View restricted evidence')}</button></>}
              {unit.status==='In stock'&&grant('purchases.confirm')&&<button className="secondary-button" onClick={()=>prepare('price-device',{unitId:unit.unitId},<><DevicePrices required/><Field name="reason" label="Reason" required/></>)}>{t('Update sellable device pricing')}</button>}
              {['Pending ownership','Pending inspection','Inspection failed'].includes(unit.status??'')&&grant('purchases.inspect')&&<button className="secondary-button" onClick={()=>prepare('inspect',{unitId:unit.unitId},<InspectionFields owner={grant('purchases.confirm')}/>)}>{t('Record inspection')}</button>}
            </div>}</li>)}</ul>}</li>)}</ul>
        <div className="admin-links">{picked.status==='Draft'&&writable&&grant('purchases.draft')&&<button className="secondary-button" onClick={()=>setEditor('draft')}>{t('Edit draft')}</button>}
          {picked.status==='Draft'&&writable&&grant('purchases.confirm')&&<button className="primary-button" onClick={()=>void command('confirm',{id:picked.id})}>{t('Confirm purchase')}</button>}
          {picked.status==='Confirmed'&&writable&&grant('purchases.reverse')&&<button className="secondary-button" onClick={()=>prepare('reverse',{id:picked.id},<Field name="reason" label="Reason" required/>)}>{t('Reverse purchase')}</button>}
          {picked.status==='Confirmed'&&grant('page.supplier-payments')&&<Link to={'/supplier-payments?supplier='+picked.supplierId+'&purchase='+picked.id}>{t('Supplier payments')}</Link>}
          {picked.status==='Confirmed'&&grant('page.supplier-returns')&&<Link to={'/supplier-returns?supplier='+picked.supplierId+'&purchase='+picked.id}>{t('Supplier returns')}</Link>}
          <button className="secondary-button" onClick={()=>setPaper({title:t('Purchase voucher'),content:<><p>{picked.reference} · {picked.date} · {picked.supplierName}</p>
            <ul>{picked.lines?.map((line)=><li key={line.id}>{line.productName} · {line.quantity} · {amount(line.net)}</li>)}</ul><p>{t('Total')} {amount(picked.total)}</p></>})}>{t('Print purchase voucher')}</button>
        </div>
      </>}
      {mode==='payments'&&<>
        <p>{picked.voucher} · {picked.purchaseRef}</p><p>{t(picked.method??'')} · {amount(picked.paid)} · {t('Outstanding')} {amount(picked.remaining)}</p><p>{picked.notes}</p>
        {picked.kind==='Payment'&&grant('supplier-payments.print')&&<button className="secondary-button" onClick={()=>{setPicked(undefined);void voucher(picked);}}>{t('Print voucher')}</button>}
      </>}
      {mode==='returns'&&<>
        <p>{picked.purchaseRef} · {picked.reason}</p><p>{picked.defect}</p><ul>{picked.items?.map((item,index)=><li key={index}>{item.productName} · {item.quantity} {item.imei}</li>)}</ul>
        <div className="admin-links">
          {writable&&picked.status==='Draft'&&grant('supplier-returns.request')&&<>
            <button className="secondary-button" onClick={()=>setEditor('return')}>{t('Edit draft')}</button>
            <button className="primary-button" onClick={()=>void command('submit-return',{id:picked.id})}>{t('Submit for approval')}</button>
          </>}
          {writable&&picked.status==='Pending'&&grant('supplier-returns.approve')&&<button className="primary-button" onClick={()=>prepare('approve-return',{id:picked.id},<Field name="reason" label="Reason" required/>)}>{t('Approve return')}</button>}
          {writable&&picked.status==='Approved'&&grant('supplier-returns.approve')&&<button className="secondary-button" onClick={()=>prepare('dispatch',{id:picked.id},
            <><Field name="reference" label="Reference" required/><Field name="reason" label="Dispatch details" required/></>)}>{t('Record dispatch')}</button>}
          {writable&&['Approved','Dispatched','Rejected'].includes(picked.status??'')&&grant('supplier-returns.resolve')&&<button className="secondary-button"
            onClick={()=>prepare('resolve',{id:picked.id},<ResolutionFields rejected={picked.status==='Rejected'}/>)}>{t('Record supplier resolution')}</button>}
        </div></>}
      {error&&<p role="alert">{t(error)}</p>}
    </Dialog>}
    {task&&<Dialog title={task.action==='identity-view'?'Restricted seller evidence':'Supplier transaction'} close={()=>setTask(undefined)}>
      {task.action==='identity-view'?task.fields:<form className="module-form" onSubmit={(event)=>{
        event.preventDefault();const fields=new FormData(event.currentTarget);
        try {void command(task.action,commandFields(task.action,task.base,fields));} catch {setError('Check the required purchasing fields and amounts.');}
      }}>{task.fields}<Save busy={busy} error={error}/></form>}</Dialog>}
    {paper&&<PrintPreview title={paper.title} onClose={()=>setPaper(undefined)}>{paper.content}</PrintPreview>}
  </div>;
}

function Dialog({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const {t}=usePreferences();
  return <ModalBackdrop onClose={close}><section className="panel purchasing-dialog" role="dialog" aria-modal="true" aria-label={t(title)}>
    <header><h2>{t(title)}</h2><button className="secondary-button" type="button" onClick={close}>{t('Close')}</button></header>
    {children}
  </section></ModalBackdrop>;
}

function Field({name,label,value,type='text',required,maxLength=200,min=0,max}:{name:string;label:string;value?:string|number;type?:string;required?:boolean;maxLength?:number;min?:number;max?:number}) {
  const {t}=usePreferences();
  const Input = type==='number' && label.endsWith('(LKR)') ? MoneyInput : 'input';
  return <label>{t(label)}<Input name={name} type={type} required={required} maxLength={maxLength} defaultValue={value}
    min={type==='number'?min:undefined} max={max} step={type==='number'?'0.01':undefined}/></label>;
}
function Choice({name,label,options,value}:{name:string;label:string;options:string[];value?:string}) {
  const {t}=usePreferences();
  return <label>{t(label)}<select aria-label={t(label)} name={name} defaultValue={value??options[0]}>{options.map((option)=><option key={option} value={option}>{t(option)}</option>)}</select></label>;
}
function Save({busy,error,text='Save',disabled}:{busy:boolean;error:string;text?:string;disabled?:boolean}) {
  const {t}=usePreferences();
  return <>{error&&<p role="alert" className="form-error">{t(error)}</p>}<button className="primary-button" disabled={busy||disabled}>{t(busy?'Please wait…':text)}</button></>;
}
function ObjectPicker({connection,source,title,value,onChange,required,name,context,defaultLabel,supplier,activeOnly,onResolved}:{
  connection:AtlasConnection;source:string;title:string;value:string;onChange:(id:string,item?:SelectItem)=>void;required?:boolean;name?:string;context?:Mode;defaultLabel?:string;supplier?:string;activeOnly?:boolean;onResolved?:(item?:SelectItem)=>void;
}) {
  const {t}=usePreferences();
  const [search,setSearch]=useState('');
  const [records,setRecords]=useState<SelectItem[]>([]);
  const [error,setError]=useState('');
  const [selected,setSelected]=useState<SelectItem>();
  const [reload,setReload]=useState(0);
  useEffect(()=>{const focus=()=>setReload((n)=>n+1);window.addEventListener('focus',focus);return ()=>window.removeEventListener('focus',focus);},[]);
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>{
      void connection.purchasing<{records:SelectItem[];selected?:SelectItem}>(source,{search,page:1,size:25,scope:context,supplier,activeOnly,...(onResolved&&{selected:value})},controller.signal)
        .then((result)=>{if(!controller.signal.aborted){setRecords(result.selected&&!result.records.some(({id})=>id===result.selected?.id)?[result.selected,...result.records]:result.records);setError('');onResolved?.(result.selected??result.records.find(({id})=>id===value));}})
        .catch((failure:unknown)=>{if(!controller.signal.aborted)setError(atlasMessage(failure));});
    },180);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[connection,source,search,context,supplier,activeOnly,reload,onResolved,value]);
  const current=records.find((row)=>row.id===value)??(selected?.id===value?selected:undefined);
  return <div className="purchase-picker">
    <label>{t('Search {field}',{field:t(title)})}<input type="search" value={search} onChange={(event)=>setSearch(event.target.value)} maxLength={120}/></label>
    <label>{t(title)}<select aria-label={t(title)} name={name} value={value} required={required} onChange={(event)=>{
      const item=records.find((row)=>row.id===event.target.value);
      setSelected(item);onChange(event.target.value,item);
    }}><option value="">{t(required?'Choose…':'All')}</option>
      {value&&!records.some((row)=>row.id===value)&&<option value={value}>{current?.name??defaultLabel??value}</option>}
      {records.map((row)=><option key={row.id} value={row.id}>{row.name}{row.sku?' · '+row.sku:''}</option>)}
    </select></label>{error&&<small role="alert">{t(error)}</small>}
  </div>;
}

const cells=(raw:string)=>raw.split(/\r?\n/).map((line)=>line.trim()).filter(Boolean).map((line)=>line.split(/[\t,]/).map((part)=>part.trim()));
const csvDevices=(raw:string)=>cells(raw).map(([imei,imei2,serialNumber,condition,color,ram,storage,unitCost])=>({
  imei,imei2,serialNumber,condition:condition||'New',color,ram,storage,...(unitCost&&{unitCost:Number(unitCost)}),
}));

function draftTotals(form:FormData,lines:{serialized:boolean}[]) {
  const values=lines.map(({serialized},index)=>{
    const perUnit=Math.round(Number(form.get('cost-'+index))*100);
    const quantity=Number(form.get('quantity-'+index));
    const devices=serialized?csvDevices(inputText(form,'devices-'+index)):[];
    return devices.reduce((sum,item)=>sum+(item.unitCost===undefined?perUnit:Math.round(item.unitCost*100)),0)
      +Math.max(0,quantity-devices.length)*perUnit;
  });
  const total=values.reduce((sum,cost)=>sum+cost,0)-Math.round(Number(form.get('discount'))*100);
  const payable=total-Math.round(Number(form.get('amount'))*100);
  return {values,total,payable};
}
function Draft({connection,close,original,command,busy,error,addSupplier,addProduct,usedOnly}:{
  connection:AtlasConnection;close:()=>void;original?:Entry;command:Command;busy:boolean;error:string;addSupplier?:boolean;addProduct?:boolean;usedOnly?:boolean;
}) {
  const {t}=usePreferences();
  const owner=useAccess()('purchases.confirm');
  const capture=useAccess()('purchases.imei');
  const [supplier,setSupplier]=useState(original?.supplierId??'');
  const [initialPayment,setInitialPayment]=useState(!!original?.initial);
  const [estimate,setEstimate]=useState<{values:number[];total:number;payable:number}>();
  const [lines,setLines]=useState<{key:string;productId:string;name:string;serialized:boolean;original?:PurchaseLine}[]>(()=>original?.lines?.map((line)=>({key:line.id,productId:line.productId,name:line.productName,serialized:line.serialized,original:line}))??
    [{key:crypto.randomUUID(),productId:'',name:'',serialized:false,original:undefined}]);
  function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form=new FormData(event.currentTarget);
    const payment=paymentData(form);
    void command('draft',{
      ...(original&&{id:original.id}),supplierId:supplier,date:inputText(form,'purchaseDate'),supplierRef:inputText(form,'supplierRef'),
      notes:inputText(form,'notes'),...(owner&&{attachmentRef:inputText(form,'attachmentRef'),discount:Number(form.get('discount'))}),
      ...(initialPayment&&owner&&{initial:payment}),
      lines:lines.map((line,index)=>({productId:line.productId,quantity:Number(form.get('quantity-'+index)),
        ...(owner&&inputText(form,'cost-'+index)&&{unitCost:Number(form.get('cost-'+index))}),
        ...(line.serialized&&capture&&{devices:csvDevices(inputText(form,'devices-'+index)).map((device)=>usedOnly?{...device,condition:'Used'}:device)})})),
    });
  }
  return <Dialog title={original?'Edit draft':usedOnly?'Register used phone':'New purchase'} close={close}>
    <form className="module-form" onSubmit={submit} onInput={(event)=>{if(owner) setEstimate(draftTotals(new FormData(event.currentTarget),lines));}}>
      <ObjectPicker connection={connection} source="supplier-options" title="Supplier" value={supplier}
        required activeOnly onChange={setSupplier} defaultLabel={original?.supplierName}/>
      {addSupplier&&<Link className="secondary-button" to="/suppliers" target="_blank">{t('New supplier')}</Link>}
      {addProduct&&<Link className="secondary-button" to="/products" target="_blank">{t('Create product model')}</Link>}
      {usedOnly&&<p>{t('Verify ownership and record inspection after confirming the purchase.')}</p>}
      <Field name="purchaseDate" label="Purchase date" type="date" value={original?.date??today()} required/>
      <Field name="supplierRef" label="Supplier invoice reference" value={original?.supplierRef}/>
      <Field name="notes" label="Notes" value={original?.notes}/>
      {owner&&<Field name="attachmentRef" label="Private invoice reference" value={original?.attachmentRef}/>}
      {lines.map((line,index)=><fieldset key={line.key}>
        <legend>{t('Purchase line')} {index+1}</legend>
        <ObjectPicker connection={connection} source={usedOnly?'phone-models':'catalogue'} title="Product" value={line.productId} required defaultLabel={line.name}
          onChange={(productId,item)=>setLines((current)=>current.map((row)=>row.key===line.key?{...row,
            productId,name:item?.name??'',serialized:item?.serialized??false,original:undefined}:row))}/>
        <Field name={'quantity-'+index} label="Quantity" type="number" required value={line.original?.quantity??1}/>
        {owner&&<Field name={'cost-'+index} label="Unit acquisition cost (LKR)" type="number"
          value={line.original?.cost===null||line.original?.cost===undefined?undefined:line.original.cost/100}/>}
        {line.serialized&&capture&&<label>{t('Device list')}
          <textarea name={'devices-'+index} rows={6} maxLength={20000}
            defaultValue={line.original?.devices.map((d)=>[d.imei,d.imei2,d.serialNumber,d.condition,d.color,d.ram,d.storage,d.cost===undefined?'':d.cost/100].join(',')).join('\n')}/>
          <small>{t('One device per row: IMEI 1, IMEI 2, serial number, New/Used, colour, RAM, storage, unit cost (LKR).')}</small>
        </label>}
        {owner&&estimate&&Number.isFinite(estimate.values[index])&&<output>{t('Line total')} {amount(estimate.values[index])}</output>}
        {lines.length>1&&<button type="button" className="secondary-button" onClick={()=>{setEstimate(undefined);setLines((current)=>current.filter((row)=>row.key!==line.key));}}>{t('Remove line')}</button>}
      </fieldset>)}
      <button type="button" className="secondary-button" disabled={lines.length>=30} onClick={()=>setLines((current)=>[...current,
        {key:crypto.randomUUID(),productId:'',name:'',serialized:false,original:undefined}])}>{t('Add purchase line')}</button>
      {owner&&<><Field name="discount" label="Supplier discount (LKR)" type="number" value={(original?.discount??0)/100}/>
        <label className="purchase-check"><input type="checkbox" checked={initialPayment} onChange={(e)=>setInitialPayment(e.target.checked)}/>{t('Include an initial payment')}</label>
        {initialPayment&&<PaymentFields original={original?.initial}/>}{estimate&&Number.isFinite(estimate.total)&&<output>
          {t('Total')} {amount(estimate.total)} · {t('Outstanding')} {amount(estimate.payable)}</output>}</>}
      <Save busy={busy} error={error} text="Save purchase draft"/>
    </form>
  </Dialog>;
}


function PaymentEditor({connection,supplierId,purchaseId,command,busy,error}:{
  connection:AtlasConnection;supplierId:string;purchaseId:string;command:Command;busy:boolean;error:string;
}) {
  const {t}=usePreferences();
  const [supplier,setSupplier]=useState(supplierId);
  const [purchase,setPurchase]=useState(purchaseId);
  const [selected,setSelected]=useState<SelectItem>();
  const payable=selected?.id===purchase?selected?.payable:undefined;
  return <form className="module-form" onSubmit={(event)=>{
    event.preventDefault();
    if(!payable) return;
    void command('payments',{purchaseId:purchase,...paymentData(new FormData(event.currentTarget))});
  }}>
    <ObjectPicker connection={connection} source="supplier-options" context="payments" title="Supplier" required value={supplier}
      onChange={(id)=>{setSupplier(id);setPurchase('');setSelected(undefined);}}/>
    {supplier&&<ObjectPicker key={supplier} connection={connection} source="payment-purchases" supplier={supplier}
      title="Related purchase" required value={purchase} onChange={(id,item)=>{setPurchase(id);setSelected(item);}} onResolved={setSelected}/>}
    <p className="form-wide">{payable?t('Outstanding')+' '+amount(payable):t('Choose a confirmed purchase with an outstanding balance.')}</p>
    <PaymentFields maximum={payable===undefined?undefined:payable/100}/>
    <Save busy={busy} error={error} text="Record supplier payment" disabled={!payable}/>
  </form>;
}

type EligibleItem={lineId:string;unitId?:string;name:string;imei?:string;serialNumber?:string;max:number};
const itemKey=(item:Pick<EligibleItem,'lineId'|'unitId'>)=>item.unitId??item.lineId;
function ReturnEditor({connection,supplierId,purchaseId,original,command,busy,error}:{
  connection:AtlasConnection;supplierId:string;purchaseId:string;original?:Entry;command:Command;busy:boolean;error:string;
}) {
  const {t}=usePreferences();
  const [supplier,setSupplier]=useState(original?.supplierId||supplierId);
  const [purchase,setPurchase]=useState(original?.purchaseId||purchaseId);
  const [quantities,setQuantities]=useState<Record<string,number>>(()=>Object.fromEntries((original?.items??[]).map((item)=>[itemKey(item),item.quantity])));
  const [options,setOptions]=useState<{key:string;items:EligibleItem[];error?:string}>();
  const key=JSON.stringify([supplier,purchase]);
  const current=options?.key===key?options:undefined;
  useEffect(()=>{
    if(!supplier||!purchase) return;
    const stop=new AbortController();
    void connection.purchasing<{items:EligibleItem[]}>('return-items',{supplier,id:purchase},stop.signal)
      .then(({items})=>{if(!stop.signal.aborted)setOptions({key,items});})
      .catch((failure:unknown)=>{if(!stop.signal.aborted)setOptions({key,items:[],error:atlasMessage(failure)});});
    return ()=>stop.abort();
  },[connection,key,supplier,purchase]);
  const items=(current?.items??[]).filter((item)=>quantities[itemKey(item)]>0)
    .map(({lineId,unitId})=>({lineId,unitId,quantity:quantities[itemKey({lineId,unitId})]}));
  return <form className="module-form" onSubmit={(event)=>{
    event.preventDefault();
    if (!items.length) return;
    void command('draft-return',{...(original&&{id:original.id}),purchaseId:purchase,items,...Object.fromEntries(new FormData(event.currentTarget))});
  }}>
    <ObjectPicker connection={connection} source="supplier-options" context="returns" title="Supplier" required value={supplier}
      onChange={(id)=>{setSupplier(id);setPurchase('');setQuantities({});}}/>
    {supplier&&<ObjectPicker key={supplier} connection={connection} source="return-purchases" supplier={supplier}
      title="Original purchase" value={purchase} required onChange={(id)=>{setPurchase(id);setQuantities({});}}/>}
    <p className="form-wide">{t('Choose a confirmed purchase with eligible unsold items.')}</p>
    {supplier&&purchase&&<fieldset className="form-wide"><legend>{t('Eligible purchased items')}</legend>
      {current?.error?<p role="alert">{t(current.error)}</p>:!current?<p role="status">{t('Please wait…')}</p>:
        !current.items.length?<p>{t('This purchase has no eligible items to return.')}</p>:
        current.items.map((item)=>{
          const itemId=itemKey(item);
          const title=[item.name,item.imei,item.serialNumber].filter(Boolean).join(' · ');
          const onChange=(quantity:number)=>setQuantities((values)=>({...values,[itemId]:quantity}));
          return item.unitId?<label key={itemId} className="purchase-check">
            <input type="checkbox" checked={quantities[itemId]===1} onChange={(event)=>onChange(event.target.checked?1:0)}/>{title}
          </label>:<label key={itemId}>{t('Return quantity')} · {title}
            <input type="number" min="0" max={item.max} step="1" value={quantities[itemId]??0} onChange={(event)=>onChange(Number(event.target.value))}/>
          </label>;
        })}
    </fieldset>}
    <Field name="date" label="Return date" type="date" value={original?.date??today()} required/>
    <Field name="reason" label="Reason" value={original?.reason} required/>
    <Field name="defect" label="Defect or condition" value={original?.defect} required/>
    <Field name="evidenceRef" label="Evidence reference" value={original?.evidenceRef}/>
    <Choice name="resolution" label="Requested resolution" options={resolutions} value={original?.requested}/>
    <Save busy={busy} disabled={!items.length} error={error} text="Save return draft"/>
  </form>;
}

function PaymentFields({original,maximum}:{original?:{paid:number;date:string;method:string;reference:string;notes?:string};maximum?:number}) {
  return <><Field name="amount" label="Payment amount (LKR)" type="number" min={0.01} max={maximum} required value={original&&original.paid/100}/>
    <Field name="date" label="Payment date" type="date" value={original?.date??today()} required/>
    <Choice name="method" label="Payment method" options={['Cash','Bank transfer']} value={original?.method}/>
    <Field name="reference" label="Payment reference" required value={original?.reference}/>
    <Field name="paymentNotes" label="Payment notes" value={original?.notes}/>
  </>;
}
const paymentData=(form:FormData)=>({amount:Number(form.get('amount')),date:inputText(form,'date'),method:inputText(form,'method'),
  reference:inputText(form,'reference'),notes:inputText(form,'paymentNotes')});

function OwnershipFields() {
  const {t}=usePreferences();
  return <><p>{t('Use a private evidence reference. Enter only the last four NIC characters if required.')}</p>
    <Choice name="decision" label="Ownership decision" options={['Verified','Rejected']}/>
    <Field name="nicLast4" label="NIC last four characters" maxLength={4}/>
    <Choice name="proofType" label="Evidence type" options={['Original receipt','Seller declaration','Other evidence']}/>
    <Field name="reference" label="Private evidence reference" required/>
  </>;
}
const inspectionChecks={touchscreen:'Touchscreen',camera:'Camera',audio:'Audio',charging:'Charging',network:'Network'};
function InspectionFields({owner}:{owner:boolean}) {
  return <><Choice name="decision" label="Inspection decision" options={['Pending','Passed','Failed']}/>
    {Object.entries(inspectionChecks).map(([name,label])=><Choice key={name} name={name} label={label} options={['Unknown','Pass','Fail']}/>)}
    <Choice name="activation" label="Activation lock" options={['Unknown','Clear','Locked']}/>
    <Field name="battery" label="Battery health (%)" type="number"/><Field name="display" label="Display condition"/>
    <Field name="cosmetic" label="Cosmetic condition"/><Field name="repairHistory" label="Verified repair history"/>
    <Field name="sellerRepairHistory" label="Seller-reported repair history"/>
    <Field name="defects" label="Known defects"/><Field name="accessories" label="Included accessories"/><Field name="notes" label="Notes"/>
    {owner&&<DevicePrices/>}
  </>;
}
function DevicePrices({required}:{required?:boolean}) {
  const {t}=usePreferences();
  return <fieldset><legend>{t('Individual device prices and warranty')}</legend>
      <Field name="unitPrice" label="Selling price (LKR)" type="number" required={required}/>
      <Field name="creditPrice" label="Credit price (LKR)" type="number"/>
      <Field name="discountPrice" label="Discount price (LKR)" type="number"/>
      <Field name="minimumPrice" label="Minimum selling price (LKR)" type="number"/>
      <Choice name="covered" label="Warranty" options={['No warranty','Warranty included']}/>
      <Field name="duration" label="Warranty duration" type="number"/>
      <Choice name="warrantyUnit" label="Warranty unit" options={['Days','Months','Years']}/>
      <Choice name="provider" label="Warranty provider" options={['Shop','Supplier','Manufacturer']}/>
      <Field name="terms" label="Warranty terms"/><Field name="exclusions" label="Warranty exclusions"/>
    </fieldset>;
}
const resolutions=['Replacement','Refund','Credit','Repair','Rejected'];
function ResolutionFields({rejected}:{rejected:boolean}) {
  const {t}=usePreferences();
  const [resolution,setResolution]=useState(rejected?'Restore to stock':resolutions[0]);
  const available=rejected?['Restore to stock']:resolutions;
  return <><label>{t('Supplier resolution')}<select aria-label={t('Supplier resolution')} name="resolution" value={resolution} onChange={(event)=>setResolution(event.target.value)}>
    {available.map((value)=><option key={value} value={value}>{t(value)}</option>)}</select></label>
    <Field name="reason" label="Reason" required/><Field name="reference" label="Supplier response reference" required/>
    {['Refund','Credit'].includes(resolution)&&<Field name="amount" label="Refund or credit amount (LKR)" type="number" required/>}
    {resolution==='Refund'&&<Choice name="method" label="Payment method" options={['Cash','Bank transfer']}/>}
    {['Replacement','Repair','Restore to stock'].includes(resolution)&&<label className="purchase-check"><input name="inspected" type="checkbox" required/>{t('Received items passed inspection')}</label>}
    {resolution==='Replacement'&&<label>{t('Replacement devices')}<textarea name="replacements" rows={4} maxLength={20000}/>
      <small>{t('One device per row: IMEI 1, IMEI 2, serial number, colour.')}</small></label>}
  </>;
}
function commandFields(action:string,base:object,form:FormData) {
  const values=Object.fromEntries(form);
  if (['inspect','price-device'].includes(action)) {
    const withWarranty={available:true,duration:Number(values.duration),unit:values.warrantyUnit,provider:values.provider,terms:values.terms,exclusions:values.exclusions};
    const warrantyPolicy=values.covered==='Warranty included'?withWarranty:{available:false};
    const prices=Object.fromEntries(['unitPrice','creditPrice','discountPrice','minimumPrice'].filter((key)=>values[key]!=='').map((key)=>[key,Number(values[key])]));
    const pricing=values.unitPrice?{...prices,warrantyPolicy}:undefined;
    if(action==='price-device') return {...base,pricing,reason:values.reason};
    const tests=Object.fromEntries(Object.keys(inspectionChecks).map((key)=>[key,values[key]]));
    return {...base,tests,decision:values.decision,activation:values.activation,display:values.display,cosmetic:values.cosmetic,
      repairHistory:values.repairHistory,sellerRepairHistory:values.sellerRepairHistory,defects:values.defects,accessories:values.accessories,notes:values.notes,
      ...(values.battery&&{battery:Number(values.battery)}),...(pricing&&{pricing})};
  }
  if (action==='resolve') return {...base,resolution:values.resolution,reason:values.reason,reference:values.reference,
    ...(values.amount&&{amount:Number(values.amount)}),...(values.method&&{method:values.method}),...(values.inspected&&{inspected:true}),
    ...(values.resolution==='Replacement'&&{replacements:cells(inputText(form,'replacements')).map(([imei,imei2,serialNumber,color])=>({imei,imei2,serialNumber,color}))})};
  return {...base,...values};
}

function LedgerTable({rows}:{rows:Entry[]}) {
  const {t}=usePreferences();
  return <div className="table-wrap"><table><thead><tr><th>{t('Date')}</th><th>{t('Transaction')}</th><th>{t('Amount')}</th><th>{t('Balance')}</th></tr></thead>
    <tbody>{rows.map((row)=><tr key={row.id}><td>{row.date}</td><td>{t(row.kind??'')} <small>{row.voucher??row.reference??row.purchaseRef}</small></td>
      <td>{amount(row.acquired??row.paid??row.credit??row.refund??row.adjustment)}</td><td>{amount(row.running)}</td></tr>)}</tbody></table>
    {!rows.length&&<p>{t('No supplier transactions found.')}</p>}</div>;
}
function PrintPreview({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const {t}=usePreferences();
  const [layout,setLayout]=useState('A4');
  return <>{createPortal(<article className="supplier-print" data-layout={layout}><h1>{title}</h1>{children}</article>,document.body)}
    <Dialog title={title} close={onClose}>
      <label>{t('Paper size')}<select aria-label={t('Paper size')} value={layout} onChange={(event)=>setLayout(event.target.value)}>
        <option>A4</option><option>58 mm</option><option>80 mm</option></select></label>
      <div className="supplier-print-preview" data-layout={layout}>{children}</div>
      <button type="button" className="primary-button" onClick={()=>window.print()}>{t('Print')}</button>
    </Dialog>
  </>;
}
