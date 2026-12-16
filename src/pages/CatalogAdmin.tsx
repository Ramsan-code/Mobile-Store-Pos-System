import { useState } from 'react';
import { Plus, Save } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import ImageUpload from '../components/ImageUpload';
import MediaImage from '../components/MediaImage';
import { usePreferences } from '../locales/Preferences';
import type { Language } from '../locales/Preferences';
import type { Category, Database, Product } from '../types/database';
import { audited, tracksUnits } from '../repositories/shopSettings';
import { useStagedMedia } from '../components/useStagedMedia';
import { useDraftGuard } from '../components/useDraftGuard';
import { categoryColor } from '../utils/categoryColors';

export function categoryLabel(category: Category, language: Language) {
  if (language === 'en' || !category.ta) return category.en;
  return language === 'ta' ? category.ta : `${category.ta} · ${category.en}`;
}

interface CatalogProps { db: Database; onSave: (db: Database) => Promise<void> }

export function CatalogControls({ db, onSave, editing, setEditing }: CatalogProps & {
  editing: Product | null; setEditing: (product: Product | null) => void;
}) {
  const { label } = usePreferences();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  return <>
    <div className="admin-links">
      <button className="primary-button" onClick={() => setEditing({
        id: crypto.randomUUID(), name: '', category: db.categories.find((item) => item.active)?.id ?? '',
        sku: '', barcode: '', unitPrice: 0, costPrice: 0, stock: 0, lowStockAt: 0, active: true, serialized: false,
      })}><Plus size={24}/>{label('Add product')}</button>
      <button className="secondary-button" onClick={() => setCategoriesOpen(true)}>{label('Manage categories')}</button>
    </div>
    {editing && <ProductEditor key={editing.id} db={db} onSave={onSave} product={editing} onClose={() => setEditing(null)}/>}
    {categoriesOpen && <CategoryEditor db={db} onSave={onSave} onClose={() => setCategoriesOpen(false)}/>}
  </>;
}

function ProductEditor({ db, onSave, product, onClose }: CatalogProps & { product: Product; onClose: () => void }) {
  const { label, t, preferences } = usePreferences();
  const [draft, setDraft] = useState(product);
  const uploads = useStagedMedia();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const exists = db.products.some((item) => item.id === product.id);
  const trackingLocked = product.stock > 0 || db.stockUnits.some((unit) => unit.productId === product.id) ||
    db.stockMovements.some((move) => move.productId === product.id) || db.sales.some((sale) => sale.items?.some((item) => item.productId === product.id));
  const patch = (change: Partial<Product>) => setDraft((current) => ({ ...current, ...change }));
  useDraftGuard(busy || draft !== product);
  const cancel = () => {
    if (busy || (draft !== product && !window.confirm(t('Discard unsaved changes?')))) return;
    uploads.finish();
    onClose();
  };
  const save = async () => {
    const next = { ...draft, name: draft.name.trim(), sku: draft.sku.trim(), barcode: draft.barcode.trim() };
    if (!next.name || !next.sku || [next.unitPrice, next.costPrice, next.lowStockAt].some((value) => !Number.isFinite(value) || value < 0)) {
      setError(t('Enter a name, SKU and valid prices.')); return;
    }
    if (!db.categories.some((item) => item.id === next.category && (item.active || !next.active))) {
      setError(t('Choose an active category for this product.')); return;
    }
    if (db.products.some((item) => item.id !== next.id && (item.sku.toLowerCase() === next.sku.toLowerCase() ||
      (next.barcode && item.barcode.toLowerCase() === next.barcode.toLowerCase())))) {
      setError(t('That SKU or barcode is already in use.')); return;
    }
    if (product.active && !next.active && exists && !window.confirm(t('Archive this product?'))) return;
    const products = exists ? db.products.map((item) => item.id === next.id ? { ...next, stock: item.stock } : item) : [...db.products, next];
    try {
      const saved = uploads.records().filter((item) => item.id === next.imageId);
      await onSave(audited({ ...db, products, media: [...db.media, ...saved] }, 'Product saved', next.id));
      uploads.finish(saved);
      onClose();
    } catch { setError(t('Could not save changes in this browser.')); }
  };
  return <ModalBackdrop onClose={cancel}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
    <header className="modal-header"><h2 id="product-editor-title">{label(exists ? 'Edit product' : 'Add product')}</h2></header>
    <form className="module-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      {(['name', 'sku', 'barcode', 'brand', 'model', 'warranty'] as const).map((key) =>
        <label key={key}>{label({ name: 'Name', sku: 'SKU', barcode: 'Barcode', brand: 'Brand', model: 'Model', warranty: 'Warranty' }[key])}
          <input required={key === 'name' || key === 'sku'} value={draft[key] ?? ''} onChange={(e) => patch({ [key]: e.target.value })}/>
        </label>)}
      <label className="form-wide">{label('Description')}<textarea value={draft.description ?? ''} onChange={(e) => patch({ description: e.target.value })}/></label>
      <label>{label('Category')}<select required className="category-select"
        data-category-color={draft.category ? categoryColor(draft.category) : undefined} value={draft.category} onChange={(e) => patch({ category: e.target.value })}>
        <option value="" disabled>{t('Choose a category')}</option>
        {[...db.categories].sort((a, b) => a.order - b.order).filter((item) => item.active || item.id === draft.category)
          .map((item) => <option value={item.id} key={item.id}>{categoryLabel(item, preferences.language)}</option>)}
      </select></label>
      {(['costPrice', 'unitPrice', 'lowStockAt'] as const).map((key) => <label key={key}>{label({ costPrice: 'Purchase cost', unitPrice: 'Selling price', lowStockAt: 'Low stock threshold' }[key])}
        <input type="number" min={0} step={key === 'lowStockAt' ? 1 : 0.01} required value={Number.isNaN(draft[key]) ? '' : draft[key]}
          onChange={(e) => patch({ [key]: e.target.valueAsNumber })}/>
      </label>)}
      <label className="checkbox-line"><input type="checkbox" checked={tracksUnits(draft)} disabled={trackingLocked} onChange={(e) => patch({ serialized: e.target.checked })}/>{label('Track individual IMEIs')}</label>
      <label className="checkbox-line"><input type="checkbox" checked={draft.active} onChange={(e) => patch({ active: e.target.checked })}/>{label('Active')}</label>
      <ImageUpload title="Upload product image" purpose="product" replacing={draft.imageId} onBusy={setBusy} onUpload={(item) => {
        uploads.stage(item); patch({ imageId: item.id });
      }}/>
      {draft.imageId && <div className="photo-card"><MediaImage id={draft.imageId} alt={draft.name}/>
        <button type="button" className="secondary-button" disabled={busy} onClick={() => {
          if (window.confirm(t('Remove this image?'))) patch({ imageId: undefined });
        }}>{label('Remove image')}</button>
      </div>}
      {error && <p role="alert" className="form-wide form-error">{error}</p>}
      <footer className="modal-footer form-wide"><button type="button" className="secondary-button" disabled={busy} onClick={cancel}>{label('Cancel')}</button>
        <button type="submit" className="primary-button" disabled={busy}><Save size={24}/>{label('Save')}</button></footer>
    </form>
  </section></ModalBackdrop>;
}

