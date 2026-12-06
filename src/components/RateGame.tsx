import { useState } from 'react';
import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { GroupType } from '@shared/engine';
import { hasRated, rate } from '../lib/stats';

/** "Did you enjoy it?" 👍/👎, once per play. Feeds recommendations. */
export function RateGame({ playId, gameId, group, title }: { playId: string | null; gameId: string; group: GroupType; title?: string }) {
  const [done, setDone] = useState(() => (playId ? hasRated(playId) : true));
  const [voted, setVoted] = useState<1 | -1 | null>(null);
  if (!playId) return null;
  if (done) {
    return (
      <p className="mt-4 text-center text-sm text-subtle">
        Thanks for rating!{voted === -1 && <> <Link to="/feedback?kind=experience" className="font-semibold text-accent">Tell us what to fix</Link></>}
      </p>
    );
  }
  const vote = (v: 1 | -1) => {
    rate({ playId, gameId, group, vote: v });
    setVoted(v);
    setDone(true);
  };
  return (
    <div className="mt-5 flex items-center justify-center gap-3 rounded-2xl bg-surface px-4 py-3">
      <span className="font-semibold">{title ?? 'Did you enjoy it?'}</span>
      <button type="button" aria-label="Thumbs up" onClick={() => vote(1)} className="rounded-xl bg-good/15 p-2.5 text-good hover:bg-good/25"><ThumbsUp size={20} /></button>
      <button type="button" aria-label="Thumbs down" onClick={() => vote(-1)} className="rounded-xl bg-bad/15 p-2.5 text-bad hover:bg-bad/25"><ThumbsDown size={20} /></button>
    </div>
  );
}
