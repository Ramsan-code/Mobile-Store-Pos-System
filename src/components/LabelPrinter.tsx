import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer, X } from 'lucide-react';
import { retailLabels, type LabelData } from '../../shared/retail-labels.mjs';
import { usePreferences } from '../locales/Preferences';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { Database, PriceType } from '../types/database';
import { money } from '../utils/presentation';
import { defaults, fields, labelLayout, requestedCopies, sizes, type Field, type LabelRequest } from '../utils/labels';
import { useAccess } from './EmployeeAccess';
import ModalBackdrop from './ModalBackdrop';
import { savedPrinter, stickerFields } from '../utils/printer';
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
  const [saved] = useState(savedPrinter);
  const [visible,setVisible] = useState<Field[]>(saved?stickerFields(saved):defaults);
  const [preset,setPreset] = useState(saved ? sizes.find(size=>size===saved.width+' × '+saved.height) ?? '' : sizes[2]);
  const [dimensions,setDimensions] = useState({width:saved?.width??50,height:saved?.height??30,margin:saved?.inset??1,gap:saved?.gap??0});
  const [rotate,setRotate] = useState(saved?.rotate??false);
  const mounted = useRef(false);
  const [busy,setBusy] = useState(false);
  const [printing,setPrinting] = useState(false);
  const [focus,setFocus] = useState('');
  const {width,height,margin,gap} = dimensions;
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
    return [{item,count:Object.hasOwn(copies,item.code)?copies[item.code]:count,layout:labelLayout(item,visible,width,height,margin)}];
  }),[data,batch,copies,visible,width,height,margin,saved]);
  const selected = rows.filter(row=>row.count>0);
  const total = selected.reduce((sum,row)=>sum+row.count,0);
  const preview = selected.find(row=>row.item.code===focus) ?? selected[0];
  const problem = !data ? error || 'Loading products…' : !rows.length ? 'No eligible stock. Device labels require inventory access.' :
    new Set(rows.map(row=>row.item.code.toLowerCase())).size!==rows.length ? 'That SKU or barcode is already in use.' :
    width<20 || height<10 || width>150 || height>150 || margin<0 || gap<0 || gap>20 ||
    selected.some(row=>!row.layout) ? 'Choose a larger label or fewer fields to fit the barcode and text.' :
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
    if (!layout || !data || item[price]===undefined) return null;
    const values:Record<Field,string> = {
      'Shop name':data.shopName,'Product name':item.name,'Brand and model':[item.brand,item.model].filter(Boolean).join(' '),
      'Selling price':money(item[price]), Barcode:'','Barcode number':item.code,SKU:item.sku,IMEI:item.imei ? 'IMEI '+item.imei : '',
      Warranty:item.warranty ? t('Warranty')+' '+item.warranty.duration+' '+t(item.warranty.unit) : '',
    };
    return <div className="price-tag" style={{width:width+'mm',height:height+'mm',padding:margin+'mm'}}>
      {fields.filter(field=>layout.content.includes(field)).map(field=>{
        if (field==='Barcode' && layout.bars) return <svg key={field} aria-label={layout.bars.format} role="img"
          width="100%" height={layout.barHeight+'mm'} viewBox={'0 0 '+layout.bars.modules+' 1'} preserveAspectRatio="none">
          <path d={layout.bars.path} fill="black"/></svg>;
        const value = values[field];
        const amount = field==='Selling price';
        return <div key={field} className={amount?'tag-amount':''}
          style={amount?{fontSize:Math.min(3.2,layout.space/(value.length*.62))+'mm'}:undefined}>{value}</div>;
      })}
    </div>;
  }
  const paperWidth = rotate?height:width;
  const paperHeight = (rotate?width:height)+gap;
  const orientation = rotate ? {transform:'translateX('+height+'mm) rotate(90deg)',transformOrigin:'top left'} : undefined;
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
          <label>{t('Label size')}<select value={preset} onChange={event=>{
            const value=event.target.value;
            setPreset(value);
            if(value) {
              const [width,height]=value.split(' × ').map(Number);
              setDimensions({...dimensions,width,height});
            }
          }}>{sizes.map(size=><option key={size} value={size}>{size} mm</option>)}<option value="">{t('Custom')}</option></select></label>
          {(['width','height','margin','gap'] as const).map(key=><label key={key}>{t(key+' (mm)')}
            <input type="number" min={0} step="0.1" value={dimensions[key]} onChange={event=>{
              if(key==='width'||key==='height') setPreset('');
              setDimensions({...dimensions,[key]:Number(event.target.value)});
            }}/></label>)}
        </div>
        <div className="tag-options">{fields.filter(field=>field!=='IMEI'||rows.some(row=>row.item.imei)).map(field=><label key={field}>
          <input type="checkbox" checked={visible.includes(field)} onChange={()=>setVisible(visible.includes(field)?visible.filter(v=>v!==field):[...visible,field])}/>{t(field)}
        </label>)}<label><input type="checkbox" checked={rotate} onChange={()=>setRotate(!rotate)}/>{t('Rotate 90°')}</label></div>
      </div>
      <aside>
        <h3>{t('Label preview')}</h3>
        {selected.length>1 && <select aria-label={t('Label preview')} value={preview?.item.code} onChange={event=>setFocus(event.target.value)}>
          {selected.map(({item})=><option key={item.code} value={item.code}>{item.name} · {item.code}</option>)}</select>}
        <div className="tag-preview">{preview && <div style={{width:paperWidth+'mm',height:paperHeight+'mm'}}>
          <div style={orientation}>{sticker(preview)}</div>
        </div>}</div>
        <p>{t('Choose matching printer stock and actual size. Disable page headers and footers.')}</p>
        <p>{t('If a sticker differs from checkout, explain the current price before selling and reprint the label.')}</p>
        {(error || problem) && <p role="alert">{t(problem || error)}</p>}
      </aside>
    </div>
    <footer className="modal-footer"><button type="button" className="secondary-button" onClick={close}>{t('Cancel')}</button>
      <button type="button" className="primary-button" disabled={!!problem||busy} onClick={print}><Printer size={18}/>{t('Print')} ({total})</button></footer>
    {printing && !problem && createPortal(<div className="tag-roll">
      <style>{'@page retailTag { size: '+paperWidth+'mm '+paperHeight+'mm; margin: 0; }'}</style>
      {selected.flatMap(row=>Array.from({length:row.count},(_,index)=><div className="tag-sheet" key={row.item.code+'-'+index}
        style={{width:paperWidth+'mm',height:paperHeight+'mm'}}>
        <div style={orientation}>{sticker(row)}</div>
      </div>))}
    </div>,document.body)}
  </section></ModalBackdrop>;
}
