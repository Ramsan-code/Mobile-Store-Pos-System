import { duplicateCode } from '../../shared/retail-labels.mjs';
import LabelButton from '../components/LabelPrinter';
import MoneyInput from '../components/MoneyInput';
import { useState } from 'react';
import { Plus,Smartphone,X } from 'lucide-react';
import { useAccess } from '../components/EmployeeAccess';
import ModalBackdrop from '../components/ModalBackdrop';
import RecordAction from '../components/RecordAction';
import { usePreferences } from '../locales/Preferences';
import { removalBlock } from '../../shared/record-removal.mjs';
import { dayInColombo } from '../utils/presentation';
import type { Database,StockUnit,StockUnitStatus } from '../types/database';

const todayInColombo = () => dayInColombo(new Date());

export default function PhoneUnits({ db, product, onClose, onSave }: { db: Database; product: Database['products'][number]; onClose: () => void; onSave: (units: StockUnit[], productId: string) => Promise<void> }) {
  const { t, label } = usePreferences();
  const grant = useAccess();

  const [imei, setImei] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [color, setColor] = useState('');
  const [condition, setCondition] = useState<StockUnit['condition']>('New');
  const [costPrice, setCostPrice] = useState(grant('inventory.cost.write') ? String(product.costPrice) : '0');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingImei, setEditingImei] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const units = db.stockUnits.filter((unit) => unit.productId === product.id);
  const changeStatus = (unit: StockUnit, status: StockUnitStatus) => {
    if (['Sold','Warranty issued'].includes(unit.status)||['Sold','Warranty issued'].includes(status)) return;
    void onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, status } : item), product.id).catch(() => setError(t("Could not save changes in this browser."))); };
  const saveLegacyImei = async (unit: StockUnit) => {
    if (unit.status==='Warranty issued') return;
    const value = editingImei.trim();
    if (!/^\d{14,16}$/.test(value)) { setError(t("IMEI must contain 14 to 16 digits.")); return; }
    if (db.stockUnits.some((item) => item.id !== unit.id && (item.imei === value || item.imei2 === value)) || duplicateCode(db.products,[{...unit,imei:value}])) { setError(t("That IMEI is already recorded in inventory.")); return; }
    try { await onSave(db.stockUnits.map((item) => item.id === unit.id ? { ...item, imei: value } : item), product.id); } catch { setError(t("Could not save changes in this browser.")); return; } setEditingUnitId(null); setEditingImei(''); setError('');
  };
  const addUnit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (db.stockUnits.some((unit) => unit.imei.trim() === imei.trim() || unit.imei2 === imei.trim())) { setError(t("That IMEI is already recorded in inventory.")); return; }
    if (serialNumber.trim() && db.stockUnits.some((unit) => unit.serialNumber.trim().toLowerCase() === serialNumber.trim().toLowerCase())) {
      setError(t('That serial number is already recorded in inventory.')); return;
    }
    const amount = Number(costPrice);
    if (!Number.isFinite(amount) || amount < 0) { setError(t("Enter a valid non-negative cost.")); return; }
    const unit: StockUnit = { id: `unit-${Date.now()}`, productId: product.id, imei: imei.trim(), serialNumber: serialNumber.trim(), color: color.trim(), condition, status: 'In stock', costPrice: amount, receivedAt: todayInColombo() };
    if (duplicateCode(db.products,[...db.stockUnits,unit])) { setError(t('That SKU or barcode is already in use.')); return; }
    try { await onSave([...db.stockUnits, unit], product.id); } catch { setError(t("Could not save changes in this browser.")); return; } setImei(''); setSerialNumber(''); setColor(''); setError('');
  };
  return <ModalBackdrop onClose={onClose}><section className="repair-modal unit-modal" role="dialog" aria-modal="true" aria-labelledby="unit-modal-title"><header className="modal-header"><div><span className="eyebrow">{t("SERIALIZED INVENTORY ·")} {units.length} {t("DEVICES")}</span><h2 id="unit-modal-title">{product.name}</h2><p>{t("Each physical phone is recorded by its unique IMEI.")}</p></div><button className="icon-button" aria-label={t("Close IMEI inventory")} onClick={onClose}><X size={19}/></button></header>{message && <p className="record-action-copy" role="status">{message}</p>}<div className="unit-list">{units.map((unit) => <div className="unit-row" key={unit.id}><div className="unit-phone-icon"><Smartphone size={17}/></div><div className="unit-ident">{unit.imei ? <strong>{t("IMEI")} {unit.imei}</strong> : unit.status==='Warranty issued' ? <strong>{t('Warranty issued')}</strong> : editingUnitId === unit.id ? <div className="legacy-imei-edit"><input autoFocus aria-label={t("Enter device IMEI")} inputMode="numeric" maxLength={16} value={editingImei} onChange={(event) => setEditingImei(event.target.value.replace(/\D/g, ''))} placeholder={t("Enter IMEI")}/><button type="button" onClick={() => saveLegacyImei(unit)}>{t("Save")}</button></div> : <button className="record-imei" onClick={() => { setEditingUnitId(unit.id); setEditingImei(''); setError(''); }}>{t("+ Record IMEI")}</button>}<small>{unit.color || t('Color not recorded')} · {t(unit.condition)}{unit.serialNumber ? ` · S/N ${unit.serialNumber}` : ''}</small>
        {unit.status==='In stock' && <LabelButton items={[{productId:product.id,unitId:unit.id}]}/>}
      </div><div className="unit-received"><small>{t("Received")}</small><span>{unit.receivedAt || t('Legacy stock')}</span></div><select disabled={(unit.status === 'Sold'||unit.status === 'Warranty issued')} aria-label={t('Set IMEI {imei} status', { imei: unit.imei || t('Not recorded') })} value={unit.status} onChange={(event) => changeStatus(unit, event.target.value as StockUnitStatus)}>{(['In stock', 'Reserved', 'Sold', 'In repair', 'Warranty issued'] as StockUnitStatus[]).map((status) => <option key={status} value={status} disabled={status === 'Sold'||status === 'Warranty issued'}>{t(status)}</option>)}</select><RecordAction action="Remove" recordType="IMEI" name={unit.imei || unit.serialNumber || unit.id}
      details="Permanently remove this inventory unit and record a stock movement of minus one."
      blocked={removalBlock(db, 'stockUnits', unit)}
      onConfirm={async () => {
        await onSave(db.stockUnits.filter((item) => item.id !== unit.id), product.id);
        setMessage(t('Inventory unit removed.'));
      }}/></div>)}{units.length === 0 && <div className="table-empty">{t("No individual devices recorded yet.")}</div>}</div><form className="unit-add-form" onSubmit={addUnit}><h3><Plus size={15}/> {t("Receive a phone")}</h3><div className="unit-form-grid"><label>{t("IMEI")}<input required inputMode="numeric" pattern="[0-9]{14,16}" maxLength={16} value={imei} onChange={(event) => setImei(event.target.value.replace(/\D/g, ''))} placeholder={t("15 digit IMEI")}/></label><label>{t("Serial number")} <span className="optional">{t("Optional")}</span><input value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} placeholder={t("Serial number")}/></label><label>{t("Color")}<input value={color} onChange={(event) => setColor(event.target.value)} placeholder={t("Device color")}/></label><label>{t("Condition")}<select value={condition} onChange={(event) => setCondition(event.target.value as StockUnit['condition'])}><option value={"New"}>{t("New")}</option><option value={"Used"}>{t("Used")}</option><option value={"Refurbished"}>{t("Refurbished")}</option></select></label>{grant('inventory.cost.write') && <label>{t("Unit cost (LKR)")}<MoneyInput min="0" step="1" required value={costPrice} onChange={(event) => setCostPrice(event.target.value)}/></label>}<button className="primary-button" type="submit"><Plus size={15}/> {label("Add device")}</button></div>{error && <div role="alert" className="form-error">{error}</div>}</form><footer className="modal-footer"><button className="secondary-button" onClick={onClose}>{t("Done")}</button></footer></section></ModalBackdrop>;
}

