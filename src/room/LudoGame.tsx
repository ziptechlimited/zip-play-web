import { useEffect, useState } from 'react';
import { LUDO_HOME, LUDO_SAFE, type LudoView, type RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { GameOver, Seats, TurnLine, who } from './table';

export const LUDO_COLORS = ['#ef4444', '#22c55e', '#eab308', '#3b82f6'];
const COLOR_NAMES = ['Red', 'Green', 'Yellow', 'Blue'];

/** The 52 track squares as [col, row] on a 15×15 grid, starting at red's start. */
export const LUDO_TRACK: [number, number][] = [
  ...[1, 2, 3, 4, 5].map((c) => [c, 6]), ...[5, 4, 3, 2, 1, 0].map((r) => [6, r]), [7, 0],
  ...[0, 1, 2, 3, 4, 5].map((r) => [8, r]), ...[9, 10, 11, 12, 13, 14].map((c) => [c, 6]), [14, 7],
  ...[14, 13, 12, 11, 10, 9].map((c) => [c, 8]), ...[9, 10, 11, 12, 13, 14].map((r) => [8, r]), [7, 14],
  ...[14, 13, 12, 11, 10, 9].map((r) => [6, r]), ...[5, 4, 3, 2, 1, 0].map((c) => [c, 8]), [0, 7], [0, 6],
] as [number, number][];

/** Home column squares (progress 51–55) per colour. */
const HOME_COL: [number, number][][] = [
  [1, 2, 3, 4, 5].map((c) => [c, 7]),
  [1, 2, 3, 4, 5].map((r) => [7, r]),
  [13, 12, 11, 10, 9].map((c) => [c, 7]),
  [13, 12, 11, 10, 9].map((r) => [7, r]),
] as [number, number][][];
const YARD_ORIGIN: [number, number][] = [[0, 0], [9, 0], [9, 9], [0, 9]];
const YARD_SPOTS: [number, number][] = [[2, 2], [4, 2], [2, 4], [4, 4]];
const CENTRE: [number, number][] = [[6.9, 7.5], [7.5, 6.9], [8.1, 7.5], [7.5, 8.1]];

/** Centre of a token's square, in grid units. */
export function tokenSpot(color: number, progress: number, token: number): [number, number] {
  if (progress < 0) {
    const [ox, oy] = YARD_ORIGIN[color];
    const [sx, sy] = YARD_SPOTS[token];
    return [ox + sx, oy + sy];
  }
  if (progress === LUDO_HOME) return CENTRE[color];
  if (progress > 50) {
    const [c, r] = HOME_COL[color][progress - 51];
    return [c + 0.5, r + 0.5];
  }
  const [c, r] = LUDO_TRACK[(color * 13 + progress) % 52];
  return [c + 0.5, r + 0.5];
}

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]], 4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]], 6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

export function Dice({ value, rolling, size = 64 }: { value: number | null; rolling: boolean; size?: number }) {
  const [face, setFace] = useState(value ?? 6);
  useEffect(() => {
    if (!rolling) {
      if (value) setFace(value);
      return;
    }
    const t = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 70);
    return () => clearInterval(t);
  }, [rolling, value]);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={rolling ? 'animate-wiggle' : 'animate-pop-in'} aria-label={value ? `Rolled ${value}` : 'Dice'} role="img">
      <rect x="4" y="4" width="92" height="92" rx="20" fill="#fff" stroke="#d4d4d8" strokeWidth="3" />
      {PIPS[face].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="9" fill="#18181b" />)}
    </svg>
  );
}

