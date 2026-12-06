import { useState } from 'react';
import { Copy, Crown, Share2, UserX } from 'lucide-react';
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
};

export default function Lobby({ view }: { view: RoomView }) {
  const { send } = useRoom();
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
            <span className="flex-1 font-semibold">{p.name}{p.id === view.me.id ? ' (you)' : ''}</span>
            {p.isHost && <Crown size={18} style={{ color }} aria-label="Host" />}
            {view.me.isHost && !p.isHost && (
              <>
                <button type="button" className="rounded-lg px-2 py-1 text-xs font-semibold text-subtle hover:bg-elevated" onClick={() => run('room:makeHost', { playerId: p.id })}>Make host</button>
                <button type="button" aria-label={`Remove ${p.name}`} className="rounded-lg p-1.5 text-subtle hover:bg-elevated hover:text-bad" onClick={() => run('room:kick', { playerId: p.id })}><UserX size={18} /></button>
              </>
            )}
          </div>
        ))}
      </div>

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
          {selected && ROUNDS_LABEL[selected.id] && (
            <div className="mt-4 rounded-2xl bg-surface px-4 py-2">
              <Stepper label={ROUNDS_LABEL[selected.id]} value={rounds} min={3} max={30} onChange={setRounds} />
            </div>
          )}
          {error && <p className="mt-3 text-warn">{error}</p>}
          <Button className="mt-5 w-full" disabled={!selected || view.players.length < min}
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
