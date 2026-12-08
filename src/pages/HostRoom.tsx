import { useMemo, useState } from 'react';
import { Bot, Globe, Smartphone, Users } from 'lucide-react';
import { ArrowLeft } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { defaultAvatar, gameName } from '@shared/engine';
import { findGame } from '../lib/content';
import { ERROR_TEXT, rememberName, savedName, useRoom } from '../lib/room';
import { useSession } from '../lib/session';
import { useAuth } from '../lib/auth';
import { initialAvatar, presetOnly, rememberAvatar } from '../lib/avatar';
import { AvatarPicker } from '../components/Avatar';
import { Button, Page } from '../components/ui';

/** Create a room for an everyone-joins game. */
export default function HostRoom() {
  const { gameId = '' } = useParams();
  const { session } = useSession();
  const { create } = useRoom();
  const navigate = useNavigate();

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [isPublic, setPublic] = useState(false);
  /** Board and card games: online with friends, pass and play here, or against the computer. */
  const [mode, setMode] = useState<'online' | 'pass' | 'computer'>('online');
  const [other, setOther] = useState('');
  const { addSeat } = useRoom();
  const { user, token } = useAuth();
  const [name, setName] = useState(() => savedName() || user?.name || '');
  const [avatar, setAvatar] = useState(() => initialAvatar(user?.avatar));
  const fallback = useMemo(() => defaultAvatar(name || 'host'), [name]);
  const sent = isPublic ? presetOnly(avatar, fallback) : avatar;
  const game = findGame(gameId);
  if (!session) return <Navigate to="/" replace />;
  if (!game) return <Navigate to="/games" replace />;

  const table = game?.config?.table === true;
  const online = !table || mode === 'online';
  const submit = async () => {
    setBusy(true);
    const pub = online && isPublic;
    if (pub && !user) return navigate(`/signin?next=/host/${gameId}`);
    const res = await create({ name: name.trim(), avatar: sent, group: session.group, tier: session.tier, gameId, public: pub, auth: pub ? token : null });
    if (res.ok && table && mode === 'computer') await addSeat('bot');
    if (res.ok && table && mode === 'pass') {
      const added = await addSeat('local', other.trim());
      if (!added.ok) setError(ERROR_TEXT[added.error] ?? ERROR_TEXT.bad_request);
    }
    setBusy(false);
    if (!res.ok) return setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
    rememberName(name.trim());
    rememberAvatar(avatar);
    navigate(`/room/${res.code}`, { replace: true });
  };

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate('/games')} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Host {gameName(game, session.group)}</h1>
      <p className="mt-2 text-subtle">We'll make a room. Everyone joins on their own phone with the code or QR.</p>
      <form className="mt-6 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (name.trim() && !busy) void submit(); }}>
        <label className="grid gap-1.5">
          <span className="text-sm font-semibold text-subtle">Your name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="Host name"
            className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
        </label>
        <AvatarPicker value={isPublic ? sent : avatar} onChange={setAvatar} presetsOnly={isPublic} />
        {table && (
          <div role="radiogroup" aria-label="How do you want to play?" className="grid gap-2">
            <span className="text-sm font-semibold text-subtle">How do you want to play?</span>
            {([
              ['online', Users, 'With friends online', 'Everyone joins on their own phone with the code.'],
              ['pass', Smartphone, 'Pass and play', 'Share this device and take turns.'],
              ['computer', Bot, 'Against the computer', 'Play now on your own. Add more computer players in the room.'],
            ] as const).map(([id, Icon, title, hint]) => (
              <button key={id} type="button" role="radio" aria-checked={mode === id} onClick={() => setMode(id)}
                className={`flex items-center gap-3 rounded-2xl border-2 p-3 text-left ${mode === id ? 'border-accent bg-accent/10' : 'border-line bg-surface'}`}>
                <Icon size={22} className={mode === id ? 'text-accent' : 'text-subtle'} />
                <span><span className="block font-bold">{title}</span><span className="text-sm text-subtle">{hint}</span></span>
              </button>
            ))}
            {mode === 'pass' && (
              <input value={other} onChange={(e) => setOther(e.target.value)} maxLength={20} placeholder="Other player's name" aria-label="Other player's name"
                className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
            )}
          </div>
        )}
        {online && <label className="flex items-start gap-3 rounded-2xl bg-surface p-4">
          <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={isPublic} onChange={(e) => setPublic(e.target.checked)} />
          <span>
            <span className="flex items-center gap-2 font-bold"><Globe size={18} /> Public room</span>
            <span className="text-sm text-subtle">
              Listed so anyone can find and join. Clean content only, and players can report each other.
              {isPublic && !user && ' You\'ll be asked to sign in first.'}
            </span>
          </span>
        </label>}
        {error && <p className="text-warn">{error}</p>}
        <Button type="submit" disabled={!name.trim() || busy || (table && mode === 'pass' && !other.trim())}>
          {busy ? 'Creating…' : online && isPublic && !user ? 'Sign in to continue' : table && mode !== 'online' ? 'Start' : 'Create room'}
        </Button>
      </form>
    </Page>
  );
}
