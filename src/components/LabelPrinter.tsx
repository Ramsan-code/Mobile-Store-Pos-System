import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { retailLabels, type LabelData } from '../../shared/retail-labels.mjs';
import { usePreferences } from '../locales/Preferences';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { Database, PriceType } from '../types/database';
import { money } from '../utils/presentation';
import { fields, labelLayout, requestedCopies, stickerPaper, type Field, type LabelRequest } from '../utils/labels';
import { useAccess } from './EmployeeAccess';
import ModalBackdrop from './ModalBackdrop';
import { StickerControls, Sticker, StickerRows } from './StickerControls';
import { printerDefaults, savedPrinter, stickerFields } from '../utils/printer';
import '../labels.css';

type Source = {db:Database;connection?:AtlasConnection;allowed:boolean};
export const LabelSource = createContext<Source | null>(null);
const prices = {cash:'Cash price',credit:'Credit price',discount:'Discount price'};

export default function LabelButton({items,bulk=false}:{items:LabelRequest[];bulk?:boolean}) {
  const source = useContext(LabelSource);
  const grant = useAccess();
  const {t} = usePreferences();
  const [batch,setBatch] = useState<LabelRequest[]>();
  if (!source?.allowed || !grant('catalog.labels') || !items.length) return null;
  return <>
    <button type="button" className="secondary-button label-launch" onClick={()=>setBatch(items)}>
      <Printer size={17} aria-hidden="true"/>{t(bulk?'Print labels':'Print price label')}
    </button>
    {batch && createPortal(<LabelDialog source={source} batch={batch} close={()=>setBatch(undefined)}/>,document.body)}
  </>;
}

