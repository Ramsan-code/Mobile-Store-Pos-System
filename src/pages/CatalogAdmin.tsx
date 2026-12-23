import { duplicateCode, productCode } from '../../shared/retail-labels.mjs';
import { money } from '../utils/presentation';
import MoneyInput from '../components/MoneyInput';
import { Lock } from 'lucide-react';
import { atlasMessage } from '../repositories/atlasRepository';
import { useAccess } from '../components/EmployeeAccess';
import { validWarrantyPolicy, warrantyProviders, warrantyUnits, type CoveredWarranty } from '../../shared/warranty-policy.mjs';
import RecordAction from '../components/RecordAction';
import { removalBlock } from '../../shared/record-removal.mjs';
import { useId, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Pencil, Plus, Save } from 'lucide-react';
import ModalBackdrop from '../components/ModalBackdrop';
import ImageUpload from '../components/ImageUpload';
import ProductImage from '../components/ProductImage';
import { usePreferences } from '../locales/Preferences';
import type { Category, Database, Product } from '../types/database';
import { audited, tracksUnits } from '../repositories/shopSettings';
import { useStagedMedia } from '../components/useStagedMedia';
import { useDraftGuard } from '../components/useDraftGuard';
import { byCategoryOrder, catalogCategoryColor, categoryLabel } from '../utils/catalogCategories';
import { duplicateCategoryName } from '../../shared/catalog-categories.mjs';

interface CatalogProps { db: Database; onSave: (db: Database,minimumPriceReasons?: Record<string,string>) => Promise<void> }

export function CatalogControls({ db, onSave, editing, setEditing, owner, maySeeMinimum, selectedCategory, productCounts }: CatalogProps & {
  owner: boolean; maySeeMinimum: boolean; selectedCategory?:string; productCounts?:Record<string,number>; editing: Product | null; setEditing: (product: Product | null) => void;
}) {
  const { label } = usePreferences();
  const grant = useAccess();
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  return <>
    <div className="admin-links">
      {grant('catalog.create') && grant('catalog.price') && <button className="primary-button" onClick={() => setEditing({
        id: crypto.randomUUID(), name: '', category: selectedCategory ?? db.categories.find((item) => item.active && !item.parentId)?.id ?? '',
        sku: '', barcode: '', unitPrice: 0, costPrice: 0, stock: 0, lowStockAt: 0, active: true, serialized: false,
      })}><Plus size={24}/>{label('Add product')}</button>}
      {grant('catalog.categories') && <button className="secondary-button" onClick={() => setCategoriesOpen(true)}>{label('Manage categories')}</button>}
    </div>
    {editing && <ProductEditor key={editing.id} db={db} onSave={onSave} product={editing} manageMinimum={owner} maySeeMinimum={maySeeMinimum} onClose={() => setEditing(null)}/>}
    {categoriesOpen && <CategoryEditor db={db} onSave={onSave} assignedCounts={productCounts} onClose={() => setCategoriesOpen(false)}/>}
  </>;
}

