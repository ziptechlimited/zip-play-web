import { useEffect, useMemo, useRef, useState } from 'react';
import { play } from '../lib/sound';
import { Check, X } from 'lucide-react';
import type { RoomView, TriviaView } from '@shared/engine';
import { useRoom } from '../lib/room';
import { Button, Pill } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, accentOf } from './common';

const LETTERS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = ['#ff4d8d', '#4d9bff', '#ffc23d', '#2edb8a'];

export default function TriviaGame({ view }: { view: RoomView }) {
  const g = view.game as TriviaView;
  const { act } = useRoom();
  const color = accentOf(view);
  // Line our clock up with the server's so every phone shows the same countdown.
  const offset = useMemo(() => view.serverNow - Date.now(), [view.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const [now, setNow] = useState(Date.now());
  const calledTime = useRef<number | null>(null);
  const left = Math.max(0, Math.ceil((g.deadline - (now + offset)) / 1000));

  useEffect(() => {
    if (g.phase !== 'question') return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [g.phase]);

  // Tick through the last five seconds.
  const lastTick = useRef(-1);
  useEffect(() => {
    if (g.phase === 'question' && left > 0 && left <= 5 && left !== lastTick.current) void play('tick');
    lastTick.current = left;
  }, [g.phase, left]);

  // When time runs out, ask the server to reveal (it checks its own clock).
  // The host does it straight away; others step in if the host's phone is asleep.
  useEffect(() => {
    if (g.phase !== 'question' || left > 0 || calledTime.current === g.round) return;
    const delay = view.me.isHost ? 0 : 2500;
    const t = setTimeout(() => {
      calledTime.current = g.round;
      void act({ type: 'timeUp' });
    }, delay);
    return () => clearTimeout(t);
  }, [g.phase, left, g.round, view.me.isHost, act]);

  if (g.phase === 'final') {
    return (
      <div>
        <Big>Final leaderboard</Big>
        <Scores view={view} scores={g.scores} />
      </div>
    );
  }

  const reveal = g.phase === 'reveal';
  const total = (g.counts ?? []).reduce((a, b) => a + b, 0);
  return (
    <div>
      <div className="flex items-center justify-between text-sm text-subtle">
        <span>Question {g.round} of {g.rounds}</span>
        {g.category && <Pill color={color}>{g.category}</Pill>}
      </div>
      {!reveal && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface" aria-label={`${left} seconds left`}>
          <div className="h-full transition-[width] duration-200" style={{ width: `${(left / g.seconds) * 100}%`, background: left <= 5 ? '#ff5c6c' : color }} />
        </div>
      )}
      <Big className="mt-4">{g.question ?? 'No questions for this group yet'}</Big>
      {!reveal && <div className="mt-2 text-center text-4xl font-black" style={{ color: left <= 5 ? '#ff5c6c' : color }}>{left}</div>}
      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {g.options.map((o, i) => {
          const mine = g.myChoice === i;
          const right = reveal && g.correct === i;
          const wrong = reveal && mine && !right;
          return (
            <button key={i} type="button" disabled={reveal || g.myChoice !== null || left === 0 || !g.players.includes(view.me.id)}
              onClick={() => act({ type: 'answer', choice: i })}
              className={`relative flex min-h-16 items-center gap-3 overflow-hidden rounded-2xl border-2 px-4 py-3 text-left text-lg font-bold disabled:cursor-default ${
                right ? 'border-good bg-good/15' : wrong ? 'border-bad bg-bad/15' : mine ? 'border-accent bg-accent/20' : 'border-line bg-surface'} ${reveal && !right && !mine ? 'opacity-60' : ''}`}>
              {reveal && total > 0 && <span className="absolute inset-y-0 left-0 opacity-15" style={{ width: `${((g.counts![i] ?? 0) / total) * 100}%`, background: OPTION_COLORS[i] }} />}
              <span className="relative flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-black text-on-accent" style={{ background: OPTION_COLORS[i] }}>{LETTERS[i]}</span>
              <span className="relative flex-1">{o}</span>
              {right && <Check className="relative text-good" />}
              {wrong && <X className="relative text-bad" />}
              {reveal && <span className="relative text-sm text-subtle">{g.counts![i]}</span>}
            </button>
          );
        })}
      </div>
      {reveal ? (
        <p className="mt-4 text-center font-bold" style={{ color }}>
          {g.gained?.[view.me.id] ? `+${g.gained[view.me.id]} points!` : g.myChoice === null ? 'Too slow this time!' : 'Not this time.'}
        </p>
      ) : (
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.answered} /></div>
      )}
      <Scores view={view} scores={g.scores} label="Leaderboard" />
      <HostBar view={view}>
        {reveal
          ? <Button onClick={() => act({ type: 'next' })}>{g.round >= g.rounds ? 'Final scores' : 'Next question'}</Button>
          : <Button variant="outline" onClick={() => act({ type: 'reveal' })}>Reveal now</Button>}
        <Button variant="outline" onClick={() => act({ type: 'finish' })}>Finish</Button>
      </HostBar>
    </div>
  );
}
