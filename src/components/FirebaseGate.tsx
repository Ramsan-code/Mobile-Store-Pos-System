import { pages } from '../../shared/employee-access.mjs';
import { accountHome, accountScope, type WorkspaceScope } from '../repositories/employeeAccess';
import type { FinancePerson } from '../../shared/finance-ledger.mjs';
import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from '@firebase/auth';
import type { User } from '@firebase/auth';
import { Eye, EyeOff, LogIn, Settings2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import App from '../App';
import StoreBrand from './StoreBrand';
import BrandPhoto from './BrandPhoto';
import FirebaseEmailVerification from './FirebaseEmailVerification';
import storefront from '../assets/shop/storefront.webp';
import seed from '../data/db.json';
import { usePreferences } from '../locales/Preferences';
import { atlasConnection, atlasMessage, AtlasRequestError } from '../repositories/atlasRepository';
import type { AtlasConnection, CounterWorkspace } from '../repositories/atlasRepository';
import { firebaseAuth } from '../repositories/firebaseAuth';
import type { AccountProfile } from '../repositories/firebaseAuth';
import type { ShopSettings } from '../types/database';

const auth = (() => {
  try { return firebaseAuth(); }
  catch { return undefined; }
})();
const branding = seed.settings as ShopSettings;
const sessionTimeoutMs = 18_000;

interface Session {
  profile: AccountProfile;
  connection: AtlasConnection;
  counter: CounterWorkspace;
  scope: WorkspaceScope;
  fingerprint: string;
  initialFinance?: FinancePerson[];
}

export default function FirebaseGate() {
  const { t, label, preferences, update } = usePreferences();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentPath = useRef(pathname);
  currentPath.current = pathname;
  const [user, setUser] = useState<User | null>();
  const [verified, setVerified] = useState(false);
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

  useEffect(() => auth && onAuthStateChanged(auth, (current) => {
    setUser(current);
    setVerified(current?.emailVerified === true);
    setSession(undefined);
    setChecking(current?.emailVerified === true);
  }), []);

  useEffect(() => {
    if (!user || !verified) return;
    let attempt: AbortController | undefined;
    let currentAccess: string | undefined;
    const getToken = () => {
      if (auth?.currentUser !== user) throw new AtlasRequestError('unauthorized');
      return user.getIdToken();
    };
    const connection = atlasConnection(getToken, user.uid);
    const validate = async () => {
      if (attempt) return;
      const request = new AbortController();
      attempt = request;
      const { signal } = request;
      setError('');
      if (!currentAccess) setChecking(true);
      const deadline = window.setTimeout(() => request.abort('timeout'), sessionTimeoutMs);
      try {
        const load = async () => {
          const profile = await connection.request<AccountProfile>('account:session', undefined, signal);
          signal.throwIfAborted();
          const fingerprint = JSON.stringify([profile.role, profile.permissionVersion, profile.permissions, profile.discountPolicy]);
          if (fingerprint === currentAccess) return;
          setSession(undefined);
          setChecking(true);
          connection.expectRole(profile.role,profile.permissionVersion);
          const path = currentPath.current === '/login' ? accountHome(profile,pages.filter(({id}) => id !== 'shop').map(({path}) => path)) : currentPath.current;
          const scope = accountScope(profile,path);
          const finance = scope === 'finance' ? await connection.financeSession(signal) : undefined;
          const counter = scope === 'counter' ? await connection.counter(signal) : {
            database: finance?.database ?? (scope === 'history' ? await connection.historySession(signal)
              : scope === 'full' ? await connection.read(signal)
              : await connection.scopedWorkspace(scope.slice('employee:'.length),signal)), saleCount:0,
          };
          return { profile, connection, counter, scope, fingerprint, initialFinance:finance?.parties };
        };
        const cancelled = new Promise<never>((_, reject) => {
          // The deadline also covers a Firebase token refresh that never resolves.
          signal.addEventListener('abort', () => reject(new AtlasRequestError('session_timeout')), { once: true });
        });
        const result = await Promise.race([load(), cancelled]);
        if (attempt !== request) return;
        if (result) {
          currentAccess = result.fingerprint;
          setSession(result);
        }
      } catch (failure) {
        if (attempt !== request) return;
        currentAccess = undefined;
        setSession(undefined);
        if (failure instanceof AtlasRequestError && failure.code === 'email_unverified') {
          setMessage('');
          setVerified(false);
        } else {
          const code = failure instanceof AtlasRequestError ? failure.code : 'unavailable';
          setError(signal.aborted ? 'Checking your POS session took too long. Select Retry to try again.'
            : code === 'unavailable' ? 'The POS session service is unavailable. Select Retry to try again.'
            : atlasMessage(failure));
        }
      } finally {
        window.clearTimeout(deadline);
        if (attempt === request) {
          attempt = undefined;
          setChecking(false);
        }
      }
    };
    const stopCheck = () => {
      const previous = attempt;
      attempt = undefined;
      previous?.abort();
    };
    const offline = () => {
      stopCheck();
      currentAccess = undefined;
      setSession(undefined);
      setChecking(false);
      setError('Offline. Atlas changes and checkout are paused.');
    };
    const visible = () => {
      if (currentAccess && document.visibilityState === 'visible') void validate();
    };
    void validate();
    const timer = window.setInterval(visible, 60_000);
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    window.addEventListener('pos-permissions-check', visible);
    window.addEventListener('offline', offline);
    const revalidate = () => {
      if (!currentAccess) return;
      stopCheck();
      setSession(undefined);
      currentAccess = undefined;
      void validate();
    };
    window.addEventListener('online', validate);
    window.addEventListener('pos-session-revalidate', revalidate);
    return () => {
      stopCheck();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('focus', visible);
      window.removeEventListener('pos-permissions-check', visible);
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', validate);
      window.removeEventListener('pos-session-revalidate', revalidate);
    };
  }, [user, verified, retry]);

  const completeVerification = (current: User) => {
    if (auth?.currentUser !== current) return;
    setError('');
    setMessage('Your email is verified.');
    setChecking(true);
    setVerified(true);
  };

  const logout = async () => {
    if (!auth) return;
    setError('');
    setMessage('');
    try { await signOut(auth); navigate('/login', { replace: true }); }
    catch { setError('Could not sign out. Try again.'); }
  };

  if (verified && session && session.profile.firebaseUid === user?.uid) {
    return <App key={session.profile.firebaseUid + session.fingerprint} atlas={session.connection}
      initialDatabase={session.counter.database} initialCounterSaleCount={session.counter.saleCount}
      initialScope={session.scope} initialFinance={session.initialFinance}
      account={session.profile} onLogout={logout} accountError={error}/>;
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
        {auth && user && !verified ? <FirebaseEmailVerification key={user.uid} auth={auth} user={user}
          onVerified={completeVerification} onLogout={logout}/> : <>
          <h1>{label('Sign in')}</h1>
          {!auth ? <p role="alert">{t('Firebase sign-in is not configured.')}</p> : user ? <>
            {checking && <p role="status">{label('Checking your session…')}</p>}
            <div className="admin-links">
              <button type="button" className="primary-button" disabled={checking}
                onClick={() => setRetry((value) => value + 1)}>{label('Retry')}</button>
              <button type="button" className="secondary-button" onClick={() => void logout()}>{label('Sign out')}</button>
            </div>
          </> : checking ? <p role="status">{label('Checking your session…')}</p>
            : <form onSubmit={(event) => { event.preventDefault(); void submit(false); }}>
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
        </>}
        {error && <p role="alert" className="form-error">{label(error)}</p>}
        {message && <p role="status">{label(message)}</p>}
      </div>
    </section>
    <figure className="entry-photo"><BrandPhoto branding={branding.branding} defaultSrc={storefront}/><figcaption>{branding.shopName}</figcaption></figure>
  </main>;
}
