import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { MAX_STATEMENT, type RoomView, type TwoTruthsView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, Waiting, accentOf } from './common';

export default function TwoTruthsGame({ view }: { view: RoomView }) {
  const g = view.game as TwoTruthsView;
  const { act } = useRoom();
  const [statements, setStatements] = useState(['', '', '']);
  const [lie, setLie] = useState<number | null>(null);
  const color = accentOf(view);
  const me = view.me.id;
  const amSpotlight = g.spotlight === me;

  if (g.phase === 'write') {
    const waiting = g.players.filter((p) => !g.submitted.includes(p)).length;
    return (
      <div>
        <Big>Two truths and a lie</Big>
        {g.mine ? (
          <>
            <ul className="mt-5 grid gap-2">
              {g.mine.statements.map((t, i) => (
                <li key={i} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-3">
                  {i === g.mine!.lie ? <X className="text-bad" /> : <Check className="text-good" />}<span>{t}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-center text-subtle">Locked in! Waiting for {waiting} more.</p>
          </>
        ) : (
          <form className="mt-5 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (lie !== null) void act({ type: 'submit', statements, lie }); }}>
            <p className="text-subtle">Write three things about you. Then tap the one that's a lie.</p>
            {statements.map((t, i) => (
              <div key={i} className={`flex items-center gap-2 rounded-2xl border-2 p-1.5 ${lie === i ? 'border-bad' : 'border-transparent'}`}>
                <input value={t} maxLength={MAX_STATEMENT} placeholder={`Statement ${i + 1}`}
                  onChange={(e) => setStatements(statements.map((x, j) => (j === i ? e.target.value : x)))}
                  className="min-w-0 flex-1 rounded-xl bg-elevated px-4 py-3 text-ink focus:outline-2 focus:outline-accent" />
                <button type="button" onClick={() => setLie(i)} aria-pressed={lie === i}
                  className={`shrink-0 rounded-xl px-3 py-3 text-sm font-bold ${lie === i ? 'bg-bad text-on-accent' : 'bg-surface text-subtle'}`}>
                  {lie === i ? 'The lie' : 'Lie?'}
                </button>
              </div>
            ))}
            <Button type="submit" disabled={lie === null || statements.some((s) => !s.trim())}>Lock it in</Button>
          </form>
        )}
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.submitted} /></div>
        <HostBar view={view}>
          <Button disabled={g.submitted.length < 2} onClick={() => act({ type: 'startGuessing' })}>Start guessing now</Button>
        </HostBar>
      </div>
    );
  }

  if (g.phase === 'final') {
    return (
      <div>
        <Big>Final scores</Big>
        <Scores view={view} scores={g.scores} />
      </div>
    );
  }

  const reveal = g.phase === 'reveal';
  const guessers = g.players.filter((p) => p !== g.spotlight);
  return (
    <div>
      <div className="mb-3 text-sm text-subtle">Spotlight {g.spot + 1} of {g.total}</div>
      <Big>{amSpotlight ? "You're in the spotlight!" : `Which is ${nameOf(view, g.spotlight)}'s lie?`}</Big>
      <div className="mt-5 grid gap-2.5">
        {(g.statements ?? []).map((t, i) => {
          const isLie = reveal && g.lie === i;
          const pickers = reveal && g.guesses ? Object.entries(g.guesses).filter(([, idx]) => idx === i).map(([id]) => nameOf(view, id)) : [];
          return (
            <button key={i} type="button" disabled={amSpotlight || reveal || !guessers.includes(me)} onClick={() => act({ type: 'guess', index: i })}
              className={`rounded-2xl border-2 px-4 py-4 text-left text-lg font-semibold disabled:cursor-default ${
                isLie ? 'border-bad bg-bad/15' : reveal ? 'border-good/50 bg-surface' : g.myGuess === i ? 'border-accent bg-accent/20' : 'border-line bg-surface'}`}>
              <div className="flex items-start gap-2">
                {reveal && (isLie ? <X className="mt-0.5 shrink-0 text-bad" /> : <Check className="mt-0.5 shrink-0 text-good" />)}
                <span>{t}</span>
              </div>
              {pickers.length > 0 && <div className="mt-1.5 text-sm font-normal text-subtle">Picked by {pickers.join(', ')}</div>}
            </button>
          );
        })}
      </div>
      {!reveal && (amSpotlight ? <p className="mt-4"><Waiting>Keep a straight face…</Waiting></p> : <p className="mt-4 text-center text-sm text-subtle">{g.guessed.length}/{guessers.length} guessed</p>)}
      {reveal && <p className="mt-4 text-center font-bold" style={{ color }}>Right guesses get 1 point. {nameOf(view, g.spotlight)} gets 1 for each person fooled.</p>}
      <div className="mt-3"><PlayerChips view={view} ids={guessers} done={g.guessed} /></div>
      <Scores view={view} scores={g.scores} />
      <HostBar view={view}>
        {reveal ? <Button onClick={() => act({ type: 'next' })}>{g.spot + 1 >= g.total ? 'Final scores' : 'Next person'}</Button>
          : <Button disabled={g.guessed.length === 0} onClick={() => act({ type: 'closeGuess' })}>Reveal now</Button>}
      </HostBar>
    </div>
  );
}
