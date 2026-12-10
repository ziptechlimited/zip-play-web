import { useState } from 'react';
import { Flame, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { HotTakesView, RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, accentOf } from './common';

export default function HotTakesGame({ view }: { view: RoomView }) {
  const g = view.game as HotTakesView;
  const { act } = useRoom();
  const color = accentOf(view);
  const [agree, setAgree] = useState<boolean | null>(null);

  if (g.phase === 'final') return <div><Big>Who reads the room best?</Big><Scores view={view} scores={g.scores} /></div>;

  const take = (
    <div className="rounded-3xl p-6 text-center" style={{ background: `${color}1f` }}>
      <Flame className="mx-auto mb-2" style={{ color }} />
      <Big>{g.take}</Big>
    </div>
  );

  if (g.phase === 'reveal') {
    const total = (g.agree ?? 0) + (g.disagree ?? 0);
    const pct = total ? Math.round(((g.agree ?? 0) / total) * 100) : 0;
    return (
      <div>
        <div className="text-sm text-subtle">Take {g.round} of {g.rounds}</div>
        <div className="mt-2">{take}</div>
        <div className="mt-5 flex h-12 overflow-hidden rounded-2xl font-black text-on-accent">
          <div className="flex items-center justify-center bg-good" style={{ width: `${Math.max(pct, 8)}%` }}>{g.agree}</div>
          <div className="flex flex-1 items-center justify-center bg-bad">{g.disagree}</div>
        </div>
        <div className="mt-1 flex justify-between text-sm text-subtle"><span>Agree {pct}%</span><span>Disagree {100 - pct}%</span></div>
        <p className="mt-4 text-center text-lg font-bold">
          {g.majority === null ? "It's a perfect split!" : `Most people ${g.majority ? 'agree' : 'disagree'}.`}
          {g.minority && g.minority.length > 0 && <> {g.minority.map((p) => nameOf(view, p)).join(', ')}: defend yourselves!</>}
        </p>
        <p className="mt-1 text-center" style={{ color }}>{g.gained?.[view.me.id] ? 'You read the room: +1' : 'You misread the room this time.'}</p>
        <Scores view={view} scores={g.scores} />
        <HostBar view={view}><Button onClick={() => { setAgree(null); void act({ type: 'next' }); }}>{g.round >= g.rounds ? 'Final scores' : 'Next take'}</Button></HostBar>
      </div>
    );
  }

  const voted = g.myVote !== null;
  return (
    <div>
      <div className="text-sm text-subtle">Take {g.round} of {g.rounds}</div>
      <div className="mt-2">{take}</div>
      {voted ? (
        <p className="mt-5 text-center text-subtle">Voted! Waiting for the others…</p>
      ) : !view.me.inRound ? (
        <p className="mt-5 text-center text-subtle">Watching this one: you'll vote from the next take.</p>
      ) : agree === null ? (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button variant="good" className="flex h-20 items-center justify-center gap-2 text-xl" onClick={() => setAgree(true)}><ThumbsUp />Agree</Button>
          <Button variant="bad" className="flex h-20 items-center justify-center gap-2 text-xl" onClick={() => setAgree(false)}><ThumbsDown />Disagree</Button>
        </div>
      ) : (
        <div className="mt-5">
          <p className="text-center font-bold">What will most people say?</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Button variant="outline" onClick={() => act({ type: 'vote', agree, predict: true })}>Most agree</Button>
            <Button variant="outline" onClick={() => act({ type: 'vote', agree, predict: false })}>Most disagree</Button>
          </div>
          <button type="button" className="mt-2 w-full text-sm text-subtle" onClick={() => setAgree(null)}>Change my vote</button>
        </div>
      )}
      <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.voted} /></div>
      <HostBar view={view}>
        <Button disabled={g.voted.length === 0} onClick={() => act({ type: 'closeVote' })}>Reveal now</Button>
        <Button variant="outline" onClick={() => act({ type: 'finish' })}>Finish</Button>
      </HostBar>
    </div>
  );
}
