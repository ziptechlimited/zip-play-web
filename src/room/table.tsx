// Pieces shared by the board and card games (Ludo, Chess, Shapes, Joker, Line of Five).
import { useState, type ReactNode } from 'react';
import { Bot, RotateCcw, Smartphone } from 'lucide-react';
import type { RoomView } from '@shared/engine';
import { avatarOf, nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { HostBar } from './common';

/** "You", or the player's name. */
export const who = (view: RoomView, id: string | null | undefined) => (id === view.me.id ? 'You' : nameOf(view, id));

/** Row of seats: avatars, whose turn it is (glowing), and a badge per seat (cards left, colour…). */
export function Seats({ view, ids, turn, badge, ring }: {
  view: RoomView; ids: string[]; turn: string | null; badge?: (id: string) => ReactNode; ring?: (id: string) => string | undefined;
}) {
  return (
    <div className="flex items-start justify-center gap-2 overflow-x-auto pb-1" aria-label="Players">
      {ids.map((id) => {
        const p = view.players.find((x) => x.id === id);
        const active = id === turn;
        return (
          <div key={id} className={`flex w-16 shrink-0 flex-col items-center gap-1 transition ${active ? '' : 'opacity-60'}`}>
            <span className="relative">
              <span className={`block rounded-full ${active ? 'animate-glow' : ''}`} style={{ boxShadow: `0 0 0 3px ${ring?.(id) ?? (active ? 'var(--color-accent)' : 'transparent')}` }}>
                <Avatar avatar={avatarOf(view, id)} seed={id} size={42} />
              </span>
              {p?.bot && <span className="absolute -left-1 -top-1 rounded-full bg-elevated p-0.5 text-subtle" title="Computer"><Bot size={12} /></span>}
              {p?.owner && <span className="absolute -left-1 -top-1 rounded-full bg-elevated p-0.5 text-subtle" title="Pass and play"><Smartphone size={12} /></span>}
              {badge && <span className="absolute -bottom-1 -right-2">{badge(id)}</span>}
            </span>
            <span className={`w-full truncate text-center text-[11px] ${active ? 'font-extrabold text-ink' : 'font-semibold'}`}>{who(view, id)}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Small round count bubble for the seat badge. */
export const CountBubble = ({ n, color = 'var(--color-elevated)' }: { n: number | string; color?: string }) => (
  <span className="inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-black text-ink ring-2 ring-bg" style={{ background: color }}>{n}</span>
);

/** Whose turn it is, in words. */
export function TurnLine({ view, turn, mine = 'Your turn!', doing = 'playing' }: { view: RoomView; turn: string | null; mine?: string; doing?: string }) {
  if (!turn) return null;
  const bot = view.players.find((p) => p.id === turn)?.bot;
  const text = turn === view.me.id ? mine : bot ? `${nameOf(view, turn)} is thinking…` : `${nameOf(view, turn)} is ${doing}…`;
  return <p key={turn} className={`text-center font-bold animate-pop-in ${turn === view.me.id ? 'text-accent' : 'text-subtle'}`}>{text}</p>;
}

/** Winner banner plus a "Play again" button for the host. */
export function GameOver({ view, title, emoji = '🏆', children }: { view: RoomView; title: string; emoji?: string; children?: ReactNode }) {
  const { act } = useRoom();
  return (
    <>
      <div className="mt-4 flex flex-col items-center rounded-3xl bg-surface p-5 text-center animate-pop-in">
        <div className="text-5xl animate-wiggle">{emoji}</div>
        <div className="mt-2 text-2xl font-extrabold">{title}</div>
        {children}
      </div>
      <HostBar view={view}>
        <Button onClick={() => act({ type: 'rematch' })}><span className="inline-flex items-center gap-2"><RotateCcw size={18} /> Play again</span></Button>
      </HostBar>
    </>
  );
}

/**
 * Pass and play with secret hands: when the turn moves to another person on
 * this device, cover the screen until they say they're holding the phone.
 */
export function useHandoff(view: RoomView, secret: boolean): { cover: ReactNode } {
  const acting = view.seats ? view.me.id : null;
  // Start from the device owner: if someone else plays first, they get the cover too.
  const [shown, setShown] = useState<string | null>(view.seats?.controller ?? null);
  if (!secret || !view.seats || !acting || acting === shown) return { cover: null };
  return {
    cover: (
      <div className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-bg p-6 text-center animate-fade-in" role="dialog" aria-modal="true">
        <Smartphone size={40} className="text-subtle animate-wiggle" />
        <Avatar avatar={view.me.avatar} seed={view.me.id} size={96} />
        <div className="text-3xl font-extrabold">Pass to {view.me.name}</div>
        <p className="max-w-xs text-subtle">Everyone else, look away. {view.me.name}, tap when you're holding the phone.</p>
        <Button className="mt-2 min-w-56" onClick={() => setShown(acting)}>I'm {view.me.name}: show my cards</Button>
      </div>
    ),
  };
}
