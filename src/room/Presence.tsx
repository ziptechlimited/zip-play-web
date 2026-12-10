// Who's in this round, who's watching, and who's offline: the banners above a game.
import { Eye, UserPlus, WifiOff } from 'lucide-react';
import type { RoomView } from '@shared/engine';
import { findGame } from '../lib/content';
import { useRoom } from '../lib/room';

/** Games played as one match: newcomers come in at the rematch, not the next round. */
const MATCH_GAMES = ['ludo', 'chess', 'shapes', 'joker', 'line-of-five', 'mafia'];

/** "You're watching" for late joiners and players who aren't seated this match. */
export function WatchingBanner({ view }: { view: RoomView }) {
  if (view.mode !== 'game' || view.me.inRound !== false) return null;
  const me = view.players.find((p) => p.id === view.me.id);
  const text = me?.watching
    ? "You're watching. The host will let you in."
    : view.gameId === 'two-truths'
      ? "You're watching this game. You'll play in the next one."
      : MATCH_GAMES.includes(view.gameId ?? '')
        ? "You're watching. You'll join when the host starts a rematch."
        : "You're watching. You'll play from the next round.";
  return (
    <div className="mb-4 flex items-center gap-3 rounded-2xl bg-accent/15 px-4 py-3 font-semibold">
      <Eye size={18} className="shrink-0 text-accent" />
      <span>{text}</span>
    </div>
  );
}

/** Host: late joiners waiting to be let in. */
export function LateJoiners({ view }: { view: RoomView }) {
  const { send } = useRoom();
  const waiting = view.players.filter((p) => p.watching);
  if (!view.me.isHost || waiting.length === 0) return null;
  return (
    <div className="mb-4 grid gap-2 rounded-2xl bg-surface p-3">
      {waiting.map((p) => (
        <div key={p.id} className="flex items-center gap-3">
          <UserPlus size={18} className="shrink-0 text-subtle" />
          <span className="min-w-0 flex-1 truncate"><b>{p.name}</b> joined and is watching</span>
          <button type="button" onClick={() => void send('room:admit', { playerId: p.id })}
            className="rounded-xl bg-accent px-3 py-1.5 text-sm font-extrabold text-on-accent">Let in</button>
        </div>
      ))}
    </div>
  );
}

/**
 * Players who've been offline a while. Party games stop waiting for them on
 * their own; in board and card games the host can hand their turns to the computer.
 */
export function OfflinePlayers({ view }: { view: RoomView }) {
  const { send } = useRoom();
  if (view.mode !== 'game') return null;
  const away = view.players.filter((p) => p.away && !p.watching);
  if (away.length === 0) return null;
  const table = !!findGame(view.gameId ?? '')?.config?.table;
  return (
    <div className="mb-4 grid gap-2 rounded-2xl bg-warn/15 px-4 py-3 text-warn">
      {away.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <WifiOff size={18} className="shrink-0" />
          <span className="min-w-0 flex-1">
            <b>{p.name}</b> is offline.{' '}
            {p.standIn ? 'The computer is playing for them until they’re back.' : table ? 'Their turns wait for them.' : 'The game won’t wait for them.'}
          </span>
          {view.me.isHost && table && (
            <span className="flex gap-2">
              <button type="button" onClick={() => void send('room:standIn', { playerId: p.id, on: !p.standIn })}
                className="rounded-xl bg-warn px-3 py-1.5 text-sm font-extrabold text-bg">{p.standIn ? 'Stop computer' : 'Let computer play'}</button>
              <button type="button" onClick={() => void send('room:kick', { playerId: p.id })}
                className="rounded-xl border border-warn/50 px-3 py-1.5 text-sm font-bold">Remove</button>
            </span>
          )}
        </div>
      ))}
    </div>
  );
}