export default function LudoGame({ view }: { view: RoomView }) {
  const g = view.game as LudoView;
  const { act } = useRoom();
  const me = view.me.id;
  const myTurn = g.turn === me && g.phase !== 'over';
  const [rolling, setRolling] = useState(false);
  // Replay a short roll animation whenever a new roll arrives.
  useEffect(() => {
    if (!g.rolls) return;
    setRolling(true);
    const t = setTimeout(() => setRolling(false), 450);
    return () => clearTimeout(t);
  }, [g.rolls]);

  const cell = 100 / 15;
  const tokens: { player: string; color: number; token: number; x: number; y: number; movable: boolean }[] = [];
  const stack = new Map<string, number>();
  for (const p of g.players) {
    g.tokens[p].forEach((progress, i) => {
      const [x, y] = tokenSpot(g.colors[p], progress, i);
      const key = `${x},${y}`;
      const n = stack.get(key) ?? 0;
      stack.set(key, n + 1);
      tokens.push({ player: p, color: g.colors[p], token: i, x: x + n * 0.18, y: y - n * 0.18, movable: myTurn && p === me && g.movable.includes(i) });
    });
  }
  const mine = g.colors[me];
  const event = g.event === 'capture' ? '💥 Captured!' : g.event === 'home' ? '🏠 Home!' : g.event === 'threeSixes' ? 'Three 6s: turn over' : g.event === 'noMove' ? 'No move' : null;

  return (
    <div>
      <Seats view={view} ids={g.players} turn={g.phase === 'over' ? null : g.turn} ring={(id) => LUDO_COLORS[g.colors[id]]}
        badge={(id) => <span className="inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-black text-white ring-2 ring-bg" style={{ background: LUDO_COLORS[g.colors[id]] }}>{g.tokens[id].filter((t) => t === LUDO_HOME).length}/4</span>} />
      {mine !== undefined && <p className="mt-1 text-center text-sm text-subtle">You are <b style={{ color: LUDO_COLORS[mine] }}>{COLOR_NAMES[mine]}</b></p>}

      <svg viewBox="0 0 100 100" className="mx-auto mt-3 block w-full max-w-[min(100%,520px)] rounded-2xl bg-white shadow-xl" role="img" aria-label="Ludo board">
        {/* Yards */}
        {YARD_ORIGIN.map(([ox, oy], c) => (
          <g key={c}>
            <rect x={ox * cell} y={oy * cell} width={6 * cell} height={6 * cell} fill={LUDO_COLORS[c]} />
            <rect x={(ox + 1) * cell} y={(oy + 1) * cell} width={4 * cell} height={4 * cell} rx="2" fill="#fff" />
            {YARD_SPOTS.map(([sx, sy], i) => <circle key={i} cx={(ox + sx) * cell} cy={(oy + sy) * cell} r={cell * 0.55} fill={LUDO_COLORS[c]} opacity="0.25" />)}
          </g>
        ))}
        {/* Track */}
        {LUDO_TRACK.map(([c, r], i) => {
          const start = i % 13 === 0 ? i / 13 : -1;
          return (
            <g key={i}>
              <rect x={c * cell} y={r * cell} width={cell} height={cell} fill={start >= 0 ? LUDO_COLORS[start] : '#fff'} stroke="#cbd5e1" strokeWidth="0.25" />
              {LUDO_SAFE.includes(i) && start < 0 && <text x={(c + 0.5) * cell} y={(r + 0.72) * cell} fontSize={cell * 0.7} textAnchor="middle" fill="#94a3b8">★</text>}
            </g>
          );
        })}
        {HOME_COL.map((col, c) => col.map(([x, y], i) => <rect key={`${c}-${i}`} x={x * cell} y={y * cell} width={cell} height={cell} fill={LUDO_COLORS[c]} stroke="#fff" strokeWidth="0.25" opacity="0.85" />))}
        {/* Home */}
        <polygon points={`${6 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell} ${6 * cell},${9 * cell}`} fill={LUDO_COLORS[0]} />
        <polygon points={`${6 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell} ${9 * cell},${6 * cell}`} fill={LUDO_COLORS[1]} />
        <polygon points={`${9 * cell},${6 * cell} ${7.5 * cell},${7.5 * cell} ${9 * cell},${9 * cell}`} fill={LUDO_COLORS[2]} />
        <polygon points={`${6 * cell},${9 * cell} ${7.5 * cell},${7.5 * cell} ${9 * cell},${9 * cell}`} fill={LUDO_COLORS[3]} />
        {/* Tokens: animate between squares */}
        {tokens.map((t) => (
          <g key={`${t.player}-${t.token}`} style={{ transform: `translate(${t.x * cell}px, ${t.y * cell}px)`, transition: 'transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)' }}
            onClick={t.movable ? () => void act({ type: 'move', token: t.token }) : undefined} className={t.movable ? 'cursor-pointer' : ''}
            role={t.movable ? 'button' : undefined} aria-label={t.movable ? `Move token ${t.token + 1}` : undefined}>
            {t.movable && <circle r={cell * 0.62} fill="none" stroke="#111827" strokeWidth="0.6" strokeDasharray="1.2 1"><animate attributeName="r" values={`${cell * 0.5};${cell * 0.7};${cell * 0.5}`} dur="1s" repeatCount="indefinite" /></circle>}
            <circle r={cell * 0.4} fill={LUDO_COLORS[t.color]} stroke="#fff" strokeWidth="0.9" />
            <circle r={cell * 0.16} fill="#fff" opacity="0.7" />
          </g>
        ))}
      </svg>

      <div className="mt-4 flex items-center justify-center gap-4">
        <Dice value={g.dice} rolling={rolling} />
        <div className="min-w-40">
          {g.phase === 'over' ? null : myTurn && g.phase === 'roll' ? (
            <Button className="w-full" onClick={() => act({ type: 'roll' })}>🎲 Roll</Button>
          ) : myTurn && g.phase === 'move' ? (
            <p className="font-bold text-accent">Tap a glowing token to move {g.dice}</p>
          ) : (
            <TurnLine view={view} turn={g.turn} doing="rolling" />
          )}
          {event && <p key={g.rolls + (g.event ?? '')} className="mt-1 text-sm font-bold text-subtle animate-pop-in">{event}</p>}
        </div>
      </div>

      {g.phase === 'over' && (
        <GameOver view={view} title={g.winner === me ? 'You win!' : `${nameOf(view, g.winner)} wins!`} emoji={g.winner === me ? '🏆' : '🎲'}>
          <div className="mt-3 flex items-center gap-2">
            <Avatar avatar={view.players.find((p) => p.id === g.winner)?.avatar} seed={g.winner ?? ''} size={36} />
            <span className="text-subtle">{who(view, g.winner)} got all four tokens home first.</span>
          </div>
        </GameOver>
      )}
    </div>
  );
}
