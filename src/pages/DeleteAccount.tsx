import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AUTH_ERROR_TEXT, useAuth } from '../lib/auth';
import { Button, Page } from '../components/ui';
import { CONTACT_EMAIL } from './Legal';
import { GoogleButton } from '../components/GoogleButton';

/**
 * Deleting a host account. Google Play links here as the app's web page for
 * account deletion, so it must work for people who only ever used the app.
 */
export default function DeleteAccount() {
  const navigate = useNavigate();
  const { user, deleteAccount } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (proof: { password: string } | { googleIdToken: string }) => {
    setBusy(true);
    setError('');
    const err = await deleteAccount(proof);
    setBusy(false);
    if (err) {
      const wrong = 'password' in proof ? "That password isn't right." : 'Sign in with the same Google account to confirm.';
      return setError(err === 'bad_credentials' ? wrong : AUTH_ERROR_TEXT[err] ?? AUTH_ERROR_TEXT.offline);
    }
    setDone(true);
  };

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Delete your ZipPlay account</h1>

      {done ? (
        <>
          <p className="mt-3 text-lg">Your account has been deleted.</p>
          <p className="mt-2 text-subtle">Your email, name, password and profile photo are gone from our servers. You can still join and play games without an account.</p>
          <Button className="mt-6" onClick={() => navigate('/')}>Back to ZipPlay</Button>
        </>
      ) : (
        <>
          <p className="mt-3 text-subtle">
            A host account is used to open public rooms and keep your profile picture. Deleting it removes your email address, name,
            password, profile photo and Google sign-in link from ZipPlay straight away, and can't be undone.
          </p>
          <p className="mt-2 text-subtle">
            Play counts and 👍/👎 ratings are anonymous and were never linked to your account, so they stay in the totals.
            See the <Link to="/privacy" className="font-semibold text-accent">privacy policy</Link> for details.
          </p>

          {user ? (
            <div className="mt-6 grid gap-3">
              <p>Signed in as <strong>{user.email}</strong>. {user.hasPassword ? 'Enter your password to confirm.' : 'Sign in with Google again to confirm.'}</p>
              {user.hasPassword && (
                <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!busy && password) void submit({ password }); }}>
                  <input aria-label="Password" type="password" placeholder="Password" value={password} autoComplete="current-password"
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
                  <Button type="submit" variant="bad" disabled={busy || !password}>{busy ? 'Deleting…' : 'Delete my account'}</Button>
                </form>
              )}
              {user.google && (
                <>
                  {user.hasPassword && <p className="text-center text-sm text-subtle">or confirm with Google</p>}
                  <GoogleButton text="continue_with" onToken={(googleIdToken) => void submit({ googleIdToken })} />
                  {busy && !user.hasPassword && <p className="text-center text-subtle">Deleting…</p>}
                </>
              )}
              {error && <p className="text-warn">{error}</p>}
            </div>
          ) : (
            <div className="mt-6 grid gap-3">
              <Button onClick={() => navigate('/signin?next=/account/delete')}>Sign in to delete your account</Button>
              <p className="text-sm text-subtle">
                Can't sign in? Email <a className="font-semibold text-accent" href={`mailto:${CONTACT_EMAIL}?subject=Delete%20my%20ZipPlay%20account`}>{CONTACT_EMAIL}</a> from
                the address you signed up with, and we'll delete the account within 7 days.
              </p>
            </div>
          )}
        </>
      )}
    </Page>
  );
}
