import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AUTH_ERROR_TEXT, useAuth } from '../lib/auth';
import { Button, Page } from '../components/ui';

/** Host sign-in / sign-up. Only needed to open public rooms (and for admins). */
export default function SignIn() {
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/';
  const navigate = useNavigate();
  const { signIn, signUp, user, signOut } = useAuth();
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError('');
    const err = mode === 'in' ? await signIn(email, password) : await signUp(email, password, name.trim());
    setBusy(false);
    if (err) return setError(AUTH_ERROR_TEXT[err] ?? AUTH_ERROR_TEXT.bad_credentials);
    navigate(next, { replace: true });
  };

  const input = 'rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent';
  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      {user ? (
        <>
          <h1 className="text-[32px] font-extrabold tracking-tight">Signed in</h1>
          <p className="mt-2 text-subtle">{user.name} · {user.email}{user.role === 'admin' ? ' · admin' : ''}</p>
          <div className="mt-6 flex gap-3">
            <Button onClick={() => navigate(next)}>Continue</Button>
            {user.role === 'admin' && <Button variant="outline" onClick={() => navigate('/admin')}>Stats dashboard</Button>}
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </div>
          <Link to="/account/delete" className="mt-8 inline-block text-sm font-semibold text-bad">Delete account</Link>
        </>
      ) : (
        <>
          <h1 className="text-[32px] font-extrabold tracking-tight">{mode === 'in' ? 'Sign in' : 'Create a host account'}</h1>
          <p className="mt-2 text-subtle">You only need an account to open a public room. Joining games never needs one.</p>
          <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (!busy) void submit(); }}>
            {mode === 'up' && (
              <input aria-label="Your name" placeholder="Your name" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} className={input} autoComplete="nickname" />
            )}
            <input aria-label="Email" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} autoComplete="email" />
            <input aria-label="Password" type="password" placeholder={mode === 'up' ? 'Password (8+ characters)' : 'Password'} value={password}
              onChange={(e) => setPassword(e.target.value)} className={input} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} />
            {error && <p className="text-warn">{error}</p>}
            {mode === 'up' && (
              <p className="text-sm text-subtle">
                By creating an account you confirm you're 18 or older and agree to the{' '}
                <Link to="/terms" className="font-semibold text-accent">terms and community rules</Link> and{' '}
                <Link to="/privacy" className="font-semibold text-accent">privacy policy</Link>.
              </p>
            )}
            <Button type="submit" disabled={busy || !email || !password || (mode === 'up' && !name.trim())}>
              {busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}
            </Button>
          </form>
          <button type="button" className="mt-4 font-semibold text-accent" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setError(''); }}>
            {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
          </button>
        </>
      )}
    </Page>
  );
}
