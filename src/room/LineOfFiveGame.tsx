import { useState } from 'react';
import { LOF_BOARD, LOF_CORNERS, isOneEyed, isTwoEyed, type LineOfFiveView, type RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { CountBubble, GameOver, Seats, TurnLine, useHandoff, who } from './table';

export const TEAM_COLORS = ['#3b82f6', '#ef4444', '#22c55e'];
const TEAM_NAMES = ['Blue', 'Red', 'Green'];
const SUIT: Record<string, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
const isRed = (c: string) => c.endsWith('H') || c.endsWith('D');

function MiniCard({ code }: { code: string }) {
  if (!code) return <span className="text-[min(3.2vw,15px)]">★</span>;
  return (
    <span className={`flex flex-col items-center leading-none ${isRed(code) ? 'text-red-600' : 'text-zinc-900'}`}>
      <span className="text-[min(2.6vw,12px)] font-black">{code.slice(0, -1)}</span>
      <span className="text-[min(3vw,14px)]">{SUIT[code.slice(-1)]}</span>
    </span>
  );
}

function HandCard({ code, selected, dead, onClick }: { code: string; selected: boolean; dead: boolean; onClick?: () => void }) {
  const jack = code.startsWith('J');
  const label = isTwoEyed(code) ? 'Wild' : isOneEyed(code) ? 'Remove' : dead ? 'Dead' : null;
  return (
    <button type="button" onClick={onClick} disabled={!onClick}
      aria-label={`${code.slice(0, -1)} of ${({ S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' } as Record<string, string>)[code.slice(-1)]}${label ? ` (${label})` : ''}`}
      className={`relative flex h-20 w-14 shrink-0 flex-col items-center justify-center rounded-xl border bg-white shadow-md transition ${selected ? '-translate-y-3 ring-4 ring-accent' : 'border-zinc-300'} ${onClick ? 'hover:-translate-y-2' : 'opacity-60'}`}>
      <span className={`text-xl font-black ${isRed(code) ? 'text-red-600' : 'text-zinc-900'}`}>{code.slice(0, -1)}</span>
      <span className={`text-2xl leading-none ${isRed(code) ? 'text-red-600' : 'text-zinc-900'}`}>{SUIT[code.slice(-1)]}</span>
      {jack && <span className="absolute -top-2 rounded-full bg-violet-600 px-1.5 text-[9px] font-bold text-white">{isTwoEyed(code) ? '👀' : '👁️'}</span>}
      {label && <span className="absolute bottom-0.5 text-[9px] font-bold uppercase text-zinc-500">{label}</span>}
    </button>
  );
}

export default function LineOfFiveGame({ view }: { view: RoomView }) {
  const g = view.game as LineOfFiveView;
  const { act } = useRoom();
  const me = view.me.id;
  const [card, setCard] = useState<string | null>(null);
  const { cover } = useHandoff(view, true);
  const myTurn = g.turn === me && g.phase === 'play';
  const options = card ? g.options[card] ?? [] : [];
  const lineCells = new Map<number, number>();
  for (const l of g.lines) for (const c of l.cells) lineCells.set(c, l.team);
  const myTeam = g.teamOf[me];
  const linesOf = (t: number) => g.lines.filter((l) => l.team === t).length;

  const place = (cell: number) => {
    if (!card || !options.includes(cell)) return;
    void act({ type: 'play', card, cell });
    setCard(null);
  };

  return (
    <div>
      {cover}
      <Seats view={view} ids={g.players} turn={g.turn} ring={(id) => TEAM_COLORS[g.teamOf[id]]} badge={(id) => <CountBubble n={g.counts[id]} />} />
      <div className="mt-2 flex flex-wrap justify-center gap-2 text-sm">
        {Array.from({ length: g.teams }, (_, t) => (
          <span key={t} className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-bold ${t === myTeam ? 'ring-2 ring-white/40' : ''}`} style={{ background: `${TEAM_COLORS[t]}33` }}>
            <span className="size-3 rounded-full" style={{ background: TEAM_COLORS[t] }} />
            {g.teams === g.players.length ? who(view, g.players.find((p) => g.teamOf[p] === t)) : `${TEAM_NAMES[t]} team`}: {linesOf(t)}/{g.need}
          </span>
        ))}
      </div>

      <div className="mx-auto mt-3 grid aspect-square w-full max-w-[min(100%,560px)] grid-cols-10 gap-[2px] rounded-xl bg-emerald-900 p-1.5 shadow-xl" role="grid" aria-label="Board">
        {LOF_BOARD.map((c, i) => {
          const chip = g.chips[i];
          const corner = LOF_CORNERS.includes(i);
          const target = options.includes(i);
          const isLast = g.last?.cell === i;
          return (
            <button key={i} type="button" onClick={() => place(i)} disabled={!target} aria-label={corner ? 'Free corner' : `${c}${chip >= 0 ? `, ${TEAM_NAMES[chip]} chip` : ''}`}
              className={`relative flex items-center justify-center rounded-[4px] ${corner ? 'bg-amber-200' : 'bg-white'} ${target ? 'z-10 ring-[3px] ring-accent animate-glow' : ''}`}>
              <MiniCard code={c} />
              {chip >= 0 && (
                <span key={`${i}-${chip}`} className={`absolute inset-[12%] rounded-full border-2 border-white/80 shadow ${isLast ? 'animate-stamp' : ''}`} style={{ background: TEAM_COLORS[chip] }}>
                  {lineCells.has(i) && <span className="absolute inset-[22%] rounded-full bg-white/70" />}
                </span>
              )}
              {isLast && g.last?.removed && <span className="absolute inset-0 grid place-items-center text-lg animate-pop-in">💨</span>}
            </button>
          );
        })}
      </div>

      {g.phase === 'play' && (
        <div className="mt-3 text-center">
          <TurnLine view={view} turn={g.turn} mine={card ? (isOneEyed(card) ? 'Tap a chip to remove' : 'Tap a glowing square') : 'Your turn: pick a card'} />
          {g.last && !myTurn && <p className="text-sm text-subtle">{who(view, g.last.by)} {g.last.removed ? 'removed a chip with' : 'played'} {g.last.card}</p>}
        </div>
      )}

      {g.seated && g.phase === 'play' && (
        <div className="mt-3">
          <div className="overflow-x-auto px-1 pb-2 pt-4">
            <div className="mx-auto flex w-max gap-2">
            {g.hand.map((c, i) => (
              <HandCard key={`${c}-${i}`} code={c} selected={card === c} dead={g.dead.includes(c)}
                onClick={myTurn ? () => setCard(card === c ? null : c) : undefined} />
            ))}
            </div>
          </div>
          {myTurn && card && g.dead.includes(card) && (
            <Button variant="outline" className="mt-2 w-full" onClick={() => { void act({ type: 'swap', card }); setCard(null); }}>Swap dead card {card}</Button>
          )}
          {myTurn && g.stuck && <Button variant="outline" className="mt-2 w-full" onClick={() => act({ type: 'pass' })}>Nothing to play: pass</Button>}
        </div>
      )}

      {g.phase === 'over' && (
        <GameOver view={view} emoji={g.winner === null ? '🤝' : g.winner === myTeam ? '🏆' : '🎯'}
          title={g.winner === null ? "It's a draw" : g.teams === g.players.length
            ? `${g.players.find((p) => g.teamOf[p] === g.winner) === me ? 'You win' : `${nameOf(view, g.players.find((p) => g.teamOf[p] === g.winner))} wins`}!`
            : `${TEAM_NAMES[g.winner]} team wins!`}>
          {g.ending === 'full' && <p className="mt-1 text-subtle">The board filled up: most lines, then the longest row, wins.</p>}
        </GameOver>
      )}
    </div>
  );
}