function ProductEditor({ db, onSave, product, onClose, manageMinimum, maySeeMinimum }: CatalogProps & { product: Product; manageMinimum: boolean; maySeeMinimum: boolean; onClose: () => void }) {
  const { label, t, preferences } = usePreferences();
  const grant = useAccess();
  const [draft, setDraft] = useState(product);
  const [minimumInput,setMinimumInput] = useState(product.minimumPrice === undefined ? '' : String(product.minimumPrice));
  const [minimumReason,setMinimumReason] = useState('');
  const minimum = minimumInput === '' ? undefined : Number(minimumInput);
  const minimumChanged = manageMinimum && minimum !== product.minimumPrice;
  const minimumReduced = minimumChanged && product.minimumPrice !== undefined && (minimum === undefined || minimum < product.minimumPrice);
  const uploads = useStagedMedia();
  const [busy, setBusy] = useState(false);
  const warranty = draft.warrantyPolicy?.available ? draft.warrantyPolicy : undefined;
  const patchWarranty = (change: Partial<CoveredWarranty>) => {
    if(warranty) patch({warrantyPolicy:{ ...warranty, ...change }});
  };
  const [error, setError] = useState('');
  const exists = db.products.some((item) => item.id === product.id);
  const detailsEditable = !exists || grant('catalog.edit');
  const trackingLocked = product.stock > 0 || db.stockUnits.some((unit) => unit.productId === product.id) ||
    db.stockMovements.some((move) => move.productId === product.id) || db.sales.some((sale) => sale.items?.some((item) => item.productId === product.id));
  const selected = db.categories.find((item) => item.id === draft.category);
  const parentId = selected?.parentId ?? draft.category;
  const parents = db.categories.filter((item) => !item.parentId && (item.active || item.id === parentId)).sort(byCategoryOrder);
  const children = db.categories.filter((item) => item.parentId === parentId && (item.active || item.id === draft.category)).sort(byCategoryOrder);
  const assignCategory = (category: string) => patch({ category, serialized: tracksUnits(draft) });
  const patch = (change: Partial<Product>) => setDraft((current) => ({ ...current, ...change }));
  useDraftGuard(busy || draft !== product || minimumChanged);
  const cancel = () => {
    if (busy || ((draft !== product || minimumChanged) && !window.confirm(t('Discard unsaved changes?')))) return;
    uploads.finish();
    onClose();
  };
  const save = async () => {
    const next = { ...draft, name: draft.name.trim(), sku: draft.sku.trim(), barcode: draft.barcode.trim() };
    if (manageMinimum) {
      if (minimum === undefined) delete next.minimumPrice;
      else next.minimumPrice = minimum;
    }
    if (minimumReduced && !minimumReason.trim()) {setError(t('Enter a reason to reduce or remove the minimum selling price.'));return;}
    if (next.minimumPrice !== undefined && [next.unitPrice,next.creditPrice,next.discountPrice].some((value) => value !== undefined && value < next.minimumPrice!)) {
      setError(t('All configured selling prices must meet the minimum selling price.'));return;
    }
    const amounts = [next.unitPrice, next.costPrice, next.creditPrice, next.discountPrice,next.minimumPrice].filter((value) => value !== undefined);
    if (!next.name || !next.sku || !Number.isSafeInteger(next.lowStockAt) || next.lowStockAt < 0 ||
        amounts.some((value) => !Number.isFinite(value) || value < 0 || value > 1e12 ||
          Math.abs(value * 100 - Math.round(value * 100)) > 0.00001)) {
      setError(t('Enter a name, SKU and valid prices.')); return;
    }
    if (!db.categories.some((item) => item.id === next.category && (item.active || !next.active))) {
      setError(t('Choose an active category for this product.')); return;
    }
    if (duplicateCode([...db.products.filter(item=>item.id!==next.id),next],db.stockUnits)) {
      setError(t('That SKU or barcode is already in use.')); return;
    }
    if(next.warrantyPolicy!==undefined&&!validWarrantyPolicy(next.warrantyPolicy)){
      setError(t('Enter a valid warranty duration and provider.'));return;
    }
    if(next.warrantyPolicy===undefined) delete next.warrantyPolicy;
    const products = exists ? db.products.map((item) => item.id === next.id ? { ...next, stock: item.stock } : item) : [...db.products, next];
    try {
      const saved = uploads.records().filter((item) => item.id === next.imageId);
      await onSave(audited({ ...db, products, media: [...db.media, ...saved] }, 'Product saved', next.id), minimumChanged ? {[next.id]:minimumReason.trim()} : undefined);
      uploads.finish(saved);
      onClose();
    } catch (failure) { setError(t(atlasMessage(failure))); }
  };
  return <ModalBackdrop onClose={cancel}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="product-editor-title">
    <header className="modal-header"><h2 id="product-editor-title">{label(exists ? 'Edit product' : 'Add product')}</h2></header>
    <form className="module-form" onSubmit={(event) => { event.preventDefault(); save(); }}>
      {(['name', 'sku', 'barcode', 'brand', 'model', 'warranty'] as const).map((key) =>
        <label key={key}>{label({ name: 'Name', sku: 'SKU', barcode: 'Barcode', brand: 'Brand', model: 'Model', warranty: 'Legacy warranty note' }[key])}
          <input placeholder={key==='barcode' ? productCode(draft) : undefined} required={key === 'name' || key === 'sku'} readOnly={!detailsEditable} value={draft[key] ?? ''} onChange={(e) => patch({ [key]: e.target.value })}/>
        </label>)}
      <label className="form-wide">{label('Description')}<textarea readOnly={!detailsEditable} value={draft.description ?? ''} onChange={(e) => patch({ description: e.target.value })}/></label>
      <label>{label('Category')}<select required disabled={!detailsEditable} className="category-select"
        data-category-color={selected ? catalogCategoryColor(selected) : undefined} value={parentId}
        onChange={(event) => assignCategory(event.target.value)}>
        <option value="" disabled>{t('Choose a category')}</option>
        {parents.map((item) => <option value={item.id} key={item.id}>{categoryLabel(item, preferences.language)}</option>)}
      </select></label>
      <label>{label('Subcategory')}<select className="category-select" value={selected?.parentId ? draft.category : ''}
        disabled={!detailsEditable || !children.length} data-category-color={selected?.parentId ? catalogCategoryColor(selected) : undefined}
        onChange={(event) => assignCategory(event.target.value || parentId)}>
        <option value="">{t('No subcategory')}</option>
        {children.map((item) => <option value={item.id} key={item.id}>{categoryLabel(item, preferences.language)}</option>)}
      </select></label>
      {(['costPrice', 'unitPrice', 'creditPrice', 'discountPrice', 'lowStockAt'] as const).map((key) => {
        const PriceInput = key === 'lowStockAt' ? 'input' : MoneyInput;
        const optional = key === 'creditPrice' || key === 'discountPrice';
        if (key === 'costPrice' && !grant('catalog.cost')) return null;
        const value = draft[key];
        return <label key={key}>{label({
          costPrice: 'Purchase cost', unitPrice: 'Cash selling price', creditPrice: 'Credit selling price',
          discountPrice: 'Discount selling price', lowStockAt: 'Low stock threshold',
        }[key])}
          <PriceInput type="number" min={0} step={key === 'lowStockAt' ? 1 : 0.01} required={!optional} readOnly={key === 'costPrice' ? !grant('catalog.cost.write') : key === 'lowStockAt' ? !detailsEditable : !grant('catalog.price')}
            value={value === undefined || Number.isNaN(value) ? '' : value}
            onChange={(event) => patch({ [key]: optional && !event.target.value ? undefined : event.target.valueAsNumber })}/>
        </label>;
      })}
      {manageMinimum ? <>
        <label>{label('Minimum selling price')}<MoneyInput min="0" step="0.01"
          value={minimumInput} placeholder={t('Not configured')} onChange={(event) => setMinimumInput(event.target.value)}/></label>
        {minimum !== undefined && minimum < draft.costPrice && <p className="form-hint">{t('The minimum is below purchase cost. Below-cost approval still applies.')}</p>}
        {minimumReduced && <label>{label('Reason for minimum price change')}<input required maxLength={240}
          value={minimumReason} onChange={(event) => setMinimumReason(event.target.value)}/></label>}
      </> : <p className="form-hint"><Lock size={16} aria-hidden="true"/> {t('Only the Owner can change minimum selling prices.')}
        {maySeeMinimum && <> · {product.minimumPrice === undefined ? t('Not configured') : money(product.minimumPrice)}</>}</p>}
      <label className="checkbox-line"><input type="checkbox" checked={tracksUnits(draft)} disabled={trackingLocked || !detailsEditable} onChange={(e) => patch({ serialized: e.target.checked })}/>{label('Track individual IMEIs')}</label>
      {!exists && <label className="checkbox-line"><input type="checkbox" checked={draft.active} onChange={(e) => patch({ active: e.target.checked })}/>{label('Active')}</label>}
      <label>{t('Warranty available')}<select disabled={!detailsEditable} aria-label={t('Warranty available')}
        value={warranty?'yes':draft.warrantyPolicy?'no':''} onChange={(e)=>patch({
          warrantyPolicy:e.target.value==='yes'?{available:true,duration:0,unit:'Months',provider:'Shop',terms:'',exclusions:''}:e.target.value==='no'?{available:false}:undefined,
        })}>
        <option value="">{t('Unconfigured')}</option><option value="yes">{t('Yes')}</option><option value="no">{t('No')}</option>
      </select></label>
      {warranty&&<>
        <label>{t('Warranty duration')}<input type="number" min="1" step="1" required readOnly={!detailsEditable} value={warranty.duration||''} onChange={(e)=>patchWarranty({duration:e.target.valueAsNumber})}/></label>
        <label>{t('Duration unit')}<select disabled={!detailsEditable} aria-label={t('Duration unit')} value={warranty.unit} onChange={(e)=>patchWarranty({unit:e.target.value as CoveredWarranty['unit']})}>
          {warrantyUnits.map((unit)=><option key={unit} value={unit}>{t(unit)}</option>)}
        </select></label>
        <label>{t('Warranty provider')}<select disabled={!detailsEditable} aria-label={t('Warranty provider')} value={warranty.provider} onChange={(e)=>patchWarranty({provider:e.target.value as CoveredWarranty['provider']})}>
          {warrantyProviders.map((provider)=><option key={provider} value={provider}>{t(provider)}</option>)}
        </select></label>
        <label className="form-wide">{t('Warranty terms')}<textarea readOnly={!detailsEditable} maxLength={1200} value={warranty.terms} onChange={(e)=>patchWarranty({terms:e.target.value})}/></label>
        <label className="form-wide">{t('Warranty exclusions')}<textarea readOnly={!detailsEditable} maxLength={1200} value={warranty.exclusions} onChange={(e)=>patchWarranty({exclusions:e.target.value})}/></label>
      </>}
      {grant('catalog.media') && <ImageUpload title="Upload product image" purpose="product" replacing={draft.imageId} onBusy={setBusy} onUpload={(item) => {
        uploads.stage(item); patch({ imageId: item.id });
      }}/>}
      {draft.imageId && <div className="photo-card"><ProductImage product={draft} categories={db.categories} className="product-image-staged"/>
        {grant('catalog.media') && <button type="button" className="secondary-button" disabled={busy} onClick={() => {
          if (window.confirm(t('Remove this image?'))) patch({ imageId: undefined });
        }}>{label('Remove image')}</button>}
      </div>}
      {error && <p role="alert" className="form-wide form-error">{error}</p>}
      <footer className="modal-footer form-wide"><button type="button" className="secondary-button" disabled={busy} onClick={cancel}>{label('Cancel')}</button>
        <button type="submit" className="primary-button" disabled={busy}><Save size={24}/>{label('Save')}</button></footer>
    </form>
  </section></ModalBackdrop>;
}

