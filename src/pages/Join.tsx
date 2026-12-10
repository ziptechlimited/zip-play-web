import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ROOM_CODE_LENGTH, defaultAvatar, normalizeCode } from '@shared/engine';
import { ERROR_TEXT, SERVER_URL, rememberName, savedName, savedSeatFor, useRoom } from '../lib/room';
import { initialAvatar, presetOnly, rememberAvatar } from '../lib/avatar';
import { useAuth } from '../lib/auth';
import { AvatarPicker } from '../components/Avatar';
import { Button, Page } from '../components/ui';

/** Join a room with a code (typed, or from a QR link /join/ABCD). */
export default function Join() {
  const params = useParams();
  const navigate = useNavigate();
  const { join, resume } = useRoom();
  const [code, setCode] = useState(normalizeCode(params.code ?? ''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [roomInfo, setRoomInfo] = useState<{ exists: boolean; players?: number; isPublic?: boolean } | null>(null);
  const { user, token } = useAuth();
  const cancelled = useRef(false);
  useEffect(() => () => void (cancelled.current = true), []);
  const [name, setName] = useState(() => savedName() || user?.name || '');
  const [avatar, setAvatar] = useState(() => initialAvatar(user?.avatar));
  // Public rooms never show photos: use a preset in their place.
  const fallback = useMemo(() => defaultAvatar(name || 'guest'), [name]);
  const isPublic = !!roomInfo?.isPublic;
  const sent = isPublic ? presetOnly(avatar, fallback) : avatar;

  useEffect(() => {
    setRoomInfo(null);
    if (code.length !== ROOM_CODE_LENGTH) return;
    const ctrl = new AbortController();
    fetch(`${SERVER_URL}/rooms/${code}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then(setRoomInfo, () => {});
    return () => ctrl.abort();
  }, [code]);

  // Opened the invite link again? This device already has a seat here: go straight back to it.
  useEffect(() => {
    const code0 = normalizeCode(params.code ?? '');
    if (code0.length !== ROOM_CODE_LENGTH || !savedSeatFor(code0)) return;
    setBusy(true);
    void resume(code0).then((res) => {
      if (cancelled.current) return;
      setBusy(false);
      if (res?.ok) navigate(`/room/${code0}`, { replace: true });
    });
    // Only on arrival.
  }, []);

  const submit = async () => {
    setBusy(true);
    setError('');
    let res = await join(code, name.trim(), sent, token);
    // Their old connection hasn't timed out yet: keep trying for a little while.
    for (let i = 0; i < 8 && !res.ok && res.error === 'seat_busy' && !cancelled.current; i++) {
      setError(ERROR_TEXT.seat_busy);
      await new Promise((r) => setTimeout(r, 3000));
      res = await join(code, name.trim(), sent, token);
    }
    if (cancelled.current) return;
    setBusy(false);
    if (!res.ok) return setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
    rememberName(name.trim());
    rememberAvatar(avatar);
    navigate(`/room/${res.code}`, { replace: true });
  };

  const ready = code.length === ROOM_CODE_LENGTH && name.trim().length > 0 && roomInfo?.exists !== false;
  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate('/')} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Join a game</h1>
      <p className="mt-2 text-subtle">Enter the code on the host's screen.</p>
      <form className="mt-6 grid gap-4" onSubmit={(e) => { e.preventDefault(); if (ready && !busy) void submit(); }}>
        <label className="grid min-w-0 gap-1.5">
          <span className="text-sm font-semibold text-subtle">Room code</span>
          <input
            value={code}
            onChange={(e) => setCode(normalizeCode(e.target.value))}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            placeholder="ABCD"
            className="w-full min-w-0 rounded-2xl bg-elevated px-4 py-4 text-center text-4xl font-black tracking-[0.4em] text-ink placeholder:text-faint focus:outline-2 focus:outline-accent"
          />
          {roomInfo?.exists === false && <span className="text-sm text-warn">{ERROR_TEXT.not_found}</span>}
          {roomInfo?.exists && <span className="text-sm text-good">Room found · {roomInfo.players} in the room</span>}
        </label>
        <label className="grid min-w-0 gap-1.5">
          <span className="text-sm font-semibold text-subtle">Your name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={20}
            autoComplete="nickname"
            placeholder="What should we call you?"
            className="w-full min-w-0 rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent"
          />
        </label>
        <AvatarPicker value={isPublic ? sent : avatar} onChange={setAvatar} presetsOnly={isPublic} />
        {error && <p className="text-warn">{error}</p>}
        <Button type="submit" disabled={!ready || busy}>{busy ? 'Joining…' : 'Join'}</Button>
      </form>
    </Page>
  );
}
