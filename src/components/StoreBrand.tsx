import { usePreferences } from '../locales/Preferences';
import counterLogo from '../assets/brand/counter-logo.webp';
import MediaImage from './MediaImage';
import type { ShopSettings } from '../types/database';

export { counterLogo };

export default function StoreBrand({ settings }: { settings: ShopSettings }) {
  const { t } = usePreferences();
  return <div className="store-brand">
    <MediaImage id={settings.branding.logoId} defaultSrc={counterLogo} width={75} height={51} alt="" />
    <div><strong>{settings.shopName}</strong><span>{t('Point of sale')}</span></div>
  </div>;
}
