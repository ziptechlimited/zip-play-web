import type { ReactNode } from 'react';
import { Check, Crown } from 'lucide-react';
import type { RoomView } from '@shared/engine';
import { GROUP_COLOR } from '../lib/content';
import { avatarOf, nameOf } from '../lib/room';
import { Avatar } from '../components/Avatar';

export const accentOf = (v: RoomView) => GROUP_COLOR[v.group];

/** Player chips; `done` marks who has acted (voted, written…). */
export function PlayerChips({ view, ids, done = [], highlight }: { view: RoomView; ids: string[]; done?: string[]; highlight?: string | null }) {
  return (
    <div className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const p = view.players.find((x) => x.id === id);
        const isDone = done.includes(id);
        return (
          <span key={id}
            className={`inline-flex items-center gap-1.5 rounded-xl border py-1 pl-1 pr-3 text-sm font-semibold ${id === highlight ? 'border-accent bg-accent/20' : 'border-line bg-surface'} ${p && !p.connected ? 'opacity-50' : ''}`}>
            <Avatar avatar={p?.avatar} seed={id} size={24} />
            {isDone && <Check size={14} className="text-good" />}
            {nameOf(view, id)}{id === view.me.id ? ' (you)' : ''}
          </span>
        );
      })}
    </div>
  );
}

export function Waiting({ children }: { children: ReactNode }) {
  return <p className="text-center text-subtle">{children}</p>;
}

/** Bottom bar with host-only controls. Hidden for guests. */
export function HostBar({ view, children }: { view: RoomView; children: ReactNode }) {
  if (!view.me.isHost) return null;
  return (
    <div className="mt-6 rounded-3xl border border-dashed border-line p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-faint"><Crown size={14} /> Host controls</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Scores({ view, scores, label = 'Scores' }: { view: RoomView; scores: Record<string, number>; label?: string }) {
  const rows = Object.entries(scores)
    .filter(([id]) => view.players.some((p) => p.id === id))
    .sort((a, b) => b[1] - a[1]);
  return (
    <div className="mt-5">
      <div className="mb-2 text-xs font-extrabold uppercase tracking-widest text-faint">{label}</div>
      <div className="grid gap-1.5">
        {rows.map(([id, n], i) => (
          <div key={id} className="flex items-center gap-3 rounded-2xl bg-surface px-4 py-2.5">
            <span className="w-5 text-subtle">{i + 1}</span>
            <Avatar avatar={avatarOf(view, id)} seed={id} size={32} />
            <span className="flex-1 font-bold">{nameOf(view, id)}{id === view.me.id ? ' (you)' : ''}</span>
            <span className="text-lg font-black" style={{ color: accentOf(view) }}>{n}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** A big tappable "vote for this person" button. */
export function PlayerVote({ view, id, selected, onClick, you = false }: { view: RoomView; id: string; selected: boolean; onClick: () => void; you?: boolean }) {
  return (
    <button type="button" onClick={onClick}
      className={`flex min-h-16 items-center gap-2.5 rounded-2xl border-2 px-3 py-2 text-left text-lg font-bold ${selected ? 'border-accent bg-accent/20' : 'border-line bg-surface'}`}>
      <Avatar avatar={avatarOf(view, id)} seed={id} size={40} />
      <span className="min-w-0 flex-1 break-words">{nameOf(view, id)}{you ? ' (you)' : ''}</span>
    </button>
  );
}

export function Big({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`text-center text-[clamp(26px,7vw,36px)] font-extrabold leading-tight ${className}`}>{children}</div>;
}
