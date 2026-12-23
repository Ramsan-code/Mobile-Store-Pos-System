import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer, ScanBarcode, X } from 'lucide-react';
import { testCode } from '../../shared/retail-labels.mjs';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { ShopSettings } from '../types/database';
import { StickerControls, StickerRows, CalibrationMark } from '../components/StickerControls';
import { rollGeometry, stickerOnly, type StickerSettings } from '../../shared/sticker-settings.mjs';
import { invalidSize, invalidRoll } from '../utils/labels';
import { printerDefaults, printerKey, savedPrinter, testLabelLayout, validPrinter } from '../utils/printer';
import { paper, PrinterSample, tests, type Sample } from './PrinterSamples';
import '../printer.css';

function ScannerCheck() {
  const {t}=usePreferences();
  const input=useRef<HTMLInputElement>(null);
  const [value,setValue]=useState('');
  const [finished,setFinished]=useState(false);
  return <section className="printer-card">
    <h3><ScanBarcode aria-hidden="true"/>{t('Barcode Scanner Test')}</h3>
    <p>{t('Select the field, scan the test label and press Enter if the scanner does not send it.')}</p>
    <form onSubmit={event=>{event.preventDefault();setFinished(true);input.current?.select();}}>
      <label>{t('Scan test barcode')}<input ref={input} autoComplete="off" spellCheck={false} value={value}
        onChange={event=>{setFinished(false);setValue(event.target.value);}}/></label>
      <div className="printer-actions">
        <button className="secondary-button" type="button" onClick={()=>{input.current?.focus();input.current?.select();}}>{t('Start scan')}</button>
        <button className="primary-button" type="submit" disabled={!value}>{t('Check barcode')}</button>
        <button className="secondary-button" type="button" onClick={()=>{setValue('');setFinished(false);input.current?.focus();}}>{t('Clear and retry')}</button>
      </div>
    </form>
    <dl className="scan-result">
      <dt>{t('Expected barcode')}</dt><dd>{testCode}</dd>
      <dt>{t('Detected barcode')}</dt><dd>{value||'—'}</dd>
      <dt>{t('Character count')}</dt><dd>{Array.from(value).length}</dd>
    </dl>
    <strong role="status">{finished && value ? t(value===testCode?'Barcode matches':'Barcode mismatch'):t('Waiting for scan')}</strong>
  </section>;
}

