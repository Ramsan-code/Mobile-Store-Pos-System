import { productCode } from '../../shared/retail-labels.mjs';
import LabelButton from '../components/LabelPrinter';
import { useEffect, useMemo, useState } from 'react';
import { LayoutGrid, List, Package, Pencil, Smartphone, X } from 'lucide-react';
import { removalBlock } from '../../shared/record-removal.mjs';
import CategoryFilters, { type CategorySelection } from '../components/CategoryFilters';
import CloudMediaPanel from '../components/CloudMediaPanel';
import { useAccess, useEmployeeAccount } from '../components/EmployeeAccess';
import { MediaCatalog } from '../components/MediaImage';
import ModalBackdrop from '../components/ModalBackdrop';
import ProductImage from '../components/ProductImage';
import RecordAction from '../components/RecordAction';
import { usePreferences } from '../locales/Preferences';
import { AtlasRequestError, atlasMessage, type AtlasConnection, type CatalogueCounts, type CatalogueFilters, type CataloguePage } from '../repositories/atlasRepository';
import { audited, tracksUnits } from '../repositories/shopSettings';
import type { Category, Database, Product, StockMovement, StockUnit } from '../types/database';
import { catalogCategoryColor, categoryLabel, matchesCategory, matchesProductSearch } from '../utils/catalogCategories';
import { money } from '../utils/presentation';
import { CatalogControls } from './CatalogAdmin';
import PhoneUnits from './PhoneUnits';
import '../catalogue.css';

const all: CategorySelection = { parent:'',child:'' };
const pageSizes = [10,25,50] as const;
type Save = (database:Database,reasons?:Record<string,string>)=>Promise<void>;
type CatalogSave = (before:Database,next:Database,reasons?:Record<string,string>)=>Promise<void>;

