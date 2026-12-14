import { useEffect, useRef, useState } from 'react';
import { sendEmailVerification } from '@firebase/auth';
import type { Auth, User } from '@firebase/auth';
import { usePreferences } from '../locales/Preferences';

const cooldownMs = 60_000;

export default function FirebaseEmailVerification({ auth, user, onVerified, onLogout }: {
  auth: Auth;
  user: User;
  onVerified: (user: User) => void;
  onLogout: () => Promise<void>;
}) {
  const { label, preferences } = usePreferences();
  const storageKey = 'pos-verification-resend:' + user.uid;
  const [resendAt, setResendAt] = useState(() => {
    try { return Number(sessionStorage.getItem(storageKey)) || 0; }
    catch { return 0; }
  });
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const seconds = Math.max(0, Math.ceil((resendAt - now) / 1000));

  useEffect(() => { heading.current?.focus(); }, []);
  useEffect(() => {
    if (!seconds) return;
    const timer = window.setTimeout(() => setNow(Date.now()), 1000);
    return () => window.clearTimeout(timer);
  }, [now, seconds]);

  async function verify(action: 'send' | 'check') {
    if (auth.currentUser !== user || busy || (action === 'send' && Date.now() < resendAt)) return;
    setBusy(true);
    setError('');
    setMessage('');
    const startCooldown = () => {
      const time = Date.now();
      const deadline = time + cooldownMs;
      setNow(time);
      setResendAt(deadline);
      try { sessionStorage.setItem(storageKey, String(deadline)); }
      catch { /* The cooldown also works in memory. */ }
    };
    try {
      if (action === 'send') {
        auth.languageCode = preferences.language === 'en' ? 'en' : 'ta';
        await sendEmailVerification(user);
        startCooldown();
        setMessage('Firebase accepted the request. Check your inbox and spam folder for the verification link.');
      } else {
        await user.reload();
        if (!user.emailVerified) {
          setError('Your email is still unverified. Open the link in the verification email and try again.');
          return;
        }
        await user.getIdToken(true);
        onVerified(user);
      }
    } catch (failure) {
      const code = (failure as { code?: string }).code;
      if (code === 'auth/too-many-requests') {
        startCooldown();
        setError('Firebase is limiting verification requests. Wait before trying again.');
      } else if (code === 'auth/user-disabled') {
        setError('This account is disabled. Contact the shop owner.');
      } else if (code === 'auth/user-token-expired' || code === 'auth/requires-recent-login' || code === 'auth/invalid-user-token') {
        setError('Sign out and sign in again to continue verification.');
      } else if (code === 'auth/network-request-failed') {
        setError('Could not connect to Firebase. Check your internet connection and try again.');
      } else {
        setError(action === 'send' ? 'Could not send the verification email. Try again.'
          : 'Could not check your email verification. Try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <>
    <h1 ref={heading} tabIndex={-1}>{label('Verify your email')}</h1>
    <p className="verification-email"><bdi>{user.email}</bdi></p>
    <p>{label('Open the verification link sent to this address to continue to the POS.')}</p>
    <div className="verification-actions" aria-busy={busy}>
      <button type="button" className="primary-button" disabled={busy || seconds > 0}
        aria-describedby={seconds ? 'verification-cooldown' : undefined}
        onClick={() => void verify('send')}>{label(resendAt ? 'Resend Verification Email' : 'Send Verification Email')}</button>
      {!!seconds && <p id="verification-cooldown">{label('Resend available in {seconds} seconds.', { seconds })}</p>}
      <button type="button" className="secondary-button" disabled={busy}
        onClick={() => void verify('check')}>{label('I Have Verified My Email')}</button>
      <button type="button" className="secondary-button" onClick={() => void onLogout()}>{label('Sign out')}</button>
    </div>
    {error && <p role="alert" className="form-error">{label(error)}</p>}
    {message && <p role="status">{label(message)}</p>}
  </>;
}
