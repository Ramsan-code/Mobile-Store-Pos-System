import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import StoreBrand from '../components/StoreBrand';
import storefront from '../assets/shop/storefront.webp';
import type { User } from '../types/database';

export default function DemoEntry({ users, currentId, onEnter }: {
  users: User[];
  currentId?: string;
  onEnter: (id: string) => void;
}) {
  const [profile, setProfile] = useState(currentId ?? '');
  return <main className="entry-page">
    <section className="entry-form">
      <StoreBrand />
      <div className="entry-copy">
        <h1>Open your workspace</h1>
        <p>Choose a demo profile to try the store’s point of sale and management tools.</p>
        <form onSubmit={(event) => { event.preventDefault(); onEnter(profile); }}>
          {users.length > 0 && <label htmlFor="entry-profile">Demo profile
            <select id="entry-profile" value={profile} onChange={(event) => setProfile(event.target.value)} required>
              <option value="" disabled>Choose a profile</option>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name} · {user.role === 'admin' ? 'Administrator' : 'Cashier'}</option>)}
            </select>
          </label>}
          <button className="primary-button" type="submit">Enter workspace <ArrowRight size={18} /></button>
        </form>
        <small>{users.length ? 'Profiles simulate roles. No password is required.' : 'No active demo profiles. You can continue and manage profiles in Users.'}</small>
      </div>
    </section>
    <figure className="entry-photo">
      <img src={storefront} alt="Gunam Mobile storefront with green shutters and a yellow display counter" fetchPriority="high" />
      <figcaption>Gunam Mobile · Vavuniya</figcaption>
    </figure>
  </main>;
}
