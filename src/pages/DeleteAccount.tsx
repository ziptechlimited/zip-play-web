import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AUTH_ERROR_TEXT, useAuth } from '../lib/auth';
import { Button, Page } from '../components/ui';
import { CONTACT_EMAIL } from './Legal';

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

  const submit = async () => {
    setBusy(true);
    setError('');
    const err = await deleteAccount(password);
    setBusy(false);
    if (err) return setError(err === 'bad_credentials' ? "That password isn't right." : AUTH_ERROR_TEXT[err] ?? AUTH_ERROR_TEXT.offline);
    setDone(true);
  };

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Delete your ZipPlay account</h1>

      {done ? (
        <>
          <p className="mt-3 text-lg">Your account has been deleted.</p>
          <p className="mt-2 text-subtle">Your email, name and password are gone from our servers. You can still join and play games without an account.</p>
          <Button className="mt-6" onClick={() => navigate('/')}>Back to ZipPlay</Button>
        </>
      ) : (
        <>
          <p className="mt-3 text-subtle">
            A host account is only used to open public rooms. Deleting it removes your email address, name and password from ZipPlay
            straight away, and can't be undone.
          </p>
          <p className="mt-2 text-subtle">
            Play counts and 👍/👎 ratings are anonymous and were never linked to your account, so they stay in the totals.
            See the <Link to="/privacy" className="font-semibold text-accent">privacy policy</Link> for details.
          </p>

          {user ? (
            <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!busy && password) void submit(); }}>
              <p>Signed in as <strong>{user.email}</strong>. Enter your password to confirm.</p>
              <input aria-label="Password" type="password" placeholder="Password" value={password} autoComplete="current-password"
                onChange={(e) => setPassword(e.target.value)}
                className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
              {error && <p className="text-warn">{error}</p>}
              <Button type="submit" variant="bad" disabled={busy || !password}>{busy ? 'Deleting…' : 'Delete my account'}</Button>
            </form>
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
