import { useEffect, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { gameName, type GroupType } from '@shared/engine';
import { GROUP_COLOR, findGame } from '../lib/content';
import { gameIcon } from './icons';

/** "Rules" button for any game screen: opens the how-to-play sheet. */
export function RulesButton({ gameId, group, className = '' }: { gameId: string | null | undefined; group: GroupType; className?: string }) {
  const [open, setOpen] = useState(false);
  if (!gameId || !findGame(gameId)) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="How to play"
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm font-semibold text-subtle hover:bg-surface hover:text-ink ${className}`}>
        <BookOpen size={18} /><span className="hidden sm:inline">Rules</span>
      </button>
      {open && <RulesSheet gameId={gameId} group={group} onClose={() => setOpen(false)} />}
    </>
  );
}

export function RulesSheet({ gameId, group, onClose }: { gameId: string; group: GroupType; onClose: () => void }) {
  const game = findGame(gameId);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);
  if (!game) return null;
  const Icon = gameIcon(game.id);
  const color = GROUP_COLOR[group];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 animate-fade-in sm:items-center sm:p-5" role="dialog" aria-modal="true"
      aria-label={`How to play ${gameName(game, group)}`} onClick={onClose}>
      <div className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-surface p-5 pb-8 animate-sheet-up sm:rounded-3xl sm:animate-pop-in"
        onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-line sm:hidden" />
        <div className="flex items-start gap-4">
          <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-2xl animate-float" style={{ background: `${color}29`, color }}>
            <Icon size={34} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold uppercase tracking-[0.14em] text-faint">How to play</div>
            <h2 className="text-2xl font-extrabold leading-tight">{gameName(game, group)}</h2>
            <p className="mt-1 text-subtle">{game.tagline}</p>
          </div>
          <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 -mt-2 rounded-full p-2 text-subtle hover:bg-elevated"><X /></button>
        </div>
        <ol className="mt-5 grid gap-2.5">
          {game.howToPlay.map((step, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-elevated p-3.5 animate-slide-up" style={{ animationDelay: `${80 + i * 70}ms` }}>
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-black text-on-accent" style={{ background: color }}>{i + 1}</span>
              <span className="pt-1 leading-snug">{step}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onClose} className="mt-5 w-full rounded-2xl py-3.5 font-extrabold text-on-accent" style={{ background: color }}>Got it</button>
      </div>
    </div>
  );
}