function CategoryEditor({ db, onSave, onClose, assignedCounts }: CatalogProps & { onClose: () => void; assignedCounts?:Record<string,number> }) {
  const { t, label, preferences } = usePreferences();
  const categories = [...db.categories].sort(byCategoryOrder);
  const fresh = (parentId?: string): Category => ({
    id: crypto.randomUUID(), en: '', ta: '', active: true,
    order: categories.reduce((order, item) => item.parentId === parentId ? Math.max(order, item.order + 1) : order, 0),
    ...(parentId ? { parentId } : {}),
  });
  const [draft, setDraft] = useState(() => fresh());
  const [expanded, setExpanded] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const nameField = useRef<HTMLInputElement>(null);
  const treeId = useId();
  const parents = categories.filter((item) => !item.parentId);
  const productCounts = new Map<string, number>();
  if (assignedCounts) {
    for (const [id,count] of Object.entries(assignedCounts)) productCounts.set(id,count);
  } else for (const product of db.products) productCounts.set(product.category,(productCounts.get(product.category) ?? 0)+1);
  const count = (id: string) => productCounts.get(id) ?? 0;
  const pick = (item: Category, focus = false) => {
    setDraft(item); setMessage(''); setError('');
    if (item.parentId) expand(item.parentId);
    if (focus) nameField.current?.focus();
  };
  const expand = (id: string) => setExpanded((ids) => ids.includes(id) ? ids : [...ids, id]);
  const save = async (candidate: Category) => {
    const item = { ...candidate, en: candidate.en.trim(), ta: candidate.ta.trim() };
    setError('');
    setMessage('');
    if (!item.en || !item.ta || !Number.isSafeInteger(item.order) || item.order < 0) {
      setError(t('Enter English and Tamil names and a valid order.')); return;
    }
    const previous = categories.find((other) => other.id === item.id);
    if ((!previous || previous.en !== item.en || previous.ta !== item.ta || previous.parentId !== item.parentId) &&
      duplicateCategoryName(categories, item)) {
      setError(t('This category name already exists at this level.')); return;
    }
    if (item.parentId && !parents.some((parent) => parent.id === item.parentId &&
      (parent.active || (!item.active && parent.id === previous?.parentId)))) {
      setError(t('Choose an active parent category.')); return;
    }
    setBusy(true);
    try {
      const updated = previous ? db.categories.map((other) => other.id === item.id ? item : other) : [...db.categories, item];
      await onSave(audited({ ...db, categories: updated }, 'Category saved', item.id));
      pick(item);
      setMessage(t('Category saved.'));
    } catch { setError(t('Could not save changes in this browser.')); }
    finally { setBusy(false); }
  };
  const edit = (item: Category) => <button type="button" className="secondary-button category-control"
    aria-pressed={draft.id === item.id} data-category-color={catalogCategoryColor(item)}
    disabled={busy} onClick={() => pick(item, true)}><Pencil size={18} aria-hidden="true"/>{categoryLabel(item, preferences.language)}{!item.active && ` · ${t('Inactive')}`}</button>;
  const actions = (item: Category) => {
    const name = categoryLabel(item, preferences.language);
    const recordType = item.parentId ? 'Subcategory' : 'Category';
    const archiveBlocked = count(item.id) || categories.some((child) => child.parentId === item.id && (child.active || count(child.id)));
    const restoreBlocked = !!item.parentId && !parents.find((parent) => parent.id === item.parentId)?.active;
    const update = async (active?: boolean) => {
      const updated = active === undefined ? db.categories.filter((other) => other.id !== item.id)
        : db.categories.map((other) => other.id === item.id ? { ...other, active } : other);
      const action = active === undefined ? 'Category deleted.' : active ? 'Category restored.' : 'Category archived.';
      setBusy(true);
      try {
        await onSave(audited({ ...db, categories: updated }, action, item.id));
        if (draft.id === item.id) setDraft(active === undefined ? fresh(item.parentId) : { ...draft, active });
        setMessage(t(action));
      } finally { setBusy(false); }
    };
    return <>
      <RecordAction action={item.active ? 'Archive' : 'Restore'} name={name} recordType={recordType} disabled={busy}
        details={item.active ? 'This category will be hidden in POS. You can restore it.' : 'This category will return to the POS catalogue.'}
        blocked={item.active && archiveBlocked ? 'Move products and archive active subcategories before archiving this category.'
          : !item.active && restoreBlocked ? 'Restore the parent category first.' : undefined}
        onConfirm={() => update(!item.active)}/>
      <RecordAction action="Delete" name={name} recordType={recordType} disabled={busy}
        details="Permanently delete this empty category." blocked={count(item.id)>0 ? 'Move the products assigned to this category before deleting it.' : removalBlock(db, 'categories', item)} onConfirm={() => update()}/>
    </>;
  };

  return <ModalBackdrop onClose={() => { if (!busy) onClose(); }}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-labelledby="category-editor-title">
    <header className="modal-header"><h2 id="category-editor-title">{label('Manage categories')}</h2>
      <button className="secondary-button" disabled={busy} onClick={onClose}>{label('Close')}</button></header>
    <div className="category-tree">
      <button type="button" className="secondary-button" disabled={busy} onClick={() => pick(fresh(), true)}><Plus size={24}/>{label('New category')}</button>
      <ul>
        {parents.map((parent, index) => {
          const children = categories.filter((item) => item.parentId === parent.id);
          const open = expanded.includes(parent.id);
          const name = categoryLabel(parent, preferences.language);
          const branchId = `${treeId}-category-children-${index}`;
          return <li key={parent.id}>
            <div className="category-tree-row">
              {children.length > 0 && <button type="button" className="icon-button" aria-expanded={open} aria-controls={branchId}
                aria-label={t('Subcategories for {name}', { name })}
                onClick={() => setExpanded((ids) => open ? ids.filter((id) => id !== parent.id) : [...ids, parent.id])}>
                {open ? <ChevronDown aria-hidden="true" /> : <ChevronRight aria-hidden="true" />}
              </button>}
              {edit(parent)}
              <span>{t('{count} products', { count: count(parent.id) + children.reduce((sum, item) => sum + count(item.id), 0) })} · {t('{count} subcategories', { count: children.length })}</span>
              {parent.active && <button type="button" className="subtle-button" disabled={busy}
                aria-label={t('Add subcategory to {name}', { name })} onClick={() => pick(fresh(parent.id), true)}><Plus size={18}/>{t('Add subcategory')}</button>}
              {actions(parent)}
            </div>
            {children.length > 0 && <ul id={branchId} className="category-children" hidden={!open}>
              {children.map((child) => <li key={child.id} className="category-tree-row">
                {edit(child)}<span>{t('{count} products', { count: count(child.id) })}</span>{actions(child)}
              </li>)}
            </ul>}
          </li>;
        })}
      </ul>
    </div>
    <form className="module-form" onSubmit={(event) => { event.preventDefault(); void save(draft); }}>
      {draft.parentId && <label className="form-wide">{label('Parent category')}<select required className="category-select" value={draft.parentId}
        onChange={(event) => setDraft({ ...draft, parentId: event.target.value })}>
        {parents.filter((item) => item.active || item.id === draft.parentId).map((item) =>
          <option key={item.id} value={item.id}>{categoryLabel(item, preferences.language)}</option>)}
      </select></label>}
      <label>{label('English category name')}<input required ref={nameField} value={draft.en} onChange={(e) => setDraft({ ...draft, en: e.target.value })}/></label>
      <label>{label('Tamil category name')}<input required value={draft.ta} onChange={(e) => setDraft({ ...draft, ta: e.target.value })}/></label>
      <label>{label('Display order')}<input type="number" required min={0} value={draft.order} onChange={(e) => setDraft({ ...draft, order: Number(e.target.value) })}/></label>
      {!categories.some((item) => item.id === draft.id) && <label className="checkbox-line"><input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })}/>{label('Active')}</label>}
      {error && <p role="alert" className="form-wide form-error">{error}</p>}
      {message && <p role="status" className="form-wide">{message}</p>}
      <footer className="modal-footer form-wide"><button type="submit" className="primary-button" disabled={busy}><Save size={24}/>{label('Save category')}</button></footer>
    </form>
  </section></ModalBackdrop>;
}
