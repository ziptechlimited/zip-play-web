import { Crown } from 'lucide-react';
import type { MostLikelyView, RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, accentOf } from './common';

export default function MostLikelyGame({ view }: { view: RoomView }) {
  const g = view.game as MostLikelyView;
  const { act } = useRoom();
  const color = accentOf(view);
  const canVote = g.players.includes(view.me.id);

  if (g.phase === 'final') {
    return (
      <div>
        <Big>That's a wrap!</Big>
        <Scores view={view} scores={g.titles} label="Titles won" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-3 text-sm text-subtle">Prompt {g.round} of {g.rounds}</div>
      <Big>{g.prompt}</Big>
      {g.phase === 'vote' ? (
        <>
          {canVote ? (
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              {g.players.map((id) => (
                <button key={id} type="button" onClick={() => act({ type: 'vote', target: id })}
                  className={`min-h-16 rounded-2xl border-2 px-3 text-lg font-bold ${g.myVote === id ? 'border-accent bg-accent/20' : 'border-line bg-surface'}`}>
                  {nameOf(view, id)}{id === view.me.id ? ' (you)' : ''}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-6 text-center text-subtle">You'll vote from the next prompt.</p>
          )}
          <p className="mt-4 text-center text-sm text-subtle">Votes are anonymous. {g.voted.length}/{g.players.length} voted</p>
          <div className="mt-3"><PlayerChips view={view} ids={g.players} done={g.voted} /></div>
          <HostBar view={view}>
            <Button disabled={g.voted.length === 0} onClick={() => act({ type: 'closeVote' })}>Reveal now</Button>
            <Button variant="outline" onClick={() => act({ type: 'finish' })}>Finish game</Button>
          </HostBar>
        </>
      ) : (
        <>
          <div className="mt-6 grid gap-2">
            {(g.tally ?? []).map((t, i) => {
              const max = g.tally![0].count;
              return (
                <div key={t.id} className="relative overflow-hidden rounded-2xl bg-surface px-4 py-3">
                  <div className="absolute inset-y-0 left-0 opacity-25" style={{ width: `${(t.count / max) * 100}%`, background: color }} />
                  <div className="relative flex items-center gap-2">
                    {t.count === max && <Crown size={18} style={{ color }} />}
                    <span className="flex-1 font-bold">{nameOf(view, t.id)}</span>
                    <span className="font-black">{t.count} vote{t.count === 1 ? '' : 's'}</span>
                  </div>
                  {i === 0 && <span className="sr-only">winner</span>}
                </div>
              );
            })}
          </div>
          <Scores view={view} scores={g.titles} label="Titles won" />
          <HostBar view={view}>
            <Button onClick={() => act({ type: 'next' })}>{g.round >= g.rounds ? 'See results' : 'Next prompt'}</Button>
          </HostBar>
        </>
      )}
    </div>
  );
}
