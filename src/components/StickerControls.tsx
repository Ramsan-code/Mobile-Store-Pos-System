import { useState, type ReactNode } from 'react';
import { rollGeometry, type StickerSettings } from '../../shared/sticker-settings.mjs';
import type { RetailLabel } from '../../shared/retail-labels.mjs';
import { usePreferences } from '../locales/Preferences';
import { sizes, threeColumnPreset, packRows, type Field, type StickerLayout } from '../utils/labels';
import { money } from '../utils/presentation';
import type { PriceType } from '../types/database';
import '../labels.css';

export function StickerControls({p,change,compact}:{p:StickerSettings;change:(patch:Partial<StickerSettings>)=>void;compact:()=>void}) {
  const {t}=usePreferences();
  const preset=sizes.find(value=>value===p.width+' × '+p.height);
  const [custom,setCustom]=useState(!preset);
  const input=(key:'mediaWidth'|'mediaLeft'|'mediaRight'|'priceFont'|'width'|'height'|'left'|'right'|'top'|'bottom'|'gapX'|'gap'|'offsetX'|'offsetY'|'labelFont'|'barHeight'|'moduleWidth'|'dpi',title:string,min=0)=>
    <label>{t(title)}<input type="number" min={min} step={key==='dpi'?1:'any'} value={Number.isFinite(p[key])?p[key]:''}
      onChange={event=>{
        if(key==='width'||key==='height')setCustom(true);
        change({[key]:event.target.valueAsNumber});
      }}/></label>;
  const page=rollGeometry(p);
  return <div className="sticker-controls">
    <button type="button" className="secondary-button" onClick={()=>{setCustom(false);change(threeColumnPreset);}}>
      {t('3 columns · 30 × 15 mm')}
    </button>
    <small>{t('Provisional preset for 300 DPI. Confirm the roll measurements and printer DPI.')}</small>
    <div className="tag-grid">
      <label>{t('Columns')}<select aria-label={t('Columns')} value={p.columns} onChange={event=>change({columns:Number(event.target.value)})}>
        {[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label>
      {input('mediaWidth','Roll width (mm)')}
    </div>
    <small>{t('Use 0 for automatic roll width.')}</small>
    <label>{t('Label size')}<select aria-label={t('Label size')} value={custom?'':preset??''} onChange={event=>{
      const size=event.target.value;
      setCustom(!size);
      if (size) {
        const [width,height]=size.split(' × ').map(Number);
        change({width,height});
      }
    }}>{sizes.map(size=><option key={size} value={size}>{size} mm</option>)}<option value="">{t('Custom Size')}</option></select></label>
    <div className="tag-grid">{input('width','Width (mm)',1)}{input('height','Height (mm)',1)}</div>
    <button type="button" className="secondary-button" onClick={compact}>{t('Price + Barcode')}</button>
    <details>
      <summary>{t('Gaps, margins and offsets')}</summary>
      <div className="tag-grid">
        {input('gapX','Horizontal gap (mm)')}{input('gap','Vertical gap (mm)')}
        {input('mediaLeft','Left media margin (mm)')}{input('mediaRight','Right media margin (mm)')}
        {input('top','Top margin (mm)')}{input('bottom','Bottom margin (mm)')}
        {input('left','Left margin (mm)')}{input('right','Right margin (mm)')}
        {input('offsetX','Horizontal offset (mm)',-1000)}{input('offsetY','Vertical offset (mm)',-1000)}
      </div>
      <p>{t('Leave gaps at zero if the driver adds them. Offsets shift the content within the margins before rotation.')}</p>
    </details>
    <details>
      <summary>{t('Barcode and font settings')}</summary>
      <div className="tag-grid">
        {input('labelFont','Label font size (pt)',3)}{input('barHeight','Barcode height (mm)')}
        {input('priceFont','Price font size (pt)')}
        {input('moduleWidth','Module width (mm)',.01)}{input('dpi','Printer DPI',100)}
      </div>
      <p>{t('Use 0 for automatic price font or module width.')}</p>
      <p>{t('Set height to 0 to fill the remaining space. Confirm the printer DPI before adjusting module width.')}</p>
    </details>
    <label className="settings-check"><input type="checkbox" checked={p.rotate} onChange={()=>change({rotate:!p.rotate})}/>{t('Rotate 90°')}</label>
    {Number.isFinite(page.area) && <small>{t('Label area')} · {+page.area.toFixed(3)} mm · {t('Row pitch')} · {+page.height.toFixed(3)} mm</small>}
    {Number.isFinite(page.width+page.height) && <small>{t('Driver paper size')} · {+page.width.toFixed(3)} × {+page.height.toFixed(3)} mm</small>}
  </div>;
}

export function Sticker({p,item,shop,layout,price='cash'}:{
  p:StickerSettings;item:RetailLabel;shop:string;layout:StickerLayout;price?:PriceType;
}) {
  const {t}=usePreferences();
  const values:Record<Field,string> = {
    'Shop name':shop,'Product name':layout.mark?t(item.name):item.name,'Brand and model':[item.brand,item.model].filter(Boolean).join(' '),
    'Selling price':money(item[price]), Barcode:'','Barcode number':item.code,SKU:item.sku,IMEI:item.imei ? 'IMEI '+item.imei : '',
    Warranty:item.warranty ? t('Warranty')+' '+item.warranty.duration+' '+t(item.warranty.unit) : '',
  };
  const {faceWidth,faceHeight}=rollGeometry(p);
  return <div className="tag-sheet" style={{width:faceWidth+'mm',height:faceHeight+'mm'}}>
    <div className="price-tag" style={{width:p.width+'mm',height:p.height+'mm',fontSize:p.labelFont+'pt',
      transform:p.rotate?'translateX('+p.height+'mm) rotate(90deg)':undefined}}>
      <div className="tag-content" style={{left:(p.left+p.offsetX)+'mm',top:(p.top+p.offsetY)+'mm',width:layout.space+'mm'}}>
        {!!layout.mark && <strong style={{height:layout.mark+'mm',lineHeight:layout.mark+'mm'}}>TEST LABEL</strong>}
        {layout.content.map(field=>{
          if(field==='Barcode' && layout.bars) return <svg key={field} aria-label={layout.bars.format} role="img"
            style={{width:layout.barWidth+'mm',height:layout.barHeight+'mm'}} viewBox={'0 0 '+layout.bars.modules+' 1'} preserveAspectRatio="none">
            <path d={layout.bars.path} fill="black"/></svg>;
          const amount=field==='Selling price';
          const height=(amount?layout.priceLine:layout.line)+'mm';
          return <div key={field} className={amount?'tag-amount':['Barcode number','SKU','IMEI'].includes(field)?'tag-code':''} style={{height,lineHeight:height,
            fontSize:amount?layout.priceFont+'mm':undefined}}>{values[field]}</div>;
        })}
      </div>
    </div>
  </div>;
}

// A page is one feed step. Explicit positions keep the last partial row
// left-aligned and prevent cumulative rounding across the roll.
export function StickerRows({p,labels}:{p:StickerSettings;labels:ReactNode[]}) {
  const {width,height,faceWidth,faceHeight}=rollGeometry(p);
  return <>{packRows(labels,p.columns).map((row,index)=>
    <div className="sticker-row" key={index} style={{width:width+'mm',height:height+'mm'}}>
      {row.map((label,column)=><div className="sticker-slot" key={column} style={{
        left:(p.mediaLeft+column*(faceWidth+p.gapX))+'mm',width:faceWidth+'mm',height:faceHeight+'mm',
      }}>{label}</div>)}
    </div>)}</>;
}

export function CalibrationMark({p,position}:{p:StickerSettings;position:number}) {
  return <div className="price-tag" style={{width:p.width+'mm',height:p.height+'mm',
    transform:p.rotate?'translateX('+p.height+'mm) rotate(90deg)':undefined}}>
    <div className="calibration-mark" style={{
      left:(.3+p.left+p.offsetX)+'mm',right:(.3+p.right-p.offsetX)+'mm',
      top:(.3+p.top+p.offsetY)+'mm',bottom:(.3+p.bottom-p.offsetY)+'mm',
    }}>{position}</div>
  </div>;
}
