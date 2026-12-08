import { useEffect, useState } from 'react';
import { onIdTokenChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from '@firebase/auth';
import type { User } from '@firebase/auth';
import { Eye, EyeOff, LogIn, Settings2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import App from '../App';
import StoreBrand from './StoreBrand';
import BrandPhoto from './BrandPhoto';
import storefront from '../assets/shop/storefront.webp';
import seed from '../data/db.json';
import { usePreferences } from '../locales/Preferences';
import { atlasConnection, atlasMessage, AtlasRequestError } from '../repositories/atlasRepository';
import type { AtlasConnection } from '../repositories/atlasRepository';
import { firebaseAuth } from '../repositories/firebaseAuth';
import type { AccountProfile } from '../repositories/firebaseAuth';
import type { Database, ShopSettings } from '../types/database';

const auth = (() => {
  try { return firebaseAuth(); }
  catch { return undefined; }
})();
const branding = seed.settings as ShopSettings;

interface Session {
  profile: AccountProfile;
  connection: AtlasConnection;
  database: Database;
}

export default function FirebaseGate() {
  const { t, label, preferences, update } = usePreferences();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [user, setUser] = useState<User | null>();
  const [session, setSession] = useState<Session>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => auth && onIdTokenChanged(auth, (current) => {
    setUser(current);
    if (!current) {
      setSession(undefined);
      setChecking(false);
    }
  }), []);

  useEffect(() => {
    if (!user) return;
    let generation = 0;
    let currentRole: AccountProfile['role'] | undefined;
    const getToken = () => {
      if (auth?.currentUser !== user) throw new AtlasRequestError('unauthorized');
      return user.getIdToken();
    };
    const connection = atlasConnection(getToken, user.uid);
    const validate = async () => {
      const request = ++generation;
      if (!currentRole) setChecking(true);
      try {
        const profile = await connection.request<AccountProfile>('account:session');
        if (request !== generation) return;
        if (profile.role !== currentRole) {
          setSession(undefined);
          setChecking(true);
          connection.expectRole(profile.role);
          const database = await connection.read();
          if (request !== generation) return;
          currentRole = profile.role;
          setSession({ profile, connection, database });
        }
        setError('');
      } catch (failure) {
        if (request !== generation) return;
        currentRole = undefined;
        setSession(undefined);
        setError(atlasMessage(failure));
      } finally {
        if (request === generation) setChecking(false);
      }
    };
    const offline = () => {
      generation++;
      currentRole = undefined;
      setSession(undefined);
      setChecking(false);
      setError('Offline. Atlas changes and checkout are paused.');
    };
    const visible = () => { if (document.visibilityState === 'visible') void validate(); };
    void validate();
    const timer = window.setInterval(visible, 60_000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('offline', offline);
    const revalidate = () => {
      if (!currentRole) return;
      setSession(undefined);
      currentRole = undefined;
      void validate();
    };
    window.addEventListener('online', validate);
    window.addEventListener('pos-session-revalidate', revalidate);
    return () => {
      generation++;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', validate);
      window.removeEventListener('pos-session-revalidate', revalidate);
    };
  }, [user, retry]);

  const logout = async () => {
    if (!auth) return;
    setError('');
    setMessage('');
    try { await signOut(auth); navigate('/login', { replace: true }); }
    catch { setError('Could not sign out. Try again.'); }
  };

  if (session && session.profile.firebaseUid === user?.uid) {
    if (pathname === '/login') return <Navigate to={session.profile.role === 'cashier' ? '/pos' : '/'} replace/>;
    return <App key={session.profile.firebaseUid + session.profile.role} atlas={session.connection}
      initialDatabase={session.database} account={session.profile} onLogout={logout} accountError={error}/>;
  }
  if ((!auth || user === null) && pathname !== '/login') return <Navigate to="/login" replace/>;

  async function submit(reset: boolean) {
    if (!auth) return;
    if (!email.trim()) { setError('Enter your email address.'); return; }
    setBusy(true);
    setError('');
    setMessage('');
    try {
      auth.languageCode = preferences.language === 'en' ? 'en' : 'ta';
      if (reset) {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage('If the account can receive email, a password reset link will be sent.');
      } else {
        setChecking(true);
        await signInWithEmailAndPassword(auth, email.trim(), password);
        setPassword('');
        setShowPassword(false);
      }
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      if (!reset) setChecking(false);
      if (reset && code === 'auth/user-not-found') setMessage('If the account can receive email, a password reset link will be sent.');
      else setError(code === 'auth/user-disabled' && !reset ? 'This account is disabled. Contact the shop owner.'
        : code === 'auth/network-request-failed' || code === 'auth/too-many-requests' || reset
          ? 'Authentication is unavailable. Try again.' : 'The email or password is incorrect.');
    } finally { setBusy(false); }
  }

  return <main className="entry-page">
    <section className="entry-form">
      <div className="entry-brand-row">
        <StoreBrand settings={branding}/>
        <button type="button" className="secondary-button" aria-expanded={showPreferences}
          onClick={() => setShowPreferences(!showPreferences)}><Settings2 size={24}/>{t('Settings')}</button>
      </div>
      {showPreferences && <div className="entry-copy">
        <label>{t('Language')}<select value={preferences.language} onChange={(event) => update({ language: event.target.value as typeof preferences.language })}>
          <option value="en">English</option><option value="ta">தமிழ்</option><option value="dual">தமிழ் + English</option>
        </select></label>
        <label>{t('Display size')}<select value={preferences.displaySize} onChange={(event) => update({ displaySize: event.target.value as typeof preferences.displaySize })}>
          <option value="normal">{t('Normal')} (100%)</option><option value="large">{t('Large')} (115%)</option>
          <option value="extra-large">{t('Extra large')} (130%)</option>
        </select></label>
      </div>}
      <div className="entry-copy">
        <h1>{label('Sign in')}</h1>
        {!auth ? <p role="alert">{t('Firebase sign-in is not configured.')}</p>
          : checking ? <p role="status">{t('Checking your session…')}</p>
          : user ? <div className="admin-links">
            <button type="button" className="primary-button" onClick={() => setRetry((value) => value + 1)}>{label('Retry')}</button>
            <button type="button" className="secondary-button" onClick={() => void logout()}>{label('Sign out')}</button>
          </div> : <form onSubmit={(event) => { event.preventDefault(); void submit(false); }}>
            <label>{t('Email')}<input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)}/></label>
            <label>{t('Password')}<input required type={showPassword ? 'text' : 'password'} autoComplete="current-password"
              value={password} onChange={(event) => setPassword(event.target.value)}/></label>
            <button type="button" className="secondary-button" aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff size={24}/> : <Eye size={24}/>}
              {t(showPassword ? 'Hide password' : 'Show password')}
            </button>
            <button type="submit" className="primary-button" disabled={busy}><LogIn size={24}/>{label(busy ? 'Please wait…' : 'Sign in')}</button>
            <button type="button" className="secondary-button" disabled={busy} onClick={() => void submit(true)}>{label('Forgot password?')}</button>
          </form>}
        {error && <p role="alert" className="form-error">{t(error)}</p>}
        {message && <p role="status">{t(message)}</p>}
      </div>
    </section>
    <figure className="entry-photo"><BrandPhoto branding={branding.branding} defaultSrc={storefront}/><figcaption>{branding.shopName}</figcaption></figure>
  </main>;
}
