import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { gameName } from '@shared/engine';
import { findGame } from '../lib/content';
import { ERROR_TEXT, rememberName, savedName, useRoom } from '../lib/room';
import { useSession } from '../lib/session';
import { Button, Page } from '../components/ui';

/** Create a room for an everyone-joins game. */
export default function HostRoom() {
  const { gameId = '' } = useParams();
  const { session } = useSession();
  const { create } = useRoom();
  const navigate = useNavigate();
  const [name, setName] = useState(savedName());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const game = findGame(gameId);
  if (!session) return <Navigate to="/" replace />;
  if (!game) return <Navigate to="/games" replace />;

  const submit = async () => {
    setBusy(true);
    const res = await create({ name: name.trim(), group: session.group, tier: session.tier, gameId });
    setBusy(false);
    if (!res.ok) return setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
    rememberName(name.trim());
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
        {error && <p className="text-warn">{error}</p>}
        <Button type="submit" disabled={!name.trim() || busy}>{busy ? 'Creating…' : 'Create room'}</Button>
      </form>
    </Page>
  );
}