export default function Products({db,search,setSearch,onSave,owner,connection,saveCatalogue,paused}: {
  db:Database;search:string;setSearch:(value:string)=>void;onSave:Save;owner:boolean;connection?:AtlasConnection;saveCatalogue:CatalogSave;paused:boolean;
}) {
  const { t,label,preferences } = usePreferences();
  const grant = useAccess();
  const employee = useEmployeeAccount();
  const seeMinimum = owner || !!employee && grant('catalog.minimum.view');
  const canEdit = ['catalog.edit','catalog.price','catalog.cost.write','catalog.media'].some(grant);
  const canSeeUnits = grant('page.inventory');
  const [selected,setSelected] = useState(all);
  const [missingMinimum,setMissingMinimum] = useState(false);
  const [unassigned,setUnassigned] = useState(false);
  const [view,setView] = useState<'list'|'grid'>('list');
  const [size,setSize] = useState<CatalogueFilters['size']>(10);
  const [position,setPosition] = useState({ filter:'',page:1 });
  const [list,setList] = useState<{key:string;result?:CataloguePage;error?:unknown}>();
  const [counts,setCounts] = useState<CatalogueCounts>();
  const [retry,setRetry] = useState(0);
  const [detail,setDetail] = useState<Product>();
  const [editing,setEditing] = useState<Product | null>(null);
  const [unitProduct,setUnitProduct] = useState<Product>();
  const [unitEditor,setUnitEditor] = useState<{id:string;revision:number;rows?:StockUnit[];error?:unknown}>();
  const [message,setMessage] = useState('');
  const categories = useMemo(()=>new Map(db.categories.map((entry)=>[entry.id,entry])),[db.categories]);
  const parent = selected.parent && categories.has(selected.parent) && !categories.get(selected.parent)?.parentId ? selected.parent : '';
  const child = parent && categories.get(selected.child)?.parentId === parent ? selected.child : '';
  const selection = {parent,child};
  const query = search.trim().slice(0,120);
  const filterKey = JSON.stringify([parent,child,query,size,missingMinimum,unassigned]);
  const page = position.filter === filterKey ? position.page : 1;
  const requestKey = JSON.stringify([filterKey,page,db.revision,retry]);
  useEffect(()=>{
    if (!connection) return;
    const request = new AbortController();
    const timer = window.setTimeout(()=>{
      void connection.cataloguePage({parent,child,query,size,page,missingMinimum,unassigned},request.signal)
        .then((result)=>{if (!request.signal.aborted) setList({key:requestKey,result});})
        .catch((error:unknown)=>{if (!request.signal.aborted) setList({key:requestKey,error});});
    },query ? 180 : 0);
    return ()=>{window.clearTimeout(timer);request.abort();};
  },[connection,parent,child,query,size,page,missingMinimum,unassigned,requestKey]);
  useEffect(()=>{
    if (!connection) return;
    const request = new AbortController();
    void connection.catalogueCounts(request.signal)
      .then((result)=>{if (!request.signal.aborted) setCounts(result);})
      .catch(()=>{if (!request.signal.aborted) setCounts(undefined);});
    return ()=>request.abort();
  },[connection,db.revision,retry]);
  useEffect(()=>{
    if (!connection || !unitProduct) return;
    const request = new AbortController();
    const id = unitProduct.id;
    const revision = db.revision;
    void (async()=>{
      const rows:StockUnit[] = [];
      let next: string | null = null;
      do {
        const result = await connection.catalogueUnits(id,revision,next ?? undefined,request.signal);
        rows.push(...result.records);
        next = result.next;
      } while (next && !request.signal.aborted);
      if (!request.signal.aborted) setUnitEditor({id,revision,rows});
    })().catch((error:unknown)=>{if (!request.signal.aborted) setUnitEditor({id,revision,error});});
    return ()=>request.abort();
  },[connection,unitProduct,db.revision,retry]);

  const local = useMemo(()=>{
    if (connection) return undefined;
    const byCategory:Record<string,number> = Object.create(null);
    const matchedUnits = new Set(canSeeUnits && /^\d{14,16}$/.test(query) ? db.stockUnits.filter(({imei})=>imei===query).map(({productId})=>productId) : []);
    const filtered = db.products.filter((product)=>{
      const leaf = categories.get(product.category);
      if (leaf) {
        byCategory[leaf.id]=(byCategory[leaf.id] ?? 0)+1;
        if (leaf.parentId) byCategory[leaf.parentId]=(byCategory[leaf.parentId] ?? 0)+1;
      }
      return (!unassigned || !leaf) && matchesCategory(product,categories,parent,child) &&
        (!missingMinimum || product.minimumPrice===undefined) && (matchesProductSearch(product,query) || matchedUnits.has(product.id));
    });
    const current = Math.min(page, Math.max(1,Math.ceil(filtered.length/size)));
    return {
      result:{count:filtered.length,page:current,records:filtered.slice((current-1)*size,current*size),media:db.media,revision:db.revision},
      summary:{revision:db.revision,counts:byCategory,total:db.products.length,
        unassigned:db.products.filter(({category})=>!categories.has(category)).length},
    };
  },[connection,db,categories,canSeeUnits,parent,child,query,missingMinimum,unassigned,page,size]);
  const current = local ?? (list?.key === requestKey ? list : undefined);
  const result = current?.result;
  const summary = local?.summary ?? counts;
  const error = current && 'error' in current ? current.error : undefined;
  const rows = result?.records ?? [];
  const catalogue:Database = connection ? {...db,revision:result?.revision ?? db.revision,products:rows,
    media:[...db.media,...(result?.media ?? [])]} : db;
  const save = (base:Database,next:Database,reasons?:Record<string,string>) => connection ? saveCatalogue(base,next,reasons) : onSave(next,reasons);
  const onEditorSave:Save = (next,reasons) => save(catalogue,next,reasons);
  const allowedCategory = (id:string) => {
    const entry = categories.get(id);
    return !!entry?.active && (!entry.parentId || categories.get(entry.parentId)?.active);
  };
  const selectedCategory = [child,parent].find(allowedCategory);
  const changeSelection = (next:CategorySelection) => {setSelected(next);setUnassigned(false);setPosition({filter:'',page:1});};
  const clear = () => {changeSelection(all);setMissingMinimum(false);setSearch('');};
  const changeProduct = async (product:Product,active?:boolean) => {
    const products = active === undefined ? catalogue.products.filter(({id})=>id!==product.id)
      : catalogue.products.map((item)=>item.id===product.id ? {...item,active} : item);
    const event = active === undefined ? 'Product deleted.' : active ? 'Product restored.' : 'Product archived.';
    try { await save(catalogue,audited({...catalogue,products},event,product.id));setMessage(t(event)); }
    catch (failure) { throw new Error(atlasMessage(failure)); }
  };
  const productCategory = (product:Product) => {
    const leaf = categories.get(product.category);
    return { root:leaf?.parentId ? categories.get(leaf.parentId) : leaf, sub:leaf?.parentId ? leaf : undefined };
  };
  const categoryName = (category?:Category) => category ? categoryLabel(category,preferences.language) : '—';
  const badges = (product:Product) => {
    const {root,sub}=productCategory(product);
    return root ? <span className="category-badge" data-category-color={catalogCategoryColor(root)}>{categoryName(root)}{sub && ' / '+categoryName(sub)}</span>
      : owner ? <span className="status status-amber">{t('Unassigned category')}</span> : <span>—</span>;
  };
  const status = (product:Product) => {
    const colour = !product.active || product.stock===0 ? 'red' : product.stock<=product.lowStockAt ? 'amber' : 'green';
    return <span className={`status status-${colour}`}><i/>{t(!product.active ? 'Inactive' : product.stock===0 ? 'Out of stock' : colour==='amber' ? 'Low stock' : 'In stock')}</span>;
  };
  const image = (product:Product) => <ProductImage product={product} categories={db.categories}
    fallback={<div className="product-thumb" aria-hidden="true">{tracksUnits(product) ? <Smartphone size={19}/> : <Package size={19}/>}</div>}/>;
  const openProduct = (product:Product) => setDetail(product);
  const actions = (product:Product,compact=false) => <div className="record-actions">
    {product.active && <LabelButton items={[{productId:product.id}]}/>}
    <button type="button" className="subtle-button" onClick={()=>openProduct(product)}
      aria-label={t('View product {name}',{name:product.name})}>{t('View product')}</button>
    {!compact && canEdit && <button type="button" className="subtle-button" onClick={()=>setEditing(product)}
      aria-label={t('Edit {name}',{name:product.name})}><Pencil size={18}/>{t('Edit')}</button>}
    {!compact && grant('catalog.archive') && <RecordAction action={product.active ? 'Archive' : 'Restore'} recordType="Product" name={product.name}
      details={product.active ? 'This product will leave the POS catalogue. Stock, photos and history are retained. You can restore it.' : 'This product will return to the POS catalogue.'}
      blocked={!product.active && !allowedCategory(product.category) ? 'Restore the category before restoring this product.' : undefined}
      onConfirm={()=>changeProduct(product,!product.active)}/>}
    {!compact && grant('catalog.delete') && <RecordAction action="Delete" recordType="Product" name={product.name}
      details="Permanently delete this unused product. Its saved photo is retained." blocked={product.minimumPrice !== undefined
        ? 'Remove the configured minimum price before deleting this product.' : removalBlock(catalogue,'products',product)}
      onConfirm={()=>changeProduct(product)}/>}
  </div>;
  const editUnits = (product:Product) => {setUnitEditor(undefined);setUnitProduct(product);};
  const units = !connection ? db.stockUnits : unitEditor?.id===unitProduct?.id && unitEditor?.revision===db.revision ? unitEditor.rows : undefined;
  const saveUnits = async (updated:StockUnit[],id:string) => {
    const before = {...catalogue,stockUnits:units ?? []};
    await save(before,applyUnitChanges(before,updated,id));
  };
  const closeUnits = () => {setUnitProduct(undefined);setUnitEditor(undefined);};
  const pageCount = Math.max(1,Math.ceil((result?.count ?? 0)/size));
  const empty = summary?.total===0 ? 'No products exist.' : query ? 'No products match this search.' : missingMinimum ? 'No products match these filters.' :
    unassigned ? 'No unassigned products.' : child ? 'No products in this subcategory.' : parent ? 'No products in this category.' : 'No products exist.';
  return <MediaCatalog.Provider value={catalogue.media}><div className="page-content catalogue-page">
    <div className="page-heading"><div><h1>{label('Products')}</h1><p>{t('Keep your catalogue, individual phone IMEIs and stock levels in one place.')}</p></div></div>
    {message && <p role="status">{message}</p>}
    <CatalogControls db={catalogue} onSave={onEditorSave} selectedCategory={selectedCategory} productCounts={summary?.counts}
      owner={owner} maySeeMinimum={seeMinimum} editing={editing} setEditing={setEditing}/>
    <section className="panel table-panel">
      <div className="catalogue-toolbar">
        <CategoryFilters categories={db.categories} selection={selection} onSelect={changeSelection} counts={summary?.counts} total={summary?.total}/>
        <label className="catalogue-search">{t('Search products')}<input type="search" value={search} maxLength={120}
          placeholder={t(canSeeUnits ? 'Name, model, SKU, barcode or IMEI' : 'Name, model, SKU or barcode')}
          onChange={(event)=>{setSearch(event.target.value);setPosition({filter:'',page:1});}}/></label>
        <div className="catalogue-options">
          <LabelButton bulk items={rows.filter(product=>product.active).map(product=>({productId:product.id}))}/>
          {seeMinimum && <label className="checkbox-line"><input type="checkbox" checked={missingMinimum}
            onChange={(event)=>{setMissingMinimum(event.target.checked);setPosition({filter:'',page:1});}}/>{t('Without a minimum price')}</label>}
          {owner && <label className="checkbox-line"><input type="checkbox" checked={unassigned}
            onChange={(event)=>{changeSelection(all);setUnassigned(event.target.checked);}}/>{t('Unassigned products')}{summary?.unassigned!==undefined ? ` (${summary.unassigned})` : ''}</label>}
          <button type="button" className="secondary-button" onClick={clear}>{t('Clear filters')}</button>
          <div className="period-switch" role="group" aria-label={t('Product view')}>
            <button type="button" className={view==='list'?'selected':''} aria-pressed={view==='list'} onClick={()=>setView('list')}><List size={16}/>{t('List')}</button>
            <button type="button" className={view==='grid'?'selected':''} aria-pressed={view==='grid'} onClick={()=>setView('grid')}><LayoutGrid size={16}/>{t('Grid')}</button>
          </div>
        </div>
        {result && <p className="result-count" role="status">{t(result.count===1 ? '1 product' : '{count} products',{count:result.count})}</p>}
      </div>
      {error ? <div className="table-empty" role="alert">
        {t(error instanceof AtlasRequestError && error.code==='forbidden' ? 'You do not have permission to view products.' : 'Could not load products.')}
        <button type="button" className="secondary-button" onClick={()=>setRetry((n)=>n+1)}>{t('Retry')}</button>
      </div> : !result ? <p className="table-empty" role="status">{t('Loading products…')}</p> : !rows.length ? <div className="table-empty catalogue-empty">
        <p>{t(empty)}</p>
        {(parent || child || unassigned) && <button type="button" className="secondary-button" onClick={clear}>{t('View all products')}</button>}
      </div> : view==='list' ? <div className="table-wrap" tabIndex={0} role="region" aria-label={t('Scrollable table')}>
        <table><thead><tr>{['PRODUCT','Model','SKU / BARCODE','Parent category','Subcategory','Cash selling price'].map((column)=><th key={column}>{t(column)}</th>)}
          {grant('catalog.cost') && <th>{t('PURCHASE COST')}</th>}{seeMinimum && <th>{t('Minimum selling price')}</th>}
          <th>{t('IN STOCK')}</th><th>{t('IMEI TRACKING')}</th><th>{t('STATUS')}</th><th>{t('Actions')}</th></tr></thead>
          <tbody>{rows.map((product)=>{
            const {root,sub}=productCategory(product);
            return <tr key={product.id}><td><div className="table-product">{image(product)}<strong>{product.name}</strong></div></td>
              <td>{product.model || '—'}</td><td><span className="mono">{product.sku}</span><small className="barcode">{productCode(product)}</small></td>
              <td>{root ? categoryName(root) : owner ? t('Unassigned category') : '—'}</td><td>{categoryName(sub)}</td>
              <td className="price-cell">{money(product.unitPrice)}{product.creditPrice!==undefined && <small className="barcode">{t('Credit price')} {money(product.creditPrice)}</small>}
                {product.discountPrice!==undefined && <small className="barcode">{t('Discount price')} {money(product.discountPrice)}</small>}</td>
              {grant('catalog.cost') && <td>{money(product.costPrice)}</td>}{seeMinimum && <td>{product.minimumPrice===undefined ? t('Not configured') : money(product.minimumPrice)}</td>}
              <td>{product.stock}</td><td>{tracksUnits(product) ? grant('inventory.move') && canSeeUnits
                ? <button type="button" className="imei-link" onClick={()=>editUnits(product)}><Smartphone size={15}/>{t('Manage devices')}</button> : t('Tracked') : '—'}</td>
              <td>{status(product)}</td><td className="record-cell">{actions(product)}</td></tr>;
          })}</tbody>
        </table></div>
      : <div className="catalogue-grid">{rows.map((product)=><article className="catalogue-card" key={product.id}>
          <div className="catalogue-card-image">{image(product)}</div><h2>{product.name}</h2>{badges(product)}
          <p><strong>{money(product.unitPrice)}</strong> · {t('{count} in stock',{count:product.stock})}</p>{status(product)}{actions(product,true)}
        </article>)}</div>}
      <div className="catalogue-pagination">
        <label>{t('Products per page')}<select aria-label={t('Products per page')} value={size} onChange={(event)=>{setSize(Number(event.target.value) as CatalogueFilters['size']);setPosition({filter:'',page:1});}}>
          {pageSizes.map((option)=><option key={option}>{option}</option>)}</select></label>
        <button type="button" className="secondary-button" disabled={!result || result.page<=1}
          onClick={()=>result && setPosition({filter:filterKey,page:result.page-1})}>{t('Previous page')}</button>
        <span>{t('Page {page} of {pages}',{page:result?.page ?? page,pages:pageCount})}</span>
        <button type="button" className="secondary-button" disabled={!result || result.page>=pageCount}
          onClick={()=>result && setPosition({filter:filterKey,page:result.page+1})}>{t('Next page')}</button>
      </div>
    </section>
    {detail && <ProductDetails product={detail} db={catalogue} connection={connection} seeMinimum={seeMinimum} owner={owner} onClose={()=>setDetail(undefined)}/>}
    {unitProduct && (units ? <PhoneUnits db={{...catalogue,stockUnits:units}} product={unitProduct} onClose={closeUnits} onSave={saveUnits}/>
      : <ModalBackdrop onClose={closeUnits}><section className="repair-modal module-modal" role="dialog" aria-modal="true" aria-label={t('IMEI inventory')}>
        <p role={unitEditor?.error ? 'alert' : 'status'}>{t(unitEditor?.error ? 'Could not load devices.' : 'Loading devices…')}</p>
        {Boolean(unitEditor?.error) && <button type="button" className="secondary-button" onClick={()=>setRetry((n)=>n+1)}>{t('Retry')}</button>}
        <button type="button" className="secondary-button" onClick={closeUnits}>{t('Close')}</button></section></ModalBackdrop>)}
    {connection && grant('catalog.media') && <div hidden><CloudMediaPanel db={catalogue} onSave={onEditorSave} atlas paused={paused}
      getToken={connection.getToken} productOnly/></div>}
  </div></MediaCatalog.Provider>;
}

