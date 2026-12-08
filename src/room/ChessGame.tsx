import { useState } from 'react';
import { Flag, Handshake } from 'lucide-react';
import type { ChessMove, ChessView, RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { GameOver, TurnLine } from './table';

/** Solid glyphs for both sides (coloured by CSS); ︎ keeps them as text, not emoji. */
const GLYPH: Record<string, string> = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
const VALUE: Record<string, number> = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
const START_COUNT: Record<string, number> = { P: 8, N: 2, B: 2, R: 2, Q: 1, K: 1 };

export function Piece({ code, size = '1em' }: { code: string; size?: string }) {
  if (!code) return null;
  const white = code[0] === 'w';
  return (
    <span aria-hidden className="leading-none select-none" style={{
      fontSize: size, color: white ? '#fafafa' : '#18181b',
      textShadow: white ? '0 0 1px #000, 0 0 1px #000, 0 1px 2px rgb(0 0 0 / 0.5)' : '0 0 1px #fff, 0 1px 1px rgb(255 255 255 / 0.4)',
      fontFamily: '"Segoe UI Symbol", "Noto Sans Symbols 2", "DejaVu Sans", "Apple Symbols", sans-serif',
    }}>{GLYPH[code[1]]}{'︎'}</span>
  );
}

const sqName = (sq: number) => 'abcdefgh'[sq % 8] + (Math.floor(sq / 8) + 1);

/** Pieces a side has lost (compared with the starting set). */
function captured(board: string[], color: 'w' | 'b'): string[] {
  const out: string[] = [];
  for (const kind of ['Q', 'R', 'B', 'N', 'P']) {
    const left = board.filter((p) => p === color + kind).length;
    for (let i = left; i < START_COUNT[kind]; i++) out.push(color + kind);
  }
  return out;
}

export default function ChessGame({ view }: { view: RoomView }) {
  const g = view.game as ChessView;
  const { act } = useRoom();
  const [from, setFrom] = useState<number | null>(null);
  const [promo, setPromo] = useState<{ from: number; to: number } | null>(null);
  const flip = g.myColor === 'b';
  const targets = from === null ? [] : g.moves.filter((m) => m.from === from);
  const kingInCheck = g.check ? g.board.indexOf(g.turn + 'K') : -1;
  const over = g.status !== 'playing';
  const meWhite = g.myColor ?? 'w';

  const tap = (sq: number) => {
    if (over || !g.moves.length) return;
    const options = targets.filter((m) => m.to === sq);
    if (from !== null && options.length) {
      if (options.length > 1) return setPromo({ from, to: sq });
      void act({ type: 'move', from, to: sq });
      return setFrom(null);
    }
    setFrom(g.moves.some((m) => m.from === sq) ? sq : null);
  };

  const squares = Array.from({ length: 64 }, (_, i) => {
    const row = Math.floor(i / 8);
    const col = i % 8;
    return flip ? row * 8 + (7 - col) : (7 - row) * 8 + col;
  });
  const lost = (c: 'w' | 'b') => captured(g.board, c);
  const material = (c: 'w' | 'b') => lost(c === 'w' ? 'b' : 'w').reduce((n, p) => n + VALUE[p[1]], 0);
  const lead = material(meWhite) - material(meWhite === 'w' ? 'b' : 'w');

  const PlayerBar = ({ color }: { color: 'w' | 'b' }) => {
    const id = color === 'w' ? g.white : g.black;
    const active = !over && g.turn === color;
    const diff = color === meWhite ? lead : -lead;
    return (
      <div className={`flex items-center gap-2 rounded-2xl px-3 py-2 transition ${active ? 'bg-accent/15' : ''}`}>
        <span className={`rounded-full ${active ? 'animate-glow' : ''}`}><Avatar avatar={view.players.find((p) => p.id === id)?.avatar} seed={id} size={32} /></span>
        <span className="font-bold">{id === view.me.id ? 'You' : nameOf(view, id)}</span>
        <span className="text-xs text-faint">{color === 'w' ? 'White' : 'Black'}</span>
        <span className="ml-auto flex items-center gap-0.5 text-lg">
          {lost(color === 'w' ? 'b' : 'w').map((p, i) => <Piece key={i} code={p} size="0.95em" />)}
          {diff > 0 && <span className="ml-1 text-xs font-bold text-subtle">+{diff}</span>}
        </span>
      </div>
    );
  };

  return (
    <div>
      <PlayerBar color={flip ? 'w' : 'b'} />
      <div className="relative mx-auto my-2 grid aspect-square w-full max-w-[min(100%,520px)] grid-cols-8 grid-rows-8 overflow-hidden rounded-xl shadow-xl" role="grid" aria-label="Chess board">
        {squares.map((sq) => {
          const light = (Math.floor(sq / 8) + (sq % 8)) % 2 === 1;
          const isTarget = targets.some((m) => m.to === sq);
          const isLast = g.last && (g.last.from === sq || g.last.to === sq);
          const piece = g.board[sq];
          return (
            <button key={sq} type="button" onClick={() => tap(sq)} aria-label={`${sqName(sq)}${piece ? ` ${piece}` : ''}`}
              className="relative flex items-center justify-center"
              style={{ background: sq === from ? '#f6e05e' : isLast ? (light ? '#f3e8a3' : '#c9b458') : light ? '#eeeed2' : '#769656' }}>
              {sq === kingInCheck && <span className="absolute inset-1 rounded-full bg-red-500/60 blur-[2px]" />}
              {piece && <span key={piece + sq} className={isLast && g.last?.to === sq ? 'animate-pop-in' : ''}><Piece code={piece} size="min(9vw, 46px)" /></span>}
              {isTarget && (piece
                ? <span className="absolute inset-0.5 rounded-full border-4 border-black/25" />
                : <span className="absolute size-[28%] rounded-full bg-black/25" />)}
              {(flip ? sq % 8 === 7 : sq % 8 === 0) && <span className="absolute left-0.5 top-0 text-[9px] font-bold" style={{ color: light ? '#769656' : '#eeeed2' }}>{Math.floor(sq / 8) + 1}</span>}
              {(flip ? sq < 8 + 56 && sq >= 56 : sq < 8) && <span className="absolute bottom-0 right-0.5 text-[9px] font-bold" style={{ color: light ? '#769656' : '#eeeed2' }}>{'abcdefgh'[sq % 8]}</span>}
            </button>
          );
        })}
        {promo && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 animate-fade-in">
            <div className="rounded-2xl bg-surface p-4 text-center">
              <div className="mb-3 font-bold">Promote to…</div>
              <div className="flex gap-2">
                {(['q', 'r', 'b', 'n'] as ChessMove['promo'][]).map((p) => (
                  <button key={p} type="button" aria-label={`Promote to ${p}`} className="rounded-xl bg-elevated px-3 py-2 hover:bg-accent/30"
                    onClick={() => { void act({ type: 'move', from: promo.from, to: promo.to, promo: p }); setPromo(null); setFrom(null); }}>
                    <Piece code={meWhite + p!.toUpperCase()} size="40px" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
      <PlayerBar color={flip ? 'b' : 'w'} />

      {!over && (
        <div className="mt-2">
          {g.check && <p className="text-center text-lg font-extrabold text-bad animate-wiggle">Check!</p>}
          <TurnLine view={view} turn={g.turn === 'w' ? g.white : g.black} doing="thinking" />
          {g.myColor && (
            <div className="mt-3 flex justify-center gap-2">
              {g.drawOffer && g.drawOffer !== view.me.id ? (
                <Button variant="good" className="!min-h-11 text-sm" onClick={() => act({ type: 'acceptDraw' })}><span className="inline-flex items-center gap-2"><Handshake size={16} /> Accept draw</span></Button>
              ) : (
                <Button variant="outline" className="!min-h-11 text-sm" disabled={!!g.drawOffer} onClick={() => act({ type: 'offerDraw' })}>
                  <span className="inline-flex items-center gap-2"><Handshake size={16} /> {g.drawOffer ? 'Draw offered' : 'Offer draw'}</span>
                </Button>
              )}
              <Button variant="outline" className="!min-h-11 text-sm" onClick={() => confirm('Resign this game?') && act({ type: 'resign' })}>
                <span className="inline-flex items-center gap-2"><Flag size={16} /> Resign</span>
              </Button>
            </div>
          )}
        </div>
      )}

      {g.history.length > 0 && (
        <ol className="mt-4 flex flex-wrap gap-x-3 gap-y-1 rounded-2xl bg-surface p-3 font-mono text-sm text-subtle" aria-label="Moves">
          {Array.from({ length: Math.ceil(g.history.length / 2) }, (_, i) => (
            <li key={i}><span className="text-faint">{i + 1}.</span> {g.history[2 * i]} {g.history[2 * i + 1] ?? ''}</li>
          ))}
        </ol>
      )}

      {over && (
        <GameOver view={view} emoji={g.winner ? (g.winner === view.me.id ? '🏆' : '♚') : '🤝'}
          title={g.winner ? `${g.winner === view.me.id ? 'You win' : `${nameOf(view, g.winner)} wins`}${g.status === 'checkmate' ? ' by checkmate!' : g.status === 'resigned' ? ': resignation' : '!'}`
            : g.status === 'stalemate' ? 'Stalemate: a draw' : 'Draw'}>
          <p className="mt-1 text-subtle">
            {g.status === 'draw' && ({ fifty: '50 moves without a capture or pawn move.', repetition: 'The same position three times.', material: 'Not enough pieces left to checkmate.', agreed: 'Both players agreed.' } as Record<string, string>)[g.drawReason ?? ''] }
            {g.status === 'left' && 'The other player left.'}
          </p>
        </GameOver>
      )}
    </div>
  );
}
