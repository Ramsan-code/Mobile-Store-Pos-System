import { ImageOff, Maximize2, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { usePreferences } from '../locales/Preferences';
import type { Category, Product } from '../types/database';
import { categoryLabel } from '../utils/catalogCategories';
import MediaImage from './MediaImage';
import ModalBackdrop from './ModalBackdrop';
import '../product-images.css';

export default function ProductImage({ product, categories, fallback, className, onPreviewKey, size = 'thumbnail' }: {
  product: Product;
  categories: Category[];
  fallback?: ReactNode;
  className?: string;
  size?: 'preview' | 'thumbnail';
  onPreviewKey?: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const { t, preferences } = usePreferences();
  const [open, setOpen] = useState(false);
  if (!product.imageId) return fallback;
  const name = product.name || t('Product image');
  const category = categories.find((item) => item.id === product.category);
  const parent = categories.find((item) => item.id === category?.parentId);
  const path = [parent, category].flatMap((item) => item ? [categoryLabel(item, preferences.language)] : []).join(' / ');

  return <>
    <button type="button" className={`product-image-trigger ${className ?? ''}`}
      aria-haspopup="dialog" aria-label={t('Preview image of {name}', { name })}
      onKeyDown={onPreviewKey} onClick={(event) => { event.currentTarget.focus(); setOpen(true); }}>
      <MediaImage id={product.imageId} productSize={size} loading="lazy" decoding="async" alt=""
        loadingFallback={<span className="product-image-loading" aria-hidden="true">…</span>}
        fallback={<ImageOff className="product-image-missing" aria-hidden="true" />} />
      <span className="product-image-indicator" aria-hidden="true"><Maximize2 size={14} /></span>
    </button>
    {open && createPortal(<ProductImageDialog key={product.imageId} id={product.imageId} name={name} category={path}
      onClose={() => setOpen(false)} />, document.body)}
  </>;
}

function ProductImageDialog({ id, name, category, onClose }: { id: string; name: string; category: string; onClose: () => void }) {
  const { t } = usePreferences();
  const titleId = useId();
  const categoryId = useId();
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(100);
  const [available, setAvailable] = useState(false);
  useLayoutEffect(() => {
    const element = stage.current;
    if (!element) return;
    element.scrollLeft = (element.scrollWidth - element.clientWidth) / 2;
    element.scrollTop = (element.scrollHeight - element.clientHeight) / 2;
  }, [zoom]);

  return <ModalBackdrop onClose={onClose}>
    <section className="repair-modal product-image-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId}
      aria-describedby={category ? categoryId : undefined}>
      <header className="modal-header">
        <div><h2 id={titleId}>{name}</h2>{category && <p id={categoryId}>{category}</p>}</div>
        <button type="button" className="icon-button" aria-label={t('Close image preview')} onClick={onClose}><X aria-hidden="true"/></button>
      </header>
      <div className="product-image-tools" role="group" aria-label={t('Image zoom')}>
        <div className="product-image-zoom">
          <button type="button" className="icon-button" aria-label={t('Zoom out')} aria-disabled={!available || zoom === 100}
            onClick={() => available && setZoom((value) => Math.max(100, value - 50))}><Minus aria-hidden="true"/></button>
          <output aria-live="polite">{t('{zoom}% zoom', { zoom })}</output>
          <button type="button" className="icon-button" aria-label={t('Zoom in')} aria-disabled={!available || zoom === 300}
            onClick={() => available && setZoom((value) => Math.min(300, value + 50))}><Plus aria-hidden="true"/></button>
        </div>
        <button type="button" className="secondary-button" aria-disabled={!available || zoom === 100}
          onClick={() => available && setZoom(100)}><RotateCcw size={18} aria-hidden="true"/>{t('Reset zoom')}</button>
      </div>
      <div ref={stage} className="product-image-stage" tabIndex={zoom > 100 ? 0 : undefined}
        role="region" aria-label={t('Product image')}>
        <div className="product-image-canvas" style={{ width: `${zoom}%`, height: `${zoom}%` }}>
          <MediaImage id={id} productSize="preview" alt={name} onLoad={() => setAvailable(true)}
            loadingFallback={<span className="product-image-message" role="status">{t('Loading product image…')}</span>}
            fallback={<span className="product-image-message" role="status"><ImageOff aria-hidden="true"/>{t('Product image unavailable.')}</span>} />
        </div>
      </div>
    </section>
  </ModalBackdrop>;
}
