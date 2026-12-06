import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AUTH_ERROR_TEXT, useAuth } from '../lib/auth';
import { rememberAvatar } from '../lib/avatar';
import { Avatar, AvatarPicker } from '../components/Avatar';
import { GOOGLE_CLIENT_ID, GoogleButton } from '../components/GoogleButton';
import { Button, Page } from '../components/ui';

/** Host sign-in / sign-up (email or Google), and the signed-in profile. */
export default function SignIn() {
  const [params] = useSearchParams();
  const next = params.get('next') ?? '/';
  const navigate = useNavigate();
  const { signIn, signUp, googleSignIn, user, signOut } = useAuth();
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

  const google = async (idToken: string) => {
    setBusy(true);
    setError('');
    const err = await googleSignIn(idToken);
    setBusy(false);
    if (err) return setError(AUTH_ERROR_TEXT[err] ?? AUTH_ERROR_TEXT.bad_google);
    navigate(next, { replace: true });
  };

  const input = 'rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent';
  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      {user ? (
        <>
          <div className="flex items-center gap-4">
            <Avatar avatar={user.avatar} seed={user.id} size={64} />
            <div className="min-w-0">
              <h1 className="truncate text-[28px] font-extrabold tracking-tight">{user.name}</h1>
              <p className="truncate text-subtle">{user.email}{user.role === 'admin' ? ' · admin' : ''}{user.google ? ' · Google' : ''}</p>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => navigate(next)}>Continue</Button>
            {user.role === 'admin' && <Button variant="outline" onClick={() => navigate('/admin')}>Stats dashboard</Button>}
            <Button variant="outline" onClick={signOut}>Sign out</Button>
          </div>
          <Profile />
          <Link to="/account/delete" className="mt-8 inline-block text-sm font-semibold text-bad">Delete account</Link>
        </>
      ) : (
        <>
          <h1 className="text-[32px] font-extrabold tracking-tight">{mode === 'in' ? 'Sign in' : 'Create a host account'}</h1>
          <p className="mt-2 text-subtle">You only need an account to open a public room or keep a profile picture. Joining games never needs one.</p>
          {GOOGLE_CLIENT_ID && <div className="mt-6 grid gap-3">
            <GoogleButton text={mode === 'in' ? 'signin_with' : 'signup_with'} onToken={(t) => void google(t)} />
            <p className="text-center text-xs text-faint">
              Continuing with Google means you're 18+ and agree to the <Link to="/terms" className="font-semibold text-accent">terms</Link> and{' '}
              <Link to="/privacy" className="font-semibold text-accent">privacy policy</Link>.
            </p>
            <div className="flex items-center gap-3 text-sm text-faint"><span className="h-px flex-1 bg-line" />or use email<span className="h-px flex-1 bg-line" /></div>
          </div>}
          <form className={`${GOOGLE_CLIENT_ID ? 'mt-3' : 'mt-6'} grid gap-3`} onSubmit={(e) => { e.preventDefault(); if (!busy) void submit(); }}>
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

/** Profile picture and display name for the signed-in account. */
function Profile() {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [avatar, setAvatar] = useState(user?.avatar ?? 'a:fox');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  if (!user) return null;
  const changed = name.trim() !== user.name || avatar !== (user.avatar ?? 'a:fox');

  const save = async () => {
    setBusy(true);
    setMsg('');
    const err = await updateProfile({ name: name.trim(), avatar });
    setBusy(false);
    if (err) return setMsg(AUTH_ERROR_TEXT[err] ?? AUTH_ERROR_TEXT.offline);
    rememberAvatar(avatar);
    setMsg('Saved. New rooms you join will use this picture.');
  };

  return (
    <form className="mt-8 grid gap-4 rounded-3xl border border-line p-4" onSubmit={(e) => { e.preventDefault(); if (changed && !busy) void save(); }}>
      <h2 className="text-lg font-extrabold">Your profile</h2>
      <AvatarPicker value={avatar} onChange={setAvatar} label="Profile picture" />
      <label className="grid gap-1.5">
        <span className="text-sm font-semibold text-subtle">Display name</span>
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} autoComplete="nickname"
          className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
      </label>
      {msg && <p className="text-sm text-subtle">{msg}</p>}
      <Button type="submit" disabled={!changed || busy || !name.trim()}>{busy ? 'Saving…' : 'Save profile'}</Button>
    </form>
  );
}