function CategoryEditor({ db, onSave, onClose }: CatalogProps & { onClose: () => void }) {
  const { t, label, preferences } = usePreferences();
  const fresh = (): Category => ({ id: crypto.randomUUID(), en: '', ta: '', order: Math.max(0, ...db.categories.map((item) => item.order + 1)), active: true });
  const [draft, setDraft] = useState(fresh);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const save = async () => {
    const item = { ...draft, en: draft.en.trim(), ta: draft.ta.trim() };
    if (!item.en || !item.ta || !Number.isSafeInteger(item.order) || item.order < 0) {
      setError(t('Enter English and Tamil names and a valid order.')); return;
    }
    if (db.categories.some((other) => other.id !== item.id && other.en.toLowerCase() === item.en.toLowerCase())) {
      setError(t('This category name already exists.')); return;
    }
    if (!item.active && db.products.some((product) => product.active && product.category === item.id)) {
      setError(t('Reassign or archive active products before archiving this category.')); return;
    }
    if (!item.active && db.categories.find((other) => other.id === item.id)?.active && !window.confirm(t('Archive this category?'))) return;
    try {
      const categories = db.categories.some((other) => other.id === item.id)
        ? db.categories.map((other) => other.id === item.id ? item : other) : [...db.categories, item];
      await onSave(audited({ ...db, categories }, 'Category saved', item.id));
      setDraft(item); setError(''); setMessage(t('Category saved.'));
    } catch { setError(t('Could not save changes in this browser.')); }
  };
  return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="category-editor-title">
    <header className="modal-header"><h2 id="category-editor-title">{label('Manage categories')}</h2>
      <button className="secondary-button" onClick={onClose}>{label('Close')}</button></header>
    <div className="category-list">
      {[...db.categories].sort((a, b) => a.order - b.order).map((item) => <button className="secondary-button category-control" key={item.id}
        aria-pressed={draft.id === item.id} data-category-color={categoryColor(item.id)}
        onClick={() => { setDraft(item); setMessage(''); setError(''); }}>{categoryLabel(item, preferences.language)}{!item.active && ` · ${t('Inactive')}`}</button>)}
      <button className="secondary-button" onClick={() => { setDraft(fresh()); setMessage(''); setError(''); }}><Plus size={24}/>{label('New category')}</button>
    </div>
    <form className="module-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <label>{label('English category name')}<input required value={draft.en} onChange={(e) => setDraft({ ...draft, en: e.target.value })}/></label>
      <label>{label('Tamil category name')}<input required value={draft.ta} onChange={(e) => setDraft({ ...draft, ta: e.target.value })}/></label>
      <label>{label('Display order')}<input type="number" required min={0} value={draft.order} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })}/></label>
      <label className="checkbox-line"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })}/>{label('Active')}</label>
      {error && <p role="alert" className="form-wide form-error">{error}</p>}
      {message && <p role="status" className="form-wide">{message}</p>}
      <footer className="modal-footer form-wide"><button type="submit" className="primary-button"><Save size={24}/>{label('Save category')}</button></footer>
    </form>
  </section></ModalBackdrop>;
}
