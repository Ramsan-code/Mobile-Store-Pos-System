import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Printer, ScanBarcode, X } from 'lucide-react';
import { testCode } from '../../shared/retail-labels.mjs';
import ModalBackdrop from '../components/ModalBackdrop';
import { usePreferences } from '../locales/Preferences';
import type { AtlasConnection } from '../repositories/atlasRepository';
import type { ShopSettings } from '../types/database';
import { sizes } from '../utils/labels';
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

export default function PrinterPanel({settings,admin,connection}:{settings:ShopSettings;admin:boolean;connection?:AtlasConnection}) {
  const {t}=usePreferences();
  const [p,set]=useState(()=>savedPrinter()??printerDefaults);
  const [kind,choose]=useState<Sample>('receipt');
  const [opened,open]=useState(false);
  const [at,time]=useState(()=>new Date());
  const [message,say]=useState('');
  const [busy,wait]=useState(false);
  const [printing,printJob]=useState(false);
  const mounted=useRef(false);
  useEffect(()=>{
    mounted.current=true;
    const done=()=>printJob(false);
    window.addEventListener('afterprint',done);
    return ()=>{mounted.current=false;window.removeEventListener('afterprint',done);};
  },[]);
  const {label,width,height}=paper(kind,p);
  const valid=validPrinter(p);
  const fits=valid && (!label || !!testLabelLayout(p,kind==='barcode'));
  const issue = !valid ? 'Check dimensions, margins, copies and visible fields.' :
    !fits ? 'Choose a larger label or fewer fields to fit the barcode and text.' : '';
  const preset=sizes.find(size=>size===p.width+' × '+p.height);
  const [custom,setCustom]=useState(!preset);
  const change=(patch:Partial<typeof p>)=>{if(admin){set({...p,...patch});say('');}};
  async function perform(save:boolean) {
    if (busy || (save ? !admin || !valid : !fits || !opened)) return;
    wait(true);say('');
    try {
      if (connection) {
        const response=await connection.request<{allowed:boolean}>(save?'printer:configure':'printer:test');
        if (!response.allowed) throw new Error();
      }
      if (!mounted.current) return;
      if (save) {
        localStorage.setItem(printerKey,JSON.stringify(p));
        say('Printer settings saved on this device.');
      } else {
        flushSync(()=>printJob(true));
        window.print();
      }
    } catch {say(save?'Could not save printer settings.':'Could not start printing. Check access and try again.');}
    finally {wait(false);}
  }
  const number=(key:'margin'|'font'|'width'|'height'|'gap'|'inset'|'copies',title:string,min:number,max:number)=>
    <label>{t(title)}<input type="number" min={min} max={max} step={key==='copies'?1:0.1} value={Number.isNaN(p[key])?'':p[key]}
      onChange={event=>{if(key==='width'||key==='height')setCustom(true);change({[key]:event.target.valueAsNumber});}}/></label>;
  const toggle=(key:'shop'|'product'|'price'|'barcode'|'rotate'|'landscape',title:string)=>
    <label className="settings-check"><input type="checkbox" checked={p[key]} onChange={event=>change({[key]:event.target.checked})}/>{t(title)}</label>;
  const sample=<PrinterSample kind={kind} settings={settings} p={p} at={at}/>;
  const [available,setAvailable]=useState(0);
  const region=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const observer=new ResizeObserver(([entry])=>setAvailable(entry.contentRect.width));
    if(region.current) observer.observe(region.current);
    return ()=>observer.disconnect();
  },[opened]);
  const zoom=available && fits?Math.min(1,available*25.4/(width*96)):1;
  const preview=<div ref={region} className="printer-preview" tabIndex={0} role="region" aria-label={t('Print preview')}>
    {fits ? <div style={{zoom}}>{sample}</div> : <p role="alert">{t(issue)}</p>}</div>;
  function show(next:Sample) {choose(next);time(new Date());say('');open(true);}
  const close=()=>{if(!busy){printJob(false);open(false);say('');}};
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
          <label>{t('Label size')}<select aria-label={t('Label size')} value={custom?'':preset??''} onChange={event=>{
            const size=event.target.value;setCustom(!size);
            if(size){const [width,height]=size.split(' × ').map(Number);change({width,height});}
          }}>{sizes.map(size=><option key={size} value={size}>{size} mm</option>)}<option value="">{t('Custom')}</option></select></label>
          <div className="tag-grid">{number('width','Width (mm)',20,150)}{number('height','Height (mm)',10,150)}
            {number('inset','Label margin (mm)',0,10)}{number('gap','Gap (mm)',0,20)}
            {number('copies','Label copies',1,500)}{toggle('rotate','Rotate 90°')}</div>
        </section>
        <section className="printer-card">
          <h3>{t('Label content')}</h3>
          {toggle('shop','Shop name')}{toggle('product','Product name')}{toggle('price','Selling price')}{toggle('barcode','Barcode')}
          <p>{t('The barcode test always includes a scannable code. The price label follows your visibility settings.')}</p>
        </section>
      </div>
      <div className="printer-actions">
        <button className="primary-button" type="button" disabled={!valid} onClick={()=>void perform(true)}>{t('Save Settings')}</button>
        <button className="secondary-button" type="button" onClick={()=>{change(printerDefaults);setCustom(false);say('Defaults loaded. Save to apply.');}}>{t('Reset to Defaults')}</button>
      </div>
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
      <header className="modal-header"><h2 id="test-title">{t(tests[kind])}</h2><button className="icon-button" aria-label={t('Close')} disabled={busy} onClick={close}><X/></button></header>
      {preview}
      {message && <p role="alert">{t(message)}</p>}
      <footer className="modal-footer">
        <button className="secondary-button" disabled={busy} onClick={close}>{t('Cancel')}</button>
        <button type="button" className="primary-button" disabled={!fits||busy} onClick={()=>void perform(false)}>{t('Print')}{label?' ('+p.copies+')':''}</button>
      </footer>
    </section></ModalBackdrop>}
    {opened && fits && createPortal(<div className={printing?"printer-job":"pending-printer-job"}>
      <style>{'@page printerTest {size:'+width+'mm '+height+'mm; margin:0;}'}</style>
      {Array.from({length:label?p.copies:1},(_,i)=><div key={i}>{sample}</div>)}
    </div>,document.body)}
  </section>;
}
