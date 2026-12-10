import { useState } from 'react';
import { Check, X } from 'lucide-react';
import type { GuessView, RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, Waiting } from './common';

export default function GuessColleagueGame({ view }: { view: RoomView }) {
  const g = view.game as GuessView;
  const { act } = useRoom();
  const [text, setText] = useState('');
  const [picks, setPicks] = useState<Record<string, string>>({});
  const me = view.me.id;
  const authors = g.players; // anyone could have written any answer

  if (g.phase === 'final') return <div><Big>Who knows their team best?</Big><Scores view={view} scores={g.scores} /></div>;

  if (g.phase === 'write') {
    return (
      <div>
        <div className="text-sm text-subtle">Round {g.round} of {g.rounds}</div>
        <Big className="mt-2">{g.prompt}</Big>
        {g.myAnswer ? (
          <p className="mt-5 text-center">Your answer: <b>{g.myAnswer}</b><br /><span className="text-subtle">Waiting for the others…</span></p>
        ) : (
          <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void act({ type: 'submit', text: text.trim() }); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={140} placeholder="Your answer (nobody will know it's you… yet)"
              className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink focus:outline-2 focus:outline-accent" />
            <Button type="submit" disabled={!text.trim()}>Send</Button>
          </form>
        )}
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.submitted} /></div>
        <HostBar view={view}><Button disabled={g.submitted.length < 3} onClick={() => act({ type: 'startGuessing' })}>Start guessing now</Button></HostBar>
      </div>
    );
  }

  const reveal = g.phase === 'reveal';
  const guessable = g.answers.filter((a) => !a.mine);
  const submitted = g.myGuesses !== null;
  return (
    <div>
      <Big>{reveal ? 'Who wrote what' : 'Who wrote each answer?'}</Big>
      <p className="mt-1 text-center text-subtle">{g.prompt}</p>
      <div className="mt-5 grid gap-3">
        {g.answers.map((a) => {
          const guess = (g.myGuesses ?? picks)[String(a.index)];
          const right = reveal && guess === a.author;
          return (
            <div key={a.index} className="rounded-3xl bg-surface p-4">
              <div className="text-lg font-bold">“{a.text}”</div>
              {a.mine ? (
                <div className="mt-1 text-sm text-subtle">Your answer</div>
              ) : reveal ? (
                <div className="mt-2 flex items-center gap-2 text-sm">
                  {right ? <Check size={18} className="text-good" /> : <X size={18} className="text-bad" />}
                  <span>Written by <b>{nameOf(view, a.author)}</b>{guess && !right ? `, you guessed ${nameOf(view, guess)}` : ''}</span>
                </div>
              ) : (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {authors.filter((p) => p !== me).map((p) => (
                    <button key={p} type="button" disabled={submitted || !view.me.inRound || !g.answers.some((x) => x.mine)} onClick={() => setPicks({ ...picks, [a.index]: p })}
                      className={`rounded-xl border px-3 py-1.5 text-sm font-semibold disabled:opacity-60 ${guess === p ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>
                      {nameOf(view, p)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!reveal && !submitted && g.answers.some((a) => a.mine) && (
        <Button className="mt-4 w-full" disabled={guessable.some((a) => !picks[a.index])} onClick={() => act({ type: 'guess', guesses: picks })}>Lock in my guesses</Button>
      )}
      {!reveal && submitted && <p className="mt-4"><Waiting>Guesses locked. Waiting for the others…</Waiting></p>}
      {reveal && <p className="mt-4 text-center font-bold">You got {g.gained?.[me] ?? 0} right this round.</p>}
      <Scores view={view} scores={g.scores} />
      <HostBar view={view}>
        {reveal
          ? <Button onClick={() => { setPicks({}); setText(''); void act({ type: 'next' }); }}>{g.round >= g.rounds ? 'Final scores' : 'Next question'}</Button>
          : <Button disabled={g.guessed.length === 0} onClick={() => act({ type: 'closeGuess' })}>Reveal now</Button>}
      </HostBar>
    </div>
  );
}