function ProductDetails({product,db,connection,seeMinimum,owner,onClose}: {
  product:Product;db:Database;connection?:AtlasConnection;seeMinimum:boolean;owner:boolean;onClose:()=>void;
}) {
  const {t,preferences}=usePreferences();
  const grant=useAccess();
  const [loaded,setLoaded]=useState<StockUnit[]>([]);
  const [cursor,setCursor]=useState<string | null>();
  const [loading,setLoading]=useState(false);
  const [failed,setFailed]=useState(false);
  const showUnits=tracksUnits(product) && grant('page.inventory');
  const leaf=db.categories.find(({id})=>id===product.category);
  const root=leaf?.parentId ? db.categories.find(({id})=>id===leaf.parentId) : leaf;
  const category=(entry?:Category)=>entry ? categoryLabel(entry,preferences.language) : '—';
  const rows = connection ? loaded : db.stockUnits.filter(({productId})=>productId===product.id);
  async function load() {
    if (!connection || loading) return;
    setFailed(false);setLoading(true);
    try {
      const result=await connection.catalogueUnits(product.id,db.revision,cursor ?? undefined);
      setLoaded((current)=>[...current,...result.records]);setCursor(result.next);
    } catch {setFailed(true);}
    finally {setLoading(false);}
  }
  const details: [string,string | undefined][]=[
    ['Model',product.model],['Parent category',root ? category(root) : owner ? t('Unassigned category') : '—'],
    ['Subcategory',leaf?.parentId ? category(leaf) : '—'],['SKU',product.sku],['Barcode',productCode(product)],
    ['Cash selling price',money(product.unitPrice)],['Credit selling price',product.creditPrice===undefined ? undefined : money(product.creditPrice)],
    ['Discount selling price',product.discountPrice===undefined ? undefined : money(product.discountPrice)],
    ['Available stock',String(product.stock)],['Status',t(product.active ? 'Active' : 'Inactive')],
  ];
  if (seeMinimum) details.push(['Minimum selling price',product.minimumPrice===undefined ? t('Not configured') : money(product.minimumPrice)]);
  if (grant('catalog.cost')) details.push(['Purchase cost',money(product.costPrice)]);
  const warranty=product.warrantyPolicy;
  return <ModalBackdrop onClose={onClose}><section className="repair-modal module-modal catalogue-details" role="dialog" aria-modal="true" aria-labelledby="catalogue-detail-title">
    <header className="modal-header"><h2 id="catalogue-detail-title">{product.name}</h2>
      <button type="button" className="icon-button" aria-label={t('Close product details')} onClick={onClose}><X size={20}/></button></header>
    <div className="catalogue-detail-body">
      <ProductImage product={product} categories={db.categories} size="preview" className="catalogue-detail-image"
        fallback={<p>{t('No product image.')}</p>}/>
      {product.description && <p>{product.description}</p>}
      {product.active && <LabelButton items={[{productId:product.id}]}/>}
      <dl>{details.map(([key,value])=><div key={key}><dt>{t(key)}</dt><dd>{value || '—'}</dd></div>)}</dl>
      <section><h3>{t('Warranty terms')}</h3>
        {warranty?.available ? <><p>{warranty.duration} {t(warranty.unit)} · {t(warranty.provider)}</p>
          {warranty.terms && <p>{warranty.terms}</p>}{warranty.exclusions && <p>{t('Warranty exclusions')} · {warranty.exclusions}</p>}</>
          : <p>{warranty?.available===false ? t('No warranty') : product.warranty || t('Not configured')}</p>}
      </section>
      {showUnits && <section><h3>{t('IMEI inventory')}</h3>
        {rows.length > 0 && <ul>{rows.map((unit)=><li key={unit.id}>{unit.imei || t('Not recorded')}{unit.serialNumber && ' · '+unit.serialNumber} · {t(unit.status)}
          {unit.status==='In stock' && <LabelButton items={[{productId:product.id,unitId:unit.id}]}/>}</li>)}</ul>}
        {(!connection || cursor===null) && !rows.length && <p>{t('No individual devices recorded yet.')}</p>}
        {failed && <p role="alert">{t('Could not load devices.')}</p>}
        {connection && cursor!==null && <button type="button" className="secondary-button" disabled={loading} onClick={()=>void load()}>
          {t(loading ? 'Loading devices…' : failed ? 'Retry' : rows.length ? 'Load more devices' : 'Show devices')}</button>}
      </section>}
    </div>
  </section></ModalBackdrop>;
}

