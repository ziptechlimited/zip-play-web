import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { TWENTY_Q_CATEGORIES, type RoomView, type TwentyQAnswer, type TwentyQView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button, Pill } from '../components/ui';
import { Big, HostBar, Scores, Waiting, accentOf } from './common';

const ANSWER_STYLE: Record<TwentyQAnswer, string> = { yes: 'text-good', no: 'text-bad', maybe: 'text-warn', correct: 'text-good' };

export default function TwentyQuestionsGame({ view }: { view: RoomView }) {
  const g = view.game as TwentyQView;
  const { act } = useRoom();
  const color = accentOf(view);
  const [secret, setSecret] = useState('');
  const [category, setCategory] = useState('Thing');
  const [question, setQuestion] = useState('');
  const answerer = nameOf(view, g.answererId);
  const pending = g.questions.map((q, i) => ({ ...q, i })).filter((q) => q.answer === null);

  if (g.phase === 'pick') {
    if (!g.isAnswerer) return <div><Big>{answerer} is thinking of something…</Big><p className="mt-4"><Waiting>Get your questions ready.</Waiting></p></div>;
    return (
      <div>
        <Big>Think of something secret</Big>
        <p className="mt-2 text-center text-subtle">Only you can see it. Everyone else gets 20 yes/no questions.</p>
        {g.suggestion && (
          <button type="button" onClick={() => { setSecret(g.suggestion!.text); setCategory(TWENTY_Q_CATEGORIES.includes(g.suggestion!.category) ? g.suggestion!.category : 'Thing'); }}
            className="mx-auto mt-4 block rounded-2xl border border-line bg-surface px-4 py-3 text-center">
            Idea: <b>{g.suggestion.text}</b> <span className="text-subtle">({g.suggestion.category}), tap to use</span>
          </button>
        )}
        <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); if (secret.trim()) void act({ type: 'pick', secret: secret.trim(), category }); }}>
          <input value={secret} onChange={(e) => setSecret(e.target.value)} maxLength={60} placeholder="e.g. The Eiffel Tower"
            className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink focus:outline-2 focus:outline-accent" />
          <div className="flex flex-wrap gap-2">
            {TWENTY_Q_CATEGORIES.map((c) => (
              <button key={c} type="button" onClick={() => setCategory(c)}
                className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${category === c ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>{c}</button>
            ))}
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" className="flex items-center gap-2" onClick={() => act({ type: 'suggest' })}><Lightbulb size={18} />Need an idea?</Button>
            <Button type="submit" className="flex-1" disabled={!secret.trim()}>Lock it in</Button>
          </div>
        </form>
      </div>
    );
  }

  if (g.phase === 'over') {
    const outcome = g.outcome === 'guessed' ? `${nameOf(view, g.winnerId)} guessed it!`
      : g.outcome === 'stumped' ? `Nobody got it: ${answerer} wins!`
      : g.outcome === 'left' ? `${answerer} left the room.` : 'Round ended.';
    return (
      <div>
        <div className="rounded-3xl bg-surface p-6 text-center">
          <div className="text-subtle">{answerer} was thinking of</div>
          <Big className="mt-1">{g.secret ?? '…'}</Big>
          <div className="mt-3 text-xl font-extrabold" style={{ color }}>{outcome}</div>
          <div className="mt-1 text-sm text-subtle">{g.asked} question{g.asked === 1 ? '' : 's'} asked</div>
        </div>
        <Scores view={view} scores={g.scores} />
        <HostBar view={view}><Button onClick={() => act({ type: 'nextRound' })}>Next round</Button></HostBar>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <Pill color={color}>{g.category}</Pill>
        <span className="font-bold">{g.asked} / {g.maxQuestions}</span>
      </div>
      {g.isAnswerer ? (
        <>
          <div className="mt-4 rounded-3xl bg-surface p-4 text-center">Your secret: <b>{g.secret}</b></div>
          {pending.length === 0 && <p className="mt-4"><Waiting>Waiting for questions…</Waiting></p>}
          {pending.map((q) => (
            <div key={q.i} className="mt-3 rounded-3xl border-2 border-accent/50 bg-surface p-4">
              <div className="text-sm text-subtle">{nameOf(view, q.by)} asks</div>
              <div className="text-lg font-bold">{q.text}</div>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {(['yes', 'no', 'maybe', 'correct'] as const).map((a) => (
                  <Button key={a} variant={a === 'yes' || a === 'correct' ? 'good' : a === 'no' ? 'bad' : 'outline'} className="!min-h-12 !px-1 text-sm capitalize"
                    onClick={() => act({ type: 'answer', index: q.i, answer: a })}>{a === 'correct' ? 'Got it!' : a}</Button>
                ))}
              </div>
            </div>
          ))}
        </>
      ) : (
        <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (question.trim()) { void act({ type: 'ask', text: question.trim() }); setQuestion(''); } }}>
          <input value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={120} disabled={g.myPending}
            placeholder={g.myPending ? `Waiting for ${answerer} to answer…` : 'Ask a yes/no question, or guess: "Is it…?"'}
            className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink focus:outline-2 focus:outline-accent disabled:opacity-60" />
          <Button type="submit" disabled={g.myPending || !question.trim()}>Ask</Button>
        </form>
      )}
      <ol className="mt-5 grid gap-1.5">
        {g.questions.map((q, i) => (
          <li key={i} className="flex items-start gap-3 rounded-2xl bg-surface px-4 py-2.5">
            <span className="w-6 text-subtle">{i + 1}</span>
            <span className="flex-1"><span className="text-subtle">{nameOf(view, q.by)}:</span> {q.text}</span>
            <span className={`font-extrabold capitalize ${q.answer ? ANSWER_STYLE[q.answer] : 'text-faint'}`}>{q.answer ?? '…'}</span>
          </li>
        )).reverse()}
      </ol>
      <HostBar view={view}><Button variant="outline" onClick={() => act({ type: 'reveal' })}>Reveal &amp; end round</Button></HostBar>
    </div>
  );
}
