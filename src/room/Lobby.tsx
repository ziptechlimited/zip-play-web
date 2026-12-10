import { useState } from 'react';
import { Bot, Copy, Crown, Share2, Smartphone, UserPlus, UserX } from 'lucide-react';
import { CURRENT_PHASE, GROUP_POLICY, ROOM_GAMES, TIER_INFO, gameAllowed, gameName, type RoomView } from '@shared/engine';
import { bundle } from '../lib/content';
import { ERROR_TEXT, joinLink, useRoom } from '../lib/room';
import { gameIcon } from '../components/icons';
import { Button, IconBadge, Pill, SectionLabel, Stepper, Tile } from '../components/ui';
import { Qr } from '../components/Qr';
import { accentOf } from './common';
import { Avatar } from '../components/Avatar';

/** Games where the host picks how long to play. */
const ROUNDS_LABEL: Record<string, string> = {
  'most-likely-to': 'Prompts',
  trivia: 'Questions',
  'hot-takes': 'Hot takes',
  'guess-the-colleague': 'Questions',
  'funny-answers': 'Prompts',
};

export default function Lobby({ view }: { view: RoomView }) {
  const { send, addSeat } = useRoom();
  const [seatName, setSeatName] = useState('');
  const [error, setError] = useState('');
  const [typedClues, setTypedClues] = useState(false);
  const [rounds, setRounds] = useState(10);
  const [copied, setCopied] = useState(false);
  const color = accentOf(view);
  const session = { group: view.group, tier: view.tier, isPublic: false };
  const games = bundle.games.filter((g) => g.engine === 'room' && g.phase <= CURRENT_PHASE && gameAllowed(g, session));
  const selected = games.find((g) => g.id === view.gameId) ?? null;
  const min = selected ? ROOM_GAMES[selected.id]?.minPlayers ?? 2 : 2;
  const host = view.players.find((p) => p.isHost);
  const link = joinLink(view.code);
  // Table games (Ludo, Chess, cards…) take computer players and pass-and-play seats.
  const table = selected?.config?.table === true;
  const maxSeats = selected ? ROOM_GAMES[selected.id]?.maxPlayers : undefined;
  const seatsFull = maxSeats !== undefined && view.players.length >= maxSeats;
  const controller = view.seats?.controller ?? view.me.id;
  const extras = view.players.filter((p) => p.bot || p.owner);
  const nonTableWithExtras = !!selected && !table && extras.length > 0;
  const addLocal = async () => {
    setError('');
    const res = await addSeat('local', seatName.trim());
    if (!res.ok) return setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
    setSeatName('');
  };
  const addBot = async () => {
    setError('');
    const res = await addSeat('bot');
    if (!res.ok) setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
  };

  const run = async (event: string, payload?: object) => {
    setError('');
    const res = await send(event, payload);
    if (!res.ok) setError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
  };

  const canShare = typeof navigator.share === 'function';
  const share = async () => {
    try {
      if (canShare) await navigator.share({ title: 'Join my ZipPlay room', text: `Room code ${view.code}`, url: link });
      else {
        await navigator.clipboard.writeText(link);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }
    } catch {
      /* cancelled */
    }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Pill color={color}>{GROUP_POLICY[view.group].label}</Pill>
        <Pill color="#a79fc9">{TIER_INFO[view.tier].label}</Pill>
      </div>

      <div className="mt-5 flex flex-col items-center gap-4 rounded-3xl bg-surface p-5 text-center sm:flex-row sm:text-left">
        {view.me.isHost && <Qr text={link} size={168} />}
        <div className="flex-1">
          <div className="text-sm font-semibold text-subtle">Room code</div>
          <div className="text-5xl font-black tracking-[0.25em]" style={{ color }}>{view.code}</div>
          {view.me.isHost ? (
            <>
              <p className="mt-1 text-sm text-subtle">Scan the QR, or go to <b className="text-ink">{location.host}/join</b> and enter the code.</p>
              <button type="button" onClick={share} className="mt-3 inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold">
                {canShare ? <Share2 size={16} /> : <Copy size={16} />}{copied ? 'Link copied!' : 'Share invite link'}
              </button>
            </>
          ) : (
            <p className="mt-1 text-subtle">You're in! Waiting for {host?.name ?? 'the host'} to start.</p>
          )}
        </div>
      </div>

      <SectionLabel>In the room · {view.players.length}</SectionLabel>
      <div className="grid gap-2">
        {view.players.map((p) => (
          <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-2.5">
            <span className="relative">
              <Avatar avatar={p.avatar} seed={p.id} size={36} className={p.connected ? '' : 'opacity-50'} />
              <span className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${p.connected ? 'bg-good' : 'bg-faint'}`} title={p.connected ? 'Connected' : 'Away'} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{p.name}{p.id === controller ? ' (you)' : ''}</span>
              {p.bot && <span className="flex items-center gap-1 text-xs text-subtle"><Bot size={13} /> Computer player</span>}
              {p.owner && <span className="flex items-center gap-1 text-xs text-subtle"><Smartphone size={13} /> On {view.players.find((o) => o.id === p.owner)?.name ?? 'the host'}'s device</span>}
            </span>
            {p.isHost && <Crown size={18} style={{ color }} aria-label="Host" />}
            {view.me.isHost && !p.isHost && (
              <>
                {!p.bot && !p.owner && (
                  <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-subtle hover:bg-elevated" onClick={() => run('room:makeHost', { playerId: p.id })}>Make host</button>
                )}
                <button type="button" aria-label={`Remove ${p.name}`} className="rounded-lg p-1.5 text-subtle hover:bg-elevated hover:text-bad" onClick={() => run('room:kick', { playerId: p.id })}><UserX size={18} /></button>
              </>
            )}
          </div>
        ))}
      </div>

      {view.me.isHost && table && (
        <div className="mt-3 grid gap-2 rounded-2xl border border-dashed border-line p-3">
          <div className="text-sm text-subtle">
            {seatsFull ? `All ${maxSeats} seats are taken.` : 'Fill seats with computer players, or add people who will share this device.'}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="!min-h-11 flex-1 text-sm" disabled={seatsFull} onClick={() => void addBot()}>
              <span className="inline-flex items-center gap-2"><Bot size={18} /> Add computer</span>
            </Button>
          </div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (seatName.trim() && !seatsFull) void addLocal(); }}>
            <input value={seatName} onChange={(e) => setSeatName(e.target.value)} maxLength={20} placeholder="Name of someone playing on this device" aria-label="Pass-and-play player name"
              className="min-w-0 flex-1 rounded-xl bg-elevated px-3 py-2.5 text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
            <Button type="submit" variant="outline" className="!min-h-11 !px-3 text-sm" disabled={!seatName.trim() || seatsFull} aria-label="Add player on this device">
              <span className="inline-flex items-center gap-1.5"><UserPlus size={18} /> Add</span>
            </Button>
          </form>
        </div>
      )}

      {view.me.isHost ? (
        <>
          <SectionLabel>Pick a game</SectionLabel>
          <div className="grid gap-2.5">
            {games.map((g) => {
              const Icon = gameIcon(g.id);
              return (
                <Tile key={g.id} selected={g.id === view.gameId} onClick={() => run('room:select', { gameId: g.id })} className="!p-3.5">
                  <div className="flex items-center gap-3.5">
                    <IconBadge color={color}><Icon size={26} /></IconBadge>
                    <div className="flex-1">
                      <div className="font-bold">{gameName(g, view.group)}</div>
                      <div className="text-sm text-subtle">{g.tagline}</div>
                    </div>
                  </div>
                </Tile>
              );
            })}
          </div>
          {selected?.id === 'imposter' && (
            <label className="mt-4 flex items-start gap-3 rounded-2xl bg-surface p-4">
              <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={typedClues} onChange={(e) => setTypedClues(e.target.checked)} />
              <span><b>Type clues in the app</b><br /><span className="text-sm text-subtle">Turn on when people are playing from different places.</span></span>
            </label>
          )}
          <label className="mt-4 flex items-start gap-3 rounded-2xl bg-surface p-4">
            <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={view.lateJoin !== 'host'}
              onChange={(e) => run('room:setLateJoin', { mode: e.target.checked ? 'auto' : 'host' })} />
            <span><b>Let late joiners in automatically</b><br /><span className="text-sm text-subtle">People who join mid-game watch, then play from the next round. Turn off to let them in yourself.</span></span>
          </label>
          {selected && ROUNDS_LABEL[selected.id] && (
            <div className="mt-4 rounded-2xl bg-surface px-4 py-2">
              <Stepper label={ROUNDS_LABEL[selected.id]} value={rounds} min={3} max={30} onChange={setRounds} />
            </div>
          )}
          {nonTableWithExtras && (
            <p className="mt-3 text-sm text-warn">Computer and pass-and-play players can only play board and card games. Remove them to play {gameName(selected!, view.group)}.</p>
          )}
          {error && <p className="mt-3 text-warn">{error}</p>}
          <Button className="mt-5 w-full" disabled={!selected || view.players.length < min || nonTableWithExtras}
            onClick={() => selected && run('game:start', { gameId: selected.id, options: { typedClues, rounds } })}>
            {!selected ? 'Pick a game' : view.players.length < min ? `Need ${min - view.players.length} more player${min - view.players.length > 1 ? 's' : ''}` : `Start ${gameName(selected, view.group)}`}
          </Button>
        </>
      ) : (
        selected && (
          <>
            <SectionLabel>Up next: {gameName(selected, view.group)}</SectionLabel>
            <ol className="grid gap-2">
              {selected.howToPlay.map((s, i) => (
                <li key={i} className="flex gap-2 text-subtle"><span className="font-extrabold" style={{ color }}>{i + 1}.</span>{s}</li>
              ))}
            </ol>
          </>
        )
      )}
    </div>
  );
}