function LabelDialog({source,batch,close}:{source:Source;batch:LabelRequest[];close:()=>void}) {
  const {t} = usePreferences();
  const {connection,db} = source;
  const ids = useMemo(()=>[...new Set(batch.map(item=>item.productId))],[batch]);
  const [data,setData] = useState<LabelData>();
  const [error,setError] = useState('');
  const [copies,setCopies] = useState<Record<string,number>>({});
  const [price,setPrice] = useState<PriceType>('cash');
  const [saved] = useState(()=>savedPrinter(db.settings.sticker)??printerDefaults);
  const [visible,setVisible] = useState<Field[]>(()=>stickerFields(saved));
  const [dimensions,setDimensions] = useState(saved);
  const mounted = useRef(false);
  const [busy,setBusy] = useState(false);
  const [printing,setPrinting] = useState(false);
  const [focus,setFocus] = useState('');
  useEffect(()=>{
    mounted.current = true;
    const cancel = new AbortController();
    const done = ()=>setPrinting(false);
    window.addEventListener('afterprint',done);
    if (connection) {
      void connection.labels(ids,cancel.signal).then(result=>{
        if (!cancel.signal.aborted) setData(result);
      }).catch(()=>{if (!cancel.signal.aborted) setError('Could not load labels. Reopen and try again.');});
    } else {
      setData(retailLabels(db.products.filter(item=>ids.includes(item.id)),db.stockUnits,db.settings.shopName));
    }
    return ()=>{mounted.current=false;cancel.abort();window.removeEventListener('afterprint',done);};
  },[connection,db,ids]);

  const rows = useMemo(()=> (data?.records ?? []).flatMap(item=>{
    const count = requestedCopies(batch,item) * (batch.some(request=>request.quantity!==undefined)?1:saved?.copies??1);
    if (!count) return [];
    return [{item,count:Object.hasOwn(copies,item.code)?copies[item.code]:count,layout:labelLayout(item,visible,dimensions,price)}];
  }),[data,batch,copies,visible,dimensions,price,saved]);
  const selected = rows.filter(row=>row.count>0);
  const total = selected.reduce((sum,row)=>sum+row.count,0);
  const failure=selected.find(row=>row.layout.error);
  const expanded=total<=500 && selected.every(row=>Number.isInteger(row.count))
    ? selected.flatMap(row=>Array<typeof row>(row.count).fill(row)) : [];
  const index=Math.max(0,expanded.findIndex(row=>row.item.code===focus));
  const start=Math.floor(index/dimensions.columns)*dimensions.columns;
  const problem = !data ? error || 'Loading products…' : !rows.length ? 'No eligible stock. Device labels require inventory access.' :
    new Set(rows.map(row=>row.item.code.toLowerCase())).size!==rows.length ? 'That SKU or barcode is already in use.' :
    failure ? failure.layout.error :
    !total || total>500 || rows.some(row=>!Number.isInteger(row.count)||row.count<0) ? 'Select 1 to 500 labels using whole quantities.' :
    selected.some(row=>row.item[price]===undefined) ? 'This price is unavailable for a selected item.' : '';
  async function print() {
    if (problem || busy) return;
    setBusy(true);
    try {
      if (connection) {
        const latest = await connection.labels(ids);
        if (!mounted.current) return;
        if (JSON.stringify(latest)!==JSON.stringify(data)) {
          setData(latest);
          setError('Stock or prices changed. Review the updated preview before printing.');
          return;
        }
      }
      setError('');
      flushSync(()=>setPrinting(true));
      window.print();
    } catch { setError('Could not load labels. Reopen and try again.'); }
    finally { setBusy(false); }
  }

  function sticker({item,layout}:typeof rows[number]) {
    if (layout.error!==null || !data || item[price]===undefined) return null;
    return <Sticker p={dimensions} item={item} shop={data.shopName} layout={layout} price={price}/>;
  }
  const {width:paperWidth,height:paperHeight}=stickerPaper(dimensions);
  return <ModalBackdrop onClose={close}><section className="repair-modal label-dialog" role="dialog" aria-modal="true" aria-labelledby="label-title">
    <header className="modal-header"><h2 id="label-title">{t('Barcode and price labels')}</h2>
      <button type="button" className="icon-button" aria-label={t('Close')} onClick={close}><X/></button></header>
    <div className="tag-body" inert={busy}>
      <div>
        {rows.length>1 && <button type="button" className="subtle-button" onClick={()=>setCopies(
          selected.length ? Object.fromEntries(rows.map(row=>[row.item.code,0])) : {}
        )}>{t(selected.length?'Clear selection':'Select all')}</button>}
        <div className="tag-items">{rows.map(({item,count})=><div key={item.code}>
          <label><input type="checkbox" checked={count>0} onChange={()=>setCopies({...copies,[item.code]:count?0:1})}/>
            <span>{item.name}<small>{item.unitId?'IMEI '+item.imei:item.sku} · {item.code} · {money(item[price])}</small></span></label>
          <input aria-label={t('Quantity')+' '+item.code} type="number" min={0} max={500} value={count}
            onFocus={()=>setFocus(item.code)} onChange={event=>setCopies({...copies,[item.code]:Number(event.target.value)})}/>
        </div>)}</div>
        {data && batch.some(request=>!rows.some(({item})=>requestedCopies([request],item))) &&
          <p role="status">{t('Some items are unavailable or require inventory access.')}</p>}
        <div className="tag-grid">
          <label>{t('Price type')}<select value={price} onChange={event=>setPrice(event.target.value as PriceType)}>
            {Object.entries(prices).map(([key,title])=><option key={key} value={key}>{t(title)}</option>)}</select></label>
        </div>
        <StickerControls p={dimensions} change={patch=>{
          setDimensions({...dimensions,...patch});
          if(patch.readable) setVisible(['Selling price','Barcode','Barcode number']);
        }}
          compact={()=>setVisible(['Selling price','Barcode'])}/>
        <div className="tag-options">{fields.filter(field=>field!=='IMEI'||rows.some(row=>row.item.imei)).map(field=><label key={field}>
          <input type="checkbox" checked={visible.includes(field)} onChange={()=>setVisible(visible.includes(field)?visible.filter(v=>v!==field):[...visible,field])}/>{t(field)}
        </label>)}</div>
      </div>
      <aside>
        <h3>{t('Label preview')}</h3>
        {selected.length>1 && <select aria-label={t('Label preview')} value={expanded[index]?.item.code} onChange={event=>setFocus(event.target.value)}>
          {selected.map(({item})=><option key={item.code} value={item.code}>{item.name} · {item.code}</option>)}</select>}
        <div className="tag-preview">{!problem && <StickerRows p={dimensions}
          labels={expanded.slice(start,start+dimensions.columns).map(sticker)}/>}</div>
        {!problem && <p>{t('Rows')} · {Math.ceil(total/dimensions.columns)}</p>}
        <p>{t('Choose matching printer stock and actual size. Disable page headers and footers.')}</p>
        <p>{t('If a sticker differs from checkout, explain the current price before selling and reprint the label.')}</p>
        {(error || problem) && <p role="alert">{t(problem || error)}{failure && <><br/>{failure.item.name} · {failure.item.code}
          {failure.layout.required && ' · '+failure.layout.required.toFixed(3)+' mm'}</>}</p>}
      </aside>
    </div>
    <footer className="modal-footer"><button type="button" className="secondary-button" onClick={close}>{t('Cancel')}</button>
      <button type="button" className="primary-button" disabled={!!problem||busy} onClick={print}><Printer size={18}/>{t('Print')} ({total})</button></footer>
    {printing && !problem && createPortal(<div className="tag-roll">
      <style>{'@page retailTag { size: '+paperWidth+'mm '+paperHeight+'mm; margin: 0; }'}</style>
      <StickerRows p={dimensions} labels={expanded.map(sticker)}/>
    </div>,document.body)}
  </section></ModalBackdrop>;
}
