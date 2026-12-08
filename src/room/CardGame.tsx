// Shapes (match shape or number) and Joker (standard pack + jokers): one screen.
import { useState } from 'react';
import { cardNum, cardSuit, type RoomView, type SheddingView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { CountBubble, GameOver, Seats, TurnLine, useHandoff, who } from './table';

const SHAPE_COLOR = '#9f1239';
const SUIT_GLYPH: Record<string, string> = { spade: '♠', heart: '♥', diamond: '♦', club: '♣' };
const RED = new Set(['heart', 'diamond']);
const RANK: Record<number, string> = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' };
const SPECIAL: Record<string, Record<number, string>> = {
  shapes: { 1: 'Hold on', 2: 'Pick two', 5: 'Pick three', 8: 'Suspension', 14: 'General market', 20: 'Wild' },
  joker: { 1: 'Wild', 2: 'Pick two', 8: 'Skip' },
};

/** The picture of a shape, drawn in a 100×100 box. */
export function ShapeIcon({ suit, size = 40, color = SHAPE_COLOR }: { suit: string; size?: number; color?: string }) {
  const shape = {
    circle: <circle cx="50" cy="50" r="38" />,
    triangle: <polygon points="50,10 92,88 8,88" />,
    cross: <path d="M38 8h24v30h30v24H62v30H38V62H8V38h30z" />,
    square: <rect x="14" y="14" width="72" height="72" />,
    star: <polygon points="50,6 62,38 96,38 68,58 79,92 50,72 21,92 32,58 4,38 38,38" />,
    whot: <text x="50" y="66" textAnchor="middle" fontSize="44" fontWeight="900">W</text>,
  }[suit];
  return <svg viewBox="0 0 100 100" width={size} height={size} fill={color} aria-hidden>{shape}</svg>;
}

/** A face-up card. */
export function PlayingCard({ code, variant, size = 'md', dim = false, lift = false, onClick, label }: {
  code: string; variant: string; size?: 'sm' | 'md' | 'lg'; dim?: boolean; lift?: boolean; onClick?: () => void; label?: string;
}) {
  const suit = cardSuit(code);
  const num = cardNum(code);
  const w = size === 'lg' ? 112 : size === 'sm' ? 46 : 72;
  const h = Math.round(w * 1.42);
  const special = suit === 'joker' ? 'Wild' : SPECIAL[variant]?.[num];
  let face;
  if (variant === 'shapes') {
    face = suit === 'whot' ? (
      <div className="flex flex-col items-center"><span className="font-black" style={{ color: SHAPE_COLOR, fontSize: w * 0.34 }}>20</span><span className="font-black tracking-widest" style={{ color: SHAPE_COLOR, fontSize: w * 0.15 }}>WILD</span></div>
    ) : <ShapeIcon suit={suit} size={w * 0.5} />;
  } else if (suit === 'joker') {
    face = <div className="flex flex-col items-center"><span style={{ fontSize: w * 0.42 }}>🃏</span><span className="font-black tracking-widest text-violet-700" style={{ fontSize: w * 0.13 }}>JOKER</span></div>;
  } else {
    face = <span style={{ color: RED.has(suit) ? '#dc2626' : '#111827', fontSize: w * 0.5 }}>{SUIT_GLYPH[suit]}</span>;
  }
  const corner = variant === 'shapes' ? String(num) : suit === 'joker' ? '★' : `${RANK[num] ?? num}`;
  const cornerColor = variant === 'shapes' ? SHAPE_COLOR : suit === 'joker' ? '#6d28d9' : RED.has(suit) ? '#dc2626' : '#111827';
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} aria-label={label ?? `${variant === 'shapes' ? `${suit} ${num}` : suit === 'joker' ? 'Joker' : `${RANK[num] ?? num} of ${suit}s`}${special ? ` (${special})` : ''}`}
      className={`relative flex shrink-0 select-none items-center justify-center rounded-xl border border-zinc-300 bg-white shadow-md transition duration-200 ${lift ? '-translate-y-3 shadow-xl ring-2 ring-accent' : ''} ${dim ? 'brightness-[0.55] saturate-50' : ''} ${onClick ? 'cursor-pointer hover:-translate-y-4' : ''}`}
      style={{ width: w, height: h }}>
      <span className="absolute left-1.5 top-1 font-black leading-none" style={{ color: cornerColor, fontSize: Math.max(11, w * 0.2) }}>
        {corner}{variant === 'joker' && suit !== 'joker' && <span className="block text-center" style={{ fontSize: Math.max(10, w * 0.16) }}>{SUIT_GLYPH[suit]}</span>}
      </span>
      <span className="absolute bottom-1 right-1.5 rotate-180 font-black leading-none" style={{ color: cornerColor, fontSize: Math.max(11, w * 0.2) }}>{corner}</span>
      {face}
      {special && size !== 'sm' && <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-900/80 px-1.5 text-[9px] font-bold uppercase tracking-wide text-white">{special}</span>}
    </Tag>
  );
}