export default function PrinterPanel({settings,admin,connection,saveShop}:{saveShop:(value:StickerSettings)=>Promise<void>;settings:ShopSettings;admin:boolean;connection?:AtlasConnection}) {
  const {t}=usePreferences();
  const [p,set]=useState(()=>savedPrinter(settings.sticker)??printerDefaults);
  const [kind,choose]=useState<Sample>('receipt');
  const [opened,open]=useState(false);
  const [at,time]=useState(()=>new Date());
  const [message,say]=useState('');
  const [busy,wait]=useState(false);
  const [calibration,setCalibration]=useState(0);
  const [single,setSingle]=useState(false);
  const [printing,printJob]=useState(false);
  const mounted=useRef(false);
  useEffect(()=>{
    mounted.current=true;
    const done=()=>{printJob(false);setSingle(false);};
    window.addEventListener('afterprint',done);
    return ()=>{mounted.current=false;window.removeEventListener('afterprint',done);};
  },[]);
  const {label,width,height}=paper(kind,p);
  const valid=validPrinter(p);
  const roll=rollGeometry(p);
  const tooNarrow=roll.width+1e-8<roll.minimum;
  const layout=label && !calibration && valid ? testLabelLayout(p,kind==='barcode') : undefined;
  const issue = tooNarrow ? invalidRoll : !valid ? invalidSize :
    calibration && (p.width-p.left-p.right<6 || p.height-p.top-p.bottom<5) ?
      'The calibration numbers need more space.' : layout?.error??'';
  const fits=!issue;
  const [generation,resetControls]=useState(0);
  const change=(patch:Partial<typeof p>)=>{if(admin){set({...p,...patch});say('');}};
  const compact=()=>{change({shop:false,product:false,barcode:true,readable:false,price:true,sku:false});if(!opened)choose('price');};
  const adjust=(patch:Partial<StickerSettings>)=>{change(patch);if(!label)choose('barcode');};
  async function perform(save:boolean,shop=false,one=false) {
    if (busy || (save ? !admin || !valid : !fits || !opened)) return;
    wait(true);say('');
    try {
      if (connection) {
        const response=await connection.request<{allowed:boolean}>(save?'printer:configure':'printer:test');
        if (!response.allowed) throw new Error();
      }
      if (!mounted.current) return;
      if (save) {
        if (shop) {
          await saveShop(stickerOnly(p));
          const previous=savedPrinter();
          if(previous) {
            try {localStorage.setItem(printerKey,JSON.stringify({...previous,useShopSticker:true}));}
            catch {say('Shop default saved. This browser could not clear the local override.');return;}
          }
          say('Shop sticker defaults saved.');
          return;
        }
        localStorage.setItem(printerKey,JSON.stringify({...p,useShopSticker:false}));
        say('Printer settings saved on this device.');
      } else {
        flushSync(()=>{setSingle(one);printJob(true);});
        window.print();
      }
    } catch {say(save?'Could not save printer settings.':'Could not start printing. Check access and try again.');}
    finally {wait(false);}
  }
  const number=(key:'margin'|'font'|'copies'|'offsetX'|'offsetY',title:string,min:number,max:number)=>
    <label>{t(title)}<input type="number" min={min} max={max} step={key==='copies'?1:'any'} value={Number.isNaN(p[key])?'':p[key]}
      onChange={event=>{change({[key]:event.target.valueAsNumber});}}/></label>;
  const toggle=(key:'shop'|'product'|'price'|'barcode'|'readable'|'sku'|'landscape',title:string)=>
    <label className="settings-check"><input type="checkbox" checked={p[key]} onChange={event=>{change({[key]:event.target.checked});if(key!=='landscape')choose('price');}}/>{t(title)}</label>;
  const copies=calibration ? calibration*p.columns : p.columns>1 && p.copies===1 ? p.columns : p.copies;
  const sample=<PrinterSample kind={kind} settings={settings} p={p} at={at}/>;
  const stickers=(count:number)=><StickerRows p={p} labels={Array.from({length:count},(_,index)=>
    calibration ? <CalibrationMark p={p} position={index+1}/> : sample)}/>;
  const [available,setAvailable]=useState(0);
  const region=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setAvailable(entry.contentRect.width));
    if(region.current) observer.observe(region.current);
    return ()=>observer.disconnect();
  },[opened]);
  const zoom=available && fits?Math.min(1,available*25.4/(width*96)):1;
  const preview=<div ref={region} className="printer-preview" tabIndex={0} role="region" aria-label={t('Print preview')}>
    {fits ? <div style={{zoom}}>{label?stickers(calibration?copies:Math.min(p.columns,copies)):sample}</div> : <p role="alert">{t(issue)} {layout?.required && layout.required.toFixed(3)+' mm'}</p>}</div>;
  function show(next:Sample,rows=0) {setCalibration(rows);choose(next);time(new Date());say('');open(true);}
  const close=()=>{if(!busy){printJob(false);setSingle(false);setCalibration(0);open(false);say('');}};
  return <section className="panel settings-panel printer-panel" aria-labelledby="printer-heading">
    <h2 id="printer-heading">{t('Printer & Barcode Settings')}</h2>
    <p>{t('Select the installed printer in the print dialog. Match the paper, use actual size and turn off browser headers and footers.')}</p>
    <p>{t('Check the printed sheet and scan the label. The browser cannot confirm physical printing.')}</p>
    {admin && <fieldset className="printer-controls" disabled={busy}>
      <legend>{t('Printer defaults for this device')}</legend>
      <div className="printer-grid">
        <section className="printer-card">
          <h3>{t('Receipts and documents')}</h3>
          <label>{t('Receipt paper size')}<select aria-label={t('Receipt paper size')} value={p.paper} onChange={event=>change({paper:event.target.value})}>
            <option value="58">58 mm</option><option value="80">80 mm</option><option value="A4">A4</option>
          </select></label>
          {number('margin','Print margin (mm)',0,8)}
          {number('font','Font size (pt)',8,14)}
          {toggle('landscape','Landscape orientation')}
        </section>
        <section className="printer-card">
          <h3>{t('Barcode stickers')}</h3>
          <StickerControls key={generation} p={p} change={adjust} compact={compact}/>
          {number('copies','Label copies',1,500)}
        </section>
        <section className="printer-card">
          <h3>{t('Label content')}</h3>
          {toggle('shop','Shop name')}{toggle('product','Product name')}{toggle('price','Selling price')}{toggle('barcode','Barcode')}{toggle('readable','Barcode number')}{toggle('sku','SKU')}
          <p>{t('The barcode test always includes a scannable code. The price label follows your visibility settings.')}</p>
        </section>
      </div>
      <div className="printer-actions">
        <button className="primary-button" type="button" disabled={!valid} onClick={()=>void perform(true)}>{t('Save Settings')}</button>
        <button className="secondary-button" type="button" disabled={!valid} onClick={()=>void perform(true,true)}>{t('Save shop sticker default')}</button>
        <button className="secondary-button" type="button" onClick={()=>{change(printerDefaults);resetControls(generation+1);say('Defaults loaded. Save to apply.');}}>{t('Reset to Defaults')}</button>
      </div>
      <p>{t('Save Settings applies to this browser. A shop sticker default applies to tills without a local override.')}</p>
      {!valid && <p role="alert">{t(tooNarrow?invalidRoll:invalidSize)}</p>}
      <section className="printer-card calibration-panel">
        <h3>{t('Printer Calibration')}</h3>
        <p>{t('Measure the roll including the liner. Match the driver paper size above, use 100% scale, zero margins and turn off browser headers and footers.')}</p>
        <p>{t('Select gap sensing in the driver. Load the roll and run the gap sensor calibration for your printer model. Feed one row to check the stop position.')}</p>
        <p>{t('Check the numbered borders. Positive offsets move right and down before rotation. Verify three rows for drift before saving.')}</p>
        <div className="tag-grid">{number('offsetX','Calibration X (mm)',-p.left,p.right)}
          {number('offsetY','Calibration Y (mm)',-p.top,p.bottom)}</div>
        <div className="printer-actions">
          <button type="button" className="secondary-button" onClick={()=>show('barcode',1)}>{t('Print one calibration row')}</button>
          <button type="button" className="secondary-button" onClick={()=>show('barcode',3)}>{t('Print three calibration rows')}</button>
          <button type="button" className="primary-button" disabled={!valid} onClick={()=>void perform(true)}>{t('Save calibration')}</button>
          <button type="button" className="secondary-button" onClick={()=>change({offsetX:0,offsetY:0})}>{t('Reset calibration')}</button>
        </div>
      </section>
    </fieldset>}
    {!opened && message && <p role="status">{t(message)}</p>}
    <div className="printer-grid">
      <section className="printer-card"><h3>{t('Test prints')}</h3>
        {(Object.keys(tests) as Sample[]).map(key=><button key={key} type="button" className="secondary-button" onClick={()=>show(key)}>
          <Printer size={18} aria-hidden="true"/>{t(tests[key])}</button>)}
      </section>
      <section className="printer-card"><h3>{t('Print preview')}</h3>
        <select aria-label={t('Preview document')} value={kind} onChange={event=>{choose(event.target.value as Sample);time(new Date());}}>
          {Object.entries(tests).map(([key,name])=><option key={key} value={key}>{t(name)}</option>)}</select>
        {!opened && preview}
      </section>
      <ScannerCheck/>
    </div>
    {opened && <ModalBackdrop onClose={close}><section role="dialog" aria-modal="true" className="repair-modal printer-dialog" aria-labelledby="test-title">
      <header className="modal-header"><h2 id="test-title">{t(calibration?'Printer Calibration':tests[kind])}</h2><button className="icon-button" aria-label={t('Close')} disabled={busy} onClick={close}><X/></button></header>
      {label && admin && <details className="test-controls"><summary>{t('Label size')}</summary>
        <StickerControls p={p} change={adjust} compact={compact}/></details>}
      {preview}
      {message && <p role="alert">{t(message)}</p>}
      <footer className="modal-footer">
        <button className="secondary-button" disabled={busy} onClick={close}>{t('Cancel')}</button>
        {label && !calibration && copies>1 && <button type="button" className="secondary-button" disabled={!fits||busy}
          onClick={()=>void perform(false,false,true)}>{t('Print one test sticker')}</button>}
        <button type="button" className="primary-button" disabled={!fits||busy} onClick={()=>void perform(false)}>{t('Print')}{label?' ('+copies+')':''}</button>
      </footer>
    </section></ModalBackdrop>}
    {opened && fits && createPortal(<div className={printing?"printer-job":"pending-printer-job"}>
      <style>{'@page printerTest {size:'+width+'mm '+height+'mm; margin:0;}'}</style>
      {label?stickers(printing && !single?copies:1):sample}
    </div>,document.body)}
  </section>;
}