function applyUnitChanges(db:Database,units:StockUnit[],productId:string):Database {
  const before = new Map(db.stockUnits.filter((unit)=>unit.productId===productId).map((unit)=>[unit.id,unit]));
  const after = units.filter((unit)=>unit.productId===productId);
  const inStock = after.filter(({status})=>status==='In stock').length;
  const now = new Date().toISOString();
  const moves:StockMovement[] = [];
  const move = (unit:StockUnit,type:StockMovement['type'],quantityChange:number,note:string) =>
    moves.push({id:`mov-${Date.now()}-${unit.id}`,productId,unitId:unit.id,type,quantityChange,occurredAt:now,note});
  for (const unit of after) {
    const previous=before.get(unit.id);
    if (!previous) move(unit,'Stock received',1,`IMEI ${unit.imei || 'not recorded'} received`);
    else if (previous.status!==unit.status) move(unit,'Status changed',Number(unit.status==='In stock')-Number(previous.status==='In stock'),
      `IMEI ${unit.imei || 'not recorded'}: ${previous.status} → ${unit.status}`);
    before.delete(unit.id);
  }
  for (const unit of before.values()) move(unit,'Stock removed',-1,`IMEI ${unit.imei || 'not recorded'} removed`);
  return {...db,stockUnits:units,stockMovements:[...moves,...db.stockMovements],
    products:db.products.map((product)=>product.id===productId ? {...product,stock:inStock} : product)};
}
