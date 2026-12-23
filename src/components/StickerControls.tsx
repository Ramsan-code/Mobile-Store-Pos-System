import { useState } from 'react';
import type { StickerSettings } from '../../shared/sticker-settings.mjs';
import type { RetailLabel } from '../../shared/retail-labels.mjs';
import { usePreferences } from '../locales/Preferences';
import { sizes, stickerPaper, type Field, type StickerLayout } from '../utils/labels';
import { money } from '../utils/presentation';
import type { PriceType } from '../types/database';
import '../labels.css';

export function StickerControls({p,change,compact}:{p:StickerSettings;change:(patch:Partial<StickerSettings>)=>void;compact:()=>void}) {
  const {t}=usePreferences();
  const preset=sizes.find(value=>value===p.width+' × '+p.height);
  const [custom,setCustom]=useState(!preset);
  const input=(key:'width'|'height'|'left'|'right'|'top'|'bottom'|'gapX'|'gap'|'offsetX'|'offsetY'|'labelFont'|'barHeight'|'moduleWidth'|'dpi',title:string,min=0)=>
    <label>{t(title)}<input type="number" min={min} step={key==='dpi'?1:'any'} value={Number.isFinite(p[key])?p[key]:''}
      onChange={event=>{
        if(key==='width'||key==='height')setCustom(true);
        change({[key]:event.target.valueAsNumber});
      }}/></label>;
  const page=stickerPaper(p);
  return <div className="sticker-controls">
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
        {input('moduleWidth','Module width (mm)',.01)}{input('dpi','Printer DPI',100)}
      </div>
      <p>{t('Set height to 0 to fill the remaining space. Confirm the printer DPI before adjusting module width.')}</p>
    </details>
    <label className="settings-check"><input type="checkbox" checked={p.rotate} onChange={()=>change({rotate:!p.rotate})}/>{t('Rotate 90°')}</label>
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
  const page=stickerPaper(p);
  return <div className="tag-sheet" style={{width:page.width+'mm',height:page.height+'mm'}}>
    <div className="price-tag" style={{width:p.width+'mm',height:p.height+'mm',fontSize:p.labelFont+'pt',
      transform:p.rotate?'translateX('+p.height+'mm) rotate(90deg)':undefined}}>
      <div className="tag-content" style={{left:(p.left+p.offsetX)+'mm',top:(p.top+p.offsetY)+'mm',width:layout.space+'mm'}}>
        {!!layout.mark && <strong style={{height:layout.mark+'mm',lineHeight:layout.mark+'mm'}}>TEST LABEL</strong>}
        {layout.content.map(field=>{
          if(field==='Barcode' && layout.bars) return <svg key={field} aria-label={layout.bars.format} role="img"
            style={{width:layout.barWidth+'mm',height:layout.barHeight+'mm'}} viewBox={'0 0 '+layout.bars.modules+' 1'} preserveAspectRatio="none">
            <path d={layout.bars.path} fill="black"/></svg>;
          const amount=field==='Selling price';
          const height=layout.line*(amount?1.2:1)+'mm';
          return <div key={field} className={amount?'tag-amount':['Barcode number','SKU','IMEI'].includes(field)?'tag-code':''} style={{height,lineHeight:height,
            fontSize:amount?layout.priceFont+'mm':undefined}}>{values[field]}</div>;
        })}
      </div>
    </div>
  </div>;
}
