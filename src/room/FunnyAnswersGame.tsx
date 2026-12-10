import { useState } from 'react';
import { Send } from 'lucide-react';
import type { FunnyView, RoomView } from '@shared/engine';
import { avatarOf, nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { HostBar, PlayerChips, Scores, Waiting } from './common';

export default function FunnyAnswersGame({ view }: { view: RoomView }) {
  const g = view.game as FunnyView;
  const { act } = useRoom();
  const me = view.me.id;
  const [text, setText] = useState(g.myAnswer ?? '');
  const inRound = g.players.includes(me);

  const prompt = (
    <div className="relative rounded-3xl bg-gradient-to-br from-fuchsia-600 to-violet-700 p-6 text-center shadow-xl animate-pop-in">
      <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-3xl animate-float">😂</div>
      <div className="text-xs font-extrabold uppercase tracking-[0.2em] text-white/70">Round {g.round} of {g.rounds}</div>
      <div className="mt-2 text-2xl font-extrabold leading-snug text-white">{g.prompt}</div>
    </div>
  );

  if (g.phase === 'final') {
    return (
      <div>
        <div className="text-center"><div className="text-6xl animate-wiggle">🏆</div><div className="mt-2 text-3xl font-extrabold">Final scores</div></div>
        <Scores view={view} scores={g.scores} />
      </div>
    );
  }

  return (
    <div>
      {prompt}
      {g.phase === 'answer' && (
        <>
          {inRound ? (
            <form className="mt-5 grid gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void act({ type: 'answer', text: text.trim() }); }}>
              <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={80} rows={2} placeholder="Your funniest answer…" aria-label="Your answer"
                className="rounded-2xl bg-elevated px-4 py-3.5 text-lg text-ink placeholder:text-faint focus:outline-2 focus:outline-accent" />
              <Button type="submit" disabled={!text.trim() || text.trim() === g.myAnswer}>
                <span className="inline-flex items-center gap-2"><Send size={18} /> {g.myAnswer ? 'Update answer' : 'Send answer'}</span>
              </Button>
              {g.myAnswer && <p className="text-center text-sm text-good animate-pop-in">✓ Sent: “{g.myAnswer}”</p>}
            </form>
          ) : <Waiting>You'll answer from the next prompt.</Waiting>}
          <p className="mt-4 text-center text-sm text-subtle">{g.answered.length}/{g.players.length} answered</p>
          <div className="mt-2"><PlayerChips view={view} ids={g.players} done={g.answered} /></div>
          <HostBar view={view}>
            <Button disabled={g.answered.length === 0} onClick={() => act({ type: 'closeAnswers' })}>Stop answering</Button>
          </HostBar>
        </>
      )}

      {g.phase === 'vote' && (
        <>
          <p className="mt-5 text-center font-bold">Tap the funniest answer 👇</p>
          <div className="mt-3 grid gap-2.5">
            {g.answers.map((a, i) => (
              <button key={a.choice} type="button" disabled={a.mine || !view.me.inRound} onClick={() => act({ type: 'vote', choice: a.choice })}
                className={`rounded-2xl border-2 p-4 text-left text-lg font-semibold transition animate-slide-up ${g.myVote === a.choice ? 'border-accent bg-accent/15' : 'border-line bg-surface hover:bg-elevated'} ${a.mine ? 'opacity-50' : ''}`}
                style={{ animationDelay: `${i * 70}ms` }}>
                “{a.text}”{a.mine && <span className="ml-2 text-xs font-bold uppercase text-faint">yours</span>}
                {g.myVote === a.choice && <span className="float-right text-xs font-black text-accent animate-stamp">YOUR VOTE</span>}
              </button>
            ))}
          </div>
          <p className="mt-4 text-center text-sm text-subtle">{g.voted.length} voted</p>
          <HostBar view={view}><Button onClick={() => act({ type: 'closeVote' })}>Show results</Button></HostBar>
        </>
      )}

      {g.phase === 'reveal' && (
        <>
          <div className="mt-5 grid gap-2.5">
            {[...g.answers].sort((x, y) => (y.voters?.length ?? 0) - (x.voters?.length ?? 0)).map((a, i) => (
              <div key={a.choice} className={`rounded-2xl p-4 animate-slide-up ${i === 0 && (a.voters?.length ?? 0) > 0 ? 'bg-amber-400/15 ring-2 ring-amber-400' : 'bg-surface'}`} style={{ animationDelay: `${i * 120}ms` }}>
                <div className="text-lg font-semibold">“{a.text}”</div>
                <div className="mt-2 flex items-center gap-2 text-sm">
                  <Avatar avatar={avatarOf(view, a.author)} seed={a.author ?? ''} size={24} />
                  <span className="font-bold">{a.author === me ? 'You' : nameOf(view, a.author)}</span>
                  <span className="text-subtle">· {a.voters?.length ?? 0} vote{a.voters?.length === 1 ? '' : 's'}</span>
                  {a.author && g.gained?.[a.author] ? <span className="ml-auto font-black text-accent animate-pop-in">+{g.gained[a.author]}</span> : null}
                  {i === 0 && (a.voters?.length ?? 0) > 0 && <span>👑</span>}
                </div>
              </div>
            ))}
          </div>
          <Scores view={view} scores={g.scores} />
          <HostBar view={view}>
            <Button onClick={() => act({ type: 'next' })}>{g.round >= g.rounds ? 'Final scores' : 'Next prompt'}</Button>
            <Button variant="outline" onClick={() => act({ type: 'finish' })}>Finish game</Button>
          </HostBar>
        </>
      )}
    </div>
  );
}
