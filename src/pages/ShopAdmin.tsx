import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer, Save } from 'lucide-react';
import { usePreferences } from '../locales/Preferences';
import BrandPhoto from '../components/BrandPhoto';
import StoreBrand from '../components/StoreBrand';
import MediaImage from '../components/MediaImage';
import ImageUpload from '../components/ImageUpload';
import { useDraftGuard } from '../components/useDraftGuard';
import { audited, brandPalette, defaultBranding, defaultInvoice, defaultProfile, invoiceBrand, validPhone } from '../repositories/shopSettings';
import { useStagedMedia } from '../components/useStagedMedia';
import { InvoicePrint } from './Pos';
import interior from '../assets/shop/interior.webp';
import type { CSSProperties } from 'react';
import type { Database, SaleRecord, ShopSettings } from '../types/database';

export default function ShopAdmin({ db, onSave, atlas }: { db: Database; onSave: (db: Database) => Promise<void>; atlas: boolean }) {
  const { t, label } = usePreferences();
  const [editing, setDraft] = useState(db.settings);
  // A separate sticker save must neither discard a business draft nor be overwritten by it.
  const draft = {...editing,sticker:db.settings.sticker};
  const [phones, setPhones] = useState(db.settings.additionalPhones.join('\n'));
  const uploads = useStagedMedia();
  const [busy, setBusy] = useState(0);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const dirty = JSON.stringify(draft) !== JSON.stringify(db.settings) || phones !== db.settings.additionalPhones.join('\n') || busy > 0;
  useDraftGuard(dirty);
  const patch = (change: Partial<ShopSettings>) => { setDraft((current) => ({ ...current, ...change })); setMessage(''); };
  const branding = (change: Partial<ShopSettings['branding']>) =>
    { setDraft((current) => ({ ...current, branding: { ...current.branding, ...change } })); setMessage(''); };
  const invoice = (change: Partial<ShopSettings['invoice']>) =>
    { setDraft((current) => ({ ...current, invoice: { ...current.invoice, ...change } })); setMessage(''); };
  const onBusy = (state: boolean) => setBusy((count) => count + (state ? 1 : -1));
  const confirmRemove = () => window.confirm(t('Remove this image?'));
  const additionalPhones = phones.split(/[\n,]+/).map((phone) => phone.trim()).filter(Boolean);
  const save = async () => {
    const settings = { ...draft, shopName: draft.shopName.trim(), address: draft.address.trim(),
      phone: draft.phone.trim(), secondaryPhone: draft.secondaryPhone.trim(), email: draft.email.trim(), additionalPhones };
    setError('');
    if (!settings.shopName || ![settings.phone, settings.secondaryPhone, ...additionalPhones].every((phone) => !phone || validPhone(phone))) {
      setError(t('Enter a shop name and valid phone numbers.'));
      return;
    }
    if (brandPalette(settings.branding)['--custom-primary'] !== settings.branding.primary ||
        brandPalette(settings.branding)['--custom-secondary'] !== settings.branding.secondary) {
      setError(t('Choose darker primary and secondary colors for readable text.'));
      return;
    }
    const ids = new Set([draft.branding.logoId, draft.invoice.logoId, ...draft.branding.backgrounds]);
    try {
      const saved = uploads.records().filter((item) => ids.has(item.id));
      await onSave(audited({ ...db, settings, media: [...db.media, ...saved] }, 'Shop settings updated'));
      uploads.finish(saved);
      setDraft(settings);
      setPhones(additionalPhones.join('\n'));
      setMessage(t('Settings saved.'));
    } catch { setError(t('Could not save changes in this browser.')); }
  };

  const sampleSale: SaleRecord = {
    id: 'preview', invoiceNumber: 'INV-000', soldAt: new Date().toISOString(), customerName: 'Walk-in customer',
    total: 1500, amountPaid: 1500, paymentMethod: 'Cash', items: [{ productId: 'preview', productName: t('Sample product'), sku: 'DEMO-01', quantity: 1, unitPrice: 1500, lineTotal: 1500 }], invoiceBrand: invoiceBrand({ ...draft, additionalPhones }),
  };

  return <>
    <section className="panel settings-panel admin-links">
      <Link className="secondary-button" to="/products">{label('Products & categories')}</Link>
      <Link className="secondary-button" to="/employees">{label('Employees')}</Link>
      <Link className="secondary-button" to="/users">{label('Demo accounts')}</Link>
    </section>
    <form className="admin-editor" onSubmit={(event) => { event.preventDefault(); save(); }}>
      <section className="panel settings-panel">
        <h2>{label('Business profile')}</h2>
        <div className="settings-grid">
          <label>{label('Shop name')}<input required maxLength={100} value={draft.shopName} onChange={(e) => patch({ shopName: e.target.value })}/></label>
          <label>{label('Primary phone')}<input type="tel" value={draft.phone} onChange={(e) => patch({ phone: e.target.value })}/></label>
          <label>{label('Secondary phone')}<input type="tel" value={draft.secondaryPhone} onChange={(e) => patch({ secondaryPhone: e.target.value })}/></label>
          <label>{label('Additional phones (one per line)')}<textarea rows={2} value={phones} onChange={(e) => setPhones(e.target.value)}/></label>
          <label>{label('Email')}<input type="email" value={draft.email} onChange={(e) => patch({ email: e.target.value })}/></label>
          <label>{label('Shop address')}<textarea rows={2} value={draft.address} onChange={(e) => patch({ address: e.target.value })}/></label>
        </div>
        {atlas && <div className="settings-grid">
          <label>{label('Shop default language')}<select value={draft.defaultLanguage ?? 'en'}
            onChange={(event) => patch({ defaultLanguage: event.target.value as ShopSettings['defaultLanguage'] })}>
            <option value="en">English</option><option value="ta">தமிழ்</option><option value="dual">தமிழ் + English</option>
          </select></label>
          <label>{label('Shop default display size')}<select value={draft.defaultDisplaySize ?? 'large'}
            onChange={(event) => patch({ defaultDisplaySize: event.target.value as ShopSettings['defaultDisplaySize'] })}>
            <option value="normal">{t('Normal')}</option><option value="large">{t('Large')}</option><option value="extra-large">{t('Extra large')}</option>
          </select></label>
        </div>}
        <button type="button" className="secondary-button" onClick={() => {
          patch(defaultProfile); setPhones('');
        }}>{label('Restore default business profile')}</button>
      </section>
      <section className="panel settings-panel">
        <h2>{label('Branding & appearance')}</h2>
        <div className="settings-grid">
          <ImageUpload title="Upload shop logo" purpose="shop-logo" replacing={draft.branding.logoId} onBusy={onBusy}
            onUpload={(item) => { uploads.stage(item); branding({ logoId: item.id }); }}/>
          <div className="admin-links">
            {draft.branding.logoId && <button type="button" className="secondary-button" onClick={() => confirmRemove() && branding({ logoId: null })}>{label('Restore default logo')}</button>}
          </div>
          <ImageUpload title="Add background photo" purpose="background" onBusy={onBusy} onUpload={(item) => {
            uploads.stage(item);
            setDraft((current) => ({ ...current, branding: { ...current.branding, enabled: true,
              backgrounds: [...current.branding.backgrounds, item.id], activeBackground: item.id } }));
          }}/>
          <label className="settings-check"><input type="checkbox" checked={draft.branding.enabled} onChange={(e) => branding({ enabled: e.target.checked })}/>{label('Show background photos')}</label>
          <label>{label('Image position')}<select value={draft.branding.position} onChange={(e) => branding({ position: e.target.value as ShopSettings['branding']['position'] })}>
            <option value="center">{t('Center')}</option><option value="top">{t('Top')}</option><option value="bottom">{t('Bottom')}</option>
          </select></label>
          {(['opacity', 'blur', 'overlay'] as const).map((key) => <label key={key}>{label({ opacity: 'Image opacity', blur: 'Image blur', overlay: 'Overlay intensity' }[key])}
            <input type="range" min={0} max={key === 'blur' ? 20 : 1} step={key === 'blur' ? 1 : 0.05}
              value={draft.branding[key]} onChange={(e) => branding({ [key]: Number(e.target.value) })}/>
          </label>)}
          {(['primary', 'secondary', 'accent'] as const).map((key) => <label key={key}>{label({ primary: 'Primary color', secondary: 'Secondary color', accent: 'Accent color' }[key])}
            <input type="color" value={draft.branding[key]} onChange={(e) => branding({ [key]: e.target.value })}/>
          </label>)}
        </div>
        <div className="admin-links">
          <button type="button" className="secondary-button" onClick={() => branding({ enabled: true, activeBackground: null, opacity: defaultBranding.opacity, blur: defaultBranding.blur, position: defaultBranding.position, overlay: defaultBranding.overlay })}>{label('Restore original background')}</button>
          <button type="button" className="secondary-button" onClick={() => branding({ primary: defaultBranding.primary, secondary: defaultBranding.secondary, accent: defaultBranding.accent })}>{label('Default colors')}</button>
          <button type="button" className="secondary-button" onClick={() => branding({ primary: '#1d4e89', secondary: '#172b49', accent: '#a9ddff' })}>{label('Blue preset')}</button>
        </div>
        <div className="photo-gallery">
          {draft.branding.backgrounds.map((id, index) => <div key={id} className="photo-card">
            <MediaImage id={id} alt={t('Background photo {number}', { number: index + 1 })}/>
            <button type="button" aria-pressed={draft.branding.activeBackground === id} className="secondary-button" onClick={() => branding({ activeBackground: id, enabled: true })}>{label('Use photo')}</button>
            <ImageUpload title="Replace photo" purpose="background" replacing={id} onBusy={onBusy} onUpload={(item) => {
              uploads.stage(item);
              setDraft((current) => ({ ...current, branding: { ...current.branding,
                backgrounds: current.branding.backgrounds.map((existing) => existing === id ? item.id : existing),
                activeBackground: current.branding.activeBackground === id ? item.id : current.branding.activeBackground } }));
            }}/>
            <button type="button" className="subtle-button" disabled={busy > 0} onClick={() => confirmRemove() && branding({
              backgrounds: draft.branding.backgrounds.filter((existing) => existing !== id),
              activeBackground: draft.branding.activeBackground === id ? null : draft.branding.activeBackground,
            })}>{label('Remove')}</button>
          </div>)}
        </div>
        <h3>{label('Branding preview')}</h3>
        <div className="dashboard-welcome admin-brand-preview" style={brandPalette(draft.branding) as CSSProperties}>
          <BrandPhoto branding={draft.branding} defaultSrc={interior}/>
          <div className="welcome-copy"><StoreBrand settings={draft}/><span className="preview-accent">{t('Point of sale')}</span></div>
        </div>
      </section>
      <section className="panel settings-panel">
        <h2>{label('Invoice settings')}</h2>
        <div className="settings-grid">
          {(['useShopLogo', 'showPhone', 'showEmail', 'showAddress'] as const).map((key) =>
            <label className="settings-check" key={key}><input type="checkbox" disabled={busy > 0 && key === 'useShopLogo'} checked={draft.invoice[key]} onChange={(e) => invoice({ [key]: e.target.checked })}/>
              {label({ useShopLogo: 'Use shop logo', showPhone: 'Show phones', showEmail: 'Show email', showAddress: 'Show address' }[key])}
            </label>)}
          {!draft.invoice.useShopLogo && <ImageUpload title="Upload invoice logo" purpose="invoice-logo" replacing={draft.invoice.logoId}
            onBusy={onBusy} onUpload={(item) => { uploads.stage(item); invoice({ logoId: item.id }); }}/>}
          {!draft.invoice.useShopLogo && draft.invoice.logoId && <button type="button" className="secondary-button" onClick={() => confirmRemove() && invoice({ logoId: null })}>{label('Remove image')}</button>}
          <label>{label('Invoice footer')}<textarea value={draft.invoice.footer} maxLength={300} onChange={(e) => invoice({ footer: e.target.value })}/></label>
          <label>{label('Thank-you message')}<textarea value={draft.invoice.thanks} maxLength={200} onChange={(e) => invoice({ thanks: e.target.value })}/></label>
        </div>
        <button type="button" className="secondary-button" onClick={() => invoice(defaultInvoice)}>{label('Restore default invoice settings')}</button>
        <h3>{label('Invoice preview')}</h3>
        <button type="button" className="secondary-button inline-flex items-center gap-2" disabled={busy > 0} onClick={() => window.print()}>
          <Printer size={20} aria-hidden="true"/>{label('Print Sample Bill')}
        </button>
        <InvoicePrint preview sale={sampleSale}/>
        <InvoicePrint sale={sampleSale}/>
      </section>
      <div className="panel admin-save">
        {dirty && <span>{t('Unsaved changes')}</span>}
        <button type="submit" className="primary-button" disabled={!dirty || busy > 0}><Save size={24}/>{label('Save changes')}</button>
        <button type="button" className="secondary-button" disabled={!dirty || busy > 0} onClick={() => {
          if (!window.confirm(t('Discard unsaved changes?'))) return;
          uploads.finish(); setDraft(db.settings); setPhones(db.settings.additionalPhones.join('\n')); setError(''); setMessage('');
        }}>{label('Cancel')}</button>
        {message && <span role="status">{message}</span>}
        {error && <span role="alert" className="form-error">{error}</span>}
      </div>
    </form>
  </>;
}
