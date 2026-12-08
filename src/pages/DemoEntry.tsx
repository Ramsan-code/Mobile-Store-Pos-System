import { usePreferences } from '../locales/Preferences';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Settings2 } from 'lucide-react';
import StoreBrand from '../components/StoreBrand';
import storefront from '../assets/shop/storefront.webp';
import BrandPhoto from '../components/BrandPhoto';
import type { CSSProperties } from 'react';
import type { ShopSettings, User } from '../types/database';

export default function DemoEntry({ users, currentId, onEnter, settings, palette }: {
  users: User[];
  settings: ShopSettings;
  palette: CSSProperties;
  currentId?: string;
  onEnter: (id: string) => void;
}) {
  const { t, label } = usePreferences();

  const [profile, setProfile] = useState(currentId ?? '');
  return <main className="entry-page" style={palette}>
    <section className="entry-form">
      <div className="entry-brand-row"><StoreBrand settings={settings}/><Link className="secondary-button" to="/settings"><Settings2 size={24} /> {t("Settings")}</Link></div>
      <div className="entry-copy">
        <h1>{label("Open your workspace")}</h1>
        <p>{t("Choose a demo profile to try the store’s point of sale and management tools.")}</p>
        <form onSubmit={(event) => { event.preventDefault(); onEnter(profile); }}>
          {users.length > 0 && <label htmlFor="entry-profile">{t("Demo profile")}
            <select id="entry-profile" value={profile} onChange={(event) => setProfile(event.target.value)} required>
              <option value="" disabled>{t("Choose a profile")}</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {t(user.role === 'admin' ? 'Administrator' : user.role === 'manager' ? 'Manager' : 'Cashier')}</option>)}
            </select>
          </label>}
          <button className="primary-button" type="submit">{label("Enter workspace")} <ArrowRight size={18} /></button>
        </form>
        <small>{t(users.length ? 'Profiles simulate roles. No password is required.' : 'No active demo profiles. You can continue and manage profiles in Users.')}</small>
      </div>
    </section>
    <figure className="entry-photo">
      <BrandPhoto branding={settings.branding} defaultSrc={storefront}/>
      <figcaption>{settings.shopName}</figcaption>
    </figure>
  </main>;
}