export function CardBack({ size = 'md', label }: { size?: 'sm' | 'md'; label?: string }) {
  const w = size === 'sm' ? 46 : 72;
  return (
    <div className="flex shrink-0 items-center justify-center rounded-xl border-2 border-white/80 shadow-md" aria-label={label}
      style={{ width: w, height: Math.round(w * 1.42), background: 'repeating-linear-gradient(45deg, #7c3aed, #7c3aed 6px, #6d28d9 6px, #6d28d9 12px)' }}>
      <span className="rounded-full bg-white/90 px-1.5 py-0.5 text-[10px] font-black text-violet-700">ZIP</span>
    </div>
  );
}

const suitLabel = (variant: string, s: string) => (variant === 'shapes' ? s[0].toUpperCase() + s.slice(1) : `${s[0].toUpperCase()}${s.slice(1)}s`);

export default function CardGame({ view }: { view: RoomView }) {
  const g = view.game as SheddingView;
  const { act } = useRoom();
  const me = view.me.id;
  const [calling, setCalling] = useState<string | null>(null);
  const { cover } = useHandoff(view, true);
  const myTurn = g.turn === me && g.phase === 'play';
  const variant = g.variant;

  const play = (card: string) => {
    const wild = variant === 'shapes' ? cardSuit(card) === 'whot' : cardSuit(card) === 'joker' || cardNum(card) === 1;
    if (wild) return setCalling(card);
    void act({ type: 'play', card });
  };

  const last = g.last;
  const news = !last ? null
    : last.type === 'market' ? `🛒 General market! Everyone picks one.`
    : last.type === 'skip' ? `⏭️ ${who(view, last.by)} ${variant === 'shapes' ? 'suspended' : 'skipped'} the next player`
    : last.type === 'pick' ? `😩 ${who(view, last.by)} picked ${last.count}`
    : last.type === 'draw' ? `${who(view, last.by)} went to market`
    : null;

  return (
    <div>
      {cover}
      <Seats view={view} ids={g.players} turn={g.turn} badge={(id) => <CountBubble n={g.counts[id]} color={g.counts[id] === 1 ? 'var(--color-bad)' : undefined} />} />

      {/* Table: market and pile */}
      <div className="mt-4 flex items-end justify-center gap-6">
        <button type="button" onClick={() => myTurn && act({ type: 'draw' })} disabled={!myTurn}
          className={`flex flex-col items-center gap-1 ${myTurn && !g.playable.length ? 'animate-glow rounded-xl' : ''}`} aria-label={`Market, ${g.market} cards. ${myTurn ? 'Tap to draw' : ''}`}>
          <span className="relative">
            <span className="absolute left-1 top-1"><CardBack /></span>
            <CardBack />
          </span>
          <span className="text-xs font-bold text-subtle">Market · {g.market}</span>
        </button>
        <div className="flex flex-col items-center gap-1">
          <div key={g.moves} className="animate-flip-in"><PlayingCard code={g.top} variant={variant} size="lg" /></div>
          <span className="text-xs font-bold text-subtle">Pile · {g.pileSize}</span>
        </div>
      </div>

      <div className="mt-3 grid min-h-14 place-items-center gap-1 text-center">
        {g.pending && <p key={`p${g.moves}`} className="rounded-full bg-bad/15 px-4 py-1 font-extrabold text-bad animate-stamp">Pick {g.pending.count}! Answer with a {g.pending.num} or draw</p>}
        {g.called && (
          <p className="flex items-center gap-2 rounded-full bg-accent/15 px-4 py-1 font-bold animate-pop-in">
            Called: {variant === 'shapes' ? <ShapeIcon suit={g.called} size={20} /> : <span className={RED.has(g.called) ? 'text-red-500' : ''}>{SUIT_GLYPH[g.called]}</span>} {suitLabel(variant, g.called)}
          </p>
        )}
        {news && <p key={`n${g.moves}`} className="text-sm text-subtle animate-slide-up">{news}</p>}
        {g.phase === 'play' && <TurnLine view={view} turn={g.turn} mine={g.playable.length ? 'Your turn: play a card' : 'No match: go to market'} />}
      </div>

      {/* Your hand */}
      {g.seated && g.hand.length > 0 && g.phase === 'play' && (
        <div className="mt-3">
          <div className="mb-1 text-center text-xs font-extrabold uppercase tracking-widest text-faint">Your cards · {g.hand.length}{g.hand.length === 1 ? ' · last card!' : ''}</div>
          <div className="overflow-x-auto px-2 pb-2 pt-4">
            <div className="mx-auto flex w-max">
              {g.hand.map((c, i) => {
                const ok = g.playable.includes(c);
                return (
                  <div key={`${c}-${i}`} className="animate-slide-up" style={{ marginLeft: i ? (g.hand.length > 6 ? -26 : -12) : 0, animationDelay: `${i * 30}ms`, zIndex: i }}>
                    <PlayingCard code={c} variant={variant} lift={myTurn && ok} dim={myTurn && !ok} onClick={myTurn && ok ? () => play(c) : undefined} />
                  </div>
                );
              })}
            </div>
          </div>
          {myTurn && !g.playable.length && <Button className="mt-2 w-full" onClick={() => act({ type: 'draw' })}>{g.pending ? `Pick ${g.pending.count}` : 'Go to market'}</Button>}
        </div>
      )}

      {calling && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-fade-in sm:items-center" role="dialog" aria-modal="true" aria-label="Call a suit" onClick={() => setCalling(null)}>
          <div className="w-full max-w-md rounded-t-3xl bg-surface p-5 animate-sheet-up sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-center text-xl font-extrabold">{variant === 'shapes' ? 'Call a shape' : 'Call a suit'}</h2>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">
              {g.suits.map((s) => (
                <button key={s} type="button" onClick={() => { void act({ type: 'play', card: calling, call: s }); setCalling(null); }}
                  className="flex flex-col items-center gap-1 rounded-2xl bg-elevated p-3 font-bold hover:bg-accent/20">
                  {variant === 'shapes' ? <ShapeIcon suit={s} size={36} /> : <span className={`text-4xl ${RED.has(s) ? 'text-red-500' : 'text-ink'}`}>{SUIT_GLYPH[s]}</span>}
                  <span className="text-xs">{suitLabel(variant, s)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {g.phase === 'over' && (
        <GameOver view={view} title={g.winner === me ? 'You win!' : `${nameOf(view, g.winner)} wins!`} emoji={g.winner === me ? '🏆' : '🃏'}>
          {g.hands && (
            <ul className="mt-3 grid w-full gap-2 text-left">
              {g.players.map((p) => (
                <li key={p} className="flex items-center gap-2 rounded-2xl bg-elevated p-2">
                  <Avatar avatar={view.players.find((x) => x.id === p)?.avatar} seed={p} size={28} />
                  <span className="w-16 truncate text-sm font-bold">{who(view, p)}</span>
                  <span className="flex flex-1 flex-wrap gap-1">{g.hands![p].map((c, i) => <PlayingCard key={i} code={c} variant={variant} size="sm" />)}</span>
                  {g.points && <span className="text-xs text-subtle">{g.points[p]} pts</span>}
                  <span className="text-xs font-bold text-accent" title="Games won">🏆 {g.wins[p] ?? 0}</span>
                </li>
              ))}
            </ul>
          )}
        </GameOver>
      )}
    </div>
  );
}
