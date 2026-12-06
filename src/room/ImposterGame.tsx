import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Send } from 'lucide-react';
import type { ImposterClue, ImposterView, RoomView } from '@shared/engine';
import { avatarOf, nameOf, useRoom } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, Waiting, accentOf } from './common';

const STEPS = [
  { phase: 'reveal', emoji: '🤫', label: 'Secret' },
  { phase: 'clues', emoji: '💬', label: 'Clues' },
  { phase: 'vote', emoji: '🗳️', label: 'Vote' },
  { phase: 'guess', emoji: '🎯', label: 'Guess' },
  { phase: 'result', emoji: '🏆', label: 'Result' },
] as const;

export default function ImposterGame({ view }: { view: RoomView }) {
  const g = view.game as ImposterView;
  const { act } = useRoom();
  const [clue, setClue] = useState('');
  const [guess, setGuess] = useState('');
  const color = accentOf(view);
  const me = view.me.id;
  const current = g.turnOrder[g.turn];
  const myTurn = g.phase === 'clues' && current === me;
  const isImposter = g.me.role === 'imposter';
  // The imposter never judges their own guess, even as host.
  const canJudge = g.canJudge || (view.me.isHost && g.imposterId !== me);

  let body: ReactNode;
  if (!g.me.inRound && g.phase !== 'result' && g.phase !== 'guess') {
    body = (
      <>
        <Waiting>You joined mid-round, so you'll play from the next round. Watch the clues closely! 👀</Waiting>
        {g.clues.length > 0 && <ClueBoard view={view} clues={g.clues} />}
      </>
    );
  } else if (g.phase === 'reveal') {
    body = (
      <>
        <SecretCard g={g} />
        <Button className="mt-4 w-full" disabled={g.me.ready} onClick={() => act({ type: 'ready' })}>
          {g.me.ready ? 'Waiting for the others…' : "I've seen it 👍"}
        </Button>
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.ready} /></div>
        <HostBar view={view}>
          <Button variant="outline" onClick={() => act({ type: 'startClues' })}>Start clues now</Button>
        </HostBar>
      </>
    );
  } else if (g.phase === 'clues') {
    const thisRound = g.clues.filter((c) => c.round === g.clueRound).map((c) => c.by);
    body = (
      <>
        <TurnStrip view={view} order={g.turnOrder} turn={g.turn} done={thisRound} />
        <div className="mt-4 flex flex-col items-center gap-3 rounded-3xl bg-surface p-5 text-center">
          <div className="relative">
            <span className="block rounded-full animate-glow"><Avatar avatar={avatarOf(view, current)} seed={current} size={72} /></span>
            <span className="absolute -right-2 -top-1 rounded-full bg-elevated px-2 py-1 text-lg leading-none animate-float">💬</span>
          </div>
          <Big>{myTurn ? 'Your turn: give a clue!' : `${nameOf(view, current)}'s turn`}</Big>
          {!myTurn && <TypingDots />}
          <p className="text-sm text-subtle">One word that hints at the secret, without giving it away.</p>
          {myTurn && (g.options.typedClues ? (
            <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); if (clue.trim()) { void act({ type: 'clue', text: clue.trim() }); setClue(''); } }}>
              <input value={clue} onChange={(e) => setClue(e.target.value)} maxLength={40} placeholder="Your clue" autoFocus aria-label="Your clue"
                className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink focus:outline-2 focus:outline-accent" />
              <Button type="submit" disabled={!clue.trim()} aria-label="Send clue"><Send size={20} /></Button>
            </form>
          ) : (
            <Button className="w-full" onClick={() => act({ type: 'clue' })}>I've said my clue 🗣️</Button>
          ))}
        </div>
        <ClueBoard view={view} clues={g.clues} />
        <PeekSecret g={g} />
        <HostBar view={view}>
          <Button variant="outline" onClick={() => act({ type: 'skipClue' })}>Skip {nameOf(view, current)}</Button>
          <Button onClick={() => act({ type: 'startVote' })}>Go to vote</Button>
        </HostBar>
      </>
    );
  } else if (g.phase === 'vote') {
    body = (
      <>
        <div className="text-center">
          <div className="text-5xl animate-wiggle">🕵️</div>
          <Big className="mt-1">Who's the imposter?</Big>
          <p className="mt-1 text-sm text-subtle">Check everyone's clues, then tap your suspect. {g.voted.length}/{g.players.length} voted</p>
        </div>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {g.players.filter((id) => id !== me).map((id, i) => (
            <SuspectCard key={id} view={view} id={id} clues={g.clues.filter((c) => c.by === id)} selected={g.me.vote === id}
              voted={g.voted.includes(id)} delay={i * 60} onClick={() => act({ type: 'vote', target: id })} />
          ))}
        </div>
        <PeekSecret g={g} />
        <HostBar view={view}>
          <Button variant="outline" onClick={() => act({ type: 'moreClues' })}>Another round of clues</Button>
          <Button disabled={g.voted.length === 0} onClick={() => act({ type: 'closeVote' })}>Close the vote</Button>
        </HostBar>
      </>
    );
  } else if (g.phase === 'guess') {
    body = (
      <>
        <div className="flex flex-col items-center rounded-3xl bg-surface p-6 text-center">
          <div className="relative">
            <Avatar avatar={avatarOf(view, g.imposterId)} seed={g.imposterId ?? ''} size={84} />
            <span className="absolute -bottom-1 -right-2 text-4xl animate-pop-in">🎭</span>
          </div>
          <div className="mt-3 rounded-full bg-bad/15 px-4 py-1 text-sm font-extrabold uppercase tracking-widest text-bad animate-stamp">Caught!</div>
          <Big className="mt-3">{isImposter ? 'You were caught!' : `${nameOf(view, g.imposterId)} is the imposter`}</Big>
          <p className="mt-2 text-subtle">{isImposter ? 'Guess the secret word to steal a point back. 🎯' : 'Can they guess the word? 🎯'}</p>
          {!isImposter && g.word && <div className="mt-3 text-subtle">The word is <b className="text-ink">{g.word}</b></div>}
        </div>

        {isImposter && (
          g.guessText ? (
            <p className="mt-4 text-center text-subtle">You guessed <b className="text-ink">“{g.guessText}”</b>. The crew is checking… ⏳</p>
          ) : (
            <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (guess.trim()) void act({ type: 'guessWord', text: guess.trim() }); }}>
              <input value={guess} onChange={(e) => setGuess(e.target.value)} maxLength={40} placeholder="Type your guess, or say it out loud" aria-label="Your guess"
                className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink focus:outline-2 focus:outline-accent" />
              <Button type="submit" disabled={!guess.trim()}>Guess</Button>
            </form>
          )
        )}
        {!isImposter && g.guessText && (
          <div className="mt-4 flex items-center justify-center gap-2 animate-pop-in">
            <Avatar avatar={avatarOf(view, g.imposterId)} seed={g.imposterId ?? ''} size={32} />
            <span className="rounded-2xl rounded-bl-md bg-elevated px-4 py-2.5 text-lg font-bold">“{g.guessText}”</span>
          </div>
        )}
        {canJudge ? (
          <div className="mt-5 rounded-3xl border border-dashed border-line p-4">
            <p className="mb-3 text-center font-bold">Did they get the word?</p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="good" onClick={() => act({ type: 'imposterGuess', right: true })}>✅ They got it</Button>
              <Button variant="bad" onClick={() => act({ type: 'imposterGuess', right: false })}>❌ Wrong</Button>
            </div>
          </div>
        ) : !isImposter && <Waiting>The crew is deciding…</Waiting>}
      </>
    );
  } else {
    body = <Result view={view} g={g} color={color} />;
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <span className="rounded-full bg-surface px-3 py-1 text-sm font-bold text-subtle">Round {g.round}</span>
        <PhaseTrack phase={g.phase} caught={g.phase === 'guess' || g.caught === true} color={color} />
      </div>
      {g.me.inRound && g.phase !== 'result' && g.phase !== 'guess' && g.phase !== 'reveal' && (
        <div className="mb-3 flex items-center justify-center gap-1.5 text-xs text-faint"><EyeOff size={13} /> Keep your screen to yourself</div>
      )}
      {body}
    </div>
  );
}

/** Where we are in the round, as a row of pictures. */
function PhaseTrack({ phase, caught, color }: { phase: ImposterView['phase']; caught: boolean; color: string }) {
  const steps = STEPS.filter((s) => s.phase !== 'guess' || caught);
  const at = steps.findIndex((s) => s.phase === phase);
  return (
    <ol className="flex items-center gap-1" aria-label={`Step ${at + 1} of ${steps.length}: ${steps[at]?.label}`}>
      {steps.map((s, i) => (
        <li key={s.phase} className="flex items-center gap-1">
          {i > 0 && <span className={`h-0.5 w-2.5 rounded-full sm:w-4 ${i <= at ? '' : 'bg-line'}`} style={i <= at ? { background: color } : undefined} />}
          <span title={s.label}
            className={`inline-flex items-center justify-center rounded-full transition-all ${i === at ? 'size-9 text-lg animate-pop-in' : 'size-7 text-sm'} ${i < at ? 'opacity-60' : i > at ? 'opacity-30 grayscale' : ''}`}
            style={i === at ? { background: `${color}33`, boxShadow: `0 0 0 2px ${color}` } : { background: 'var(--color-surface)' }}>
            {s.emoji}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Hold to flip the card and see your secret; let go and it hides again. */
function SecretCard({ g }: { g: ImposterView }) {
  const [peek, setPeek] = useState(false);
  const imposter = g.me.role === 'imposter';
  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="Hold to see your secret"
      onPointerDown={() => setPeek(true)}
      onPointerUp={() => setPeek(false)}
      onPointerLeave={() => setPeek(false)}
      onPointerCancel={() => setPeek(false)}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPeek(true)}
      onKeyUp={() => setPeek(false)}
      onContextMenu={(e) => e.preventDefault()}
      className="cursor-pointer touch-none select-none"
    >
      {peek ? (
        <div key="back" className={`flex min-h-56 flex-col items-center justify-center rounded-3xl p-6 text-center animate-flip-in ${imposter ? 'bg-bad/15' : 'bg-surface'}`}>
          {imposter ? (
            <>
              <div className="text-6xl animate-wiggle">🎭</div>
              <Big className="mt-2 text-bad">You're the imposter</Big>
              <p className="mt-2 text-subtle">{g.me.category ? <>Category: <b className="text-ink">{g.me.category}</b>. Blend in!</> : 'Blend in and work out the word.'}</p>
            </>
          ) : (
            <>
              <span className="rounded-full bg-elevated px-3 py-1 text-sm font-bold text-subtle">{g.me.category}</span>
              <div className="mt-3 text-4xl font-black tracking-tight">{g.me.word}</div>
              <p className="mt-3 text-subtle">🕵️ One of you doesn't know this word.</p>
            </>
          )}
        </div>
      ) : (
        <div key="front" className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line bg-[repeating-linear-gradient(45deg,transparent,transparent_12px,rgb(255_255_255/0.025)_12px,rgb(255_255_255/0.025)_24px)] p-6 text-center text-subtle animate-flip-in">
          <div className="text-5xl animate-float">🤫</div>
          <span className="flex items-center gap-2 text-lg font-bold text-ink"><Eye size={20} /> Hold to see your secret</span>
          Keep it hidden from the others
        </div>
      )}
    </div>
  );
}

function PeekSecret({ g }: { g: ImposterView }) {
  if (!g.me.inRound) return null;
  return (
    <details className="mt-4 text-sm text-subtle">
      <summary className="cursor-pointer text-center">Forgot your secret? Peek again</summary>
      <div className="mt-2"><SecretCard g={g} /></div>
    </details>
  );
}

/** Everyone in speaking order: ✓ done this round, glowing ring for whose turn it is. */
function TurnStrip({ view, order, turn, done }: { view: RoomView; order: string[]; turn: number; done: string[] }) {
  return (
    <div className="flex items-start justify-center gap-2 overflow-x-auto pb-1" aria-label="Speaking order">
      {order.map((id, i) => (
        <div key={id} className={`flex w-14 shrink-0 flex-col items-center gap-1 ${i === turn ? '' : done.includes(id) ? 'opacity-70' : 'opacity-45'}`}>
          <span className="relative">
            <span className={`block rounded-full ${i === turn ? 'ring-4 ring-accent' : ''}`}><Avatar avatar={avatarOf(view, id)} seed={id} size={40} /></span>
            {done.includes(id) && <span className="absolute -bottom-1 -right-1 rounded-full bg-good p-0.5 text-on-accent animate-pop-in"><Check size={12} strokeWidth={4} /></span>}
          </span>
          <span className="w-full truncate text-center text-[11px] font-semibold">{id === view.me.id ? 'You' : nameOf(view, id)}</span>
        </div>
      ))}
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1 rounded-full bg-elevated px-3 py-2" aria-label="Thinking of a clue">
      {[0, 1, 2].map((i) => <span key={i} className="size-2 rounded-full bg-subtle animate-typing" style={{ animationDelay: `${i * 160}ms` }} />)}
    </span>
  );
}

/** All clues so far, grouped by clue round, as chat bubbles. */
function ClueBoard({ view, clues }: { view: RoomView; clues: ImposterClue[] }) {
  if (!clues.length) return <p className="mt-5 text-center text-sm text-faint">Clues will appear here as people give them.</p>;
  const rounds = [...new Set(clues.map((c) => c.round))];
  return (
    <div className="mt-5 grid gap-4" aria-label="Clues so far">
      {rounds.map((r) => (
        <section key={r}>
          <div className="mb-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-faint">
            <span className="h-px flex-1 bg-line" />Clue round {r}<span className="h-px flex-1 bg-line" />
          </div>
          <ul className="grid gap-2">
            {clues.filter((c) => c.round === r).map((c, i) => (
              <li key={`${c.by}-${i}`} className="flex items-end gap-2 animate-slide-up" style={{ animationDelay: `${i * 40}ms` }}>
                <Avatar avatar={avatarOf(view, c.by)} seed={c.by} size={32} />
                <div className="min-w-0">
                  <div className="mb-0.5 ml-1 text-xs font-semibold text-faint">{c.by === view.me.id ? 'You' : nameOf(view, c.by)}</div>
                  <div className={`rounded-2xl rounded-bl-md px-4 py-2.5 ${c.text ? 'bg-elevated text-lg font-bold' : 'bg-surface text-sm italic text-subtle'}`}>
                    {c.text ? `“${c.text}”` : '🗣️ said it out loud'}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** A player to vote for, with all their clues so the choice is easy. */
function SuspectCard({ view, id, clues, selected, voted, delay, onClick }: {
  view: RoomView; id: string; clues: ImposterClue[]; selected: boolean; voted: boolean; delay: number; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`relative flex items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[0.98] animate-slide-up ${selected ? 'border-accent bg-accent/15' : 'border-line bg-surface hover:bg-elevated'}`}
      style={{ animationDelay: `${delay}ms` }}>
      <Avatar avatar={avatarOf(view, id)} seed={id} size={48} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 text-lg font-bold">
          <span className="truncate">{nameOf(view, id)}</span>
          {voted && <Check size={15} className="shrink-0 text-good" aria-label="has voted" />}
        </span>
        <span className="mt-1 flex flex-wrap gap-1">
          {clues.length === 0 && <span className="text-sm text-faint">No clue given</span>}
          {clues.map((c, i) => (
            <span key={i} className="rounded-lg bg-elevated px-2 py-0.5 text-sm text-subtle">{c.text ? `“${c.text}”` : '🗣️'}</span>
          ))}
        </span>
      </span>
      {selected && <span className="absolute -right-2 -top-2 rounded-full bg-accent px-2 py-0.5 text-xs font-black text-on-accent animate-stamp">YOUR VOTE</span>}
    </button>
  );
}

function Result({ view, g, color }: { view: RoomView; g: ImposterView; color: string }) {
  const { act } = useRoom();
  const me = view.me.id;
  const escaped = !g.imposterLeft && (!g.caught || g.imposterGuess === 'right');
  const [emoji, headline] = g.imposterLeft
    ? ['🏃', 'The imposter left the room!']
    : g.caught
      ? g.imposterGuess === 'right' ? ['😈', 'Caught, but they guessed the word!'] : ['🎉', 'Caught! And they missed the word.']
      : g.accused ? ['😬', `Wrong! ${nameOf(view, g.accused)} was innocent.`] : ['🤝', 'Tied vote: the imposter slips away!'];
  return (
    <>
      <div className="flex flex-col items-center rounded-3xl bg-surface p-6 text-center">
        <div className="text-sm font-semibold text-subtle">The imposter was</div>
        <div className="relative mt-3 animate-pop-in">
          <Avatar avatar={avatarOf(view, g.imposterId)} seed={g.imposterId ?? ''} size={88} />
          <span className="absolute -bottom-1 -right-2 text-4xl">🎭</span>
        </div>
        <Big className="mt-2 text-bad">{nameOf(view, g.imposterId)}{g.imposterId === me ? ' (you!)' : ''}</Big>
        {!g.imposterLeft && (
          <div className={`mt-2 rounded-full px-4 py-1 text-sm font-extrabold uppercase tracking-widest animate-stamp ${escaped ? 'bg-bad/15 text-bad' : 'bg-good/15 text-good'}`}
            style={{ animationDelay: '250ms' }}>
            {escaped ? 'Imposter wins' : 'Crew wins'}
          </div>
        )}
        <div className="mt-4 text-subtle">The word was</div>
        <div className="text-3xl font-black animate-slide-up" style={{ animationDelay: '350ms' }}>{g.word}</div>
        {g.guessText && <div className="mt-1 text-sm text-subtle">Imposter's guess: “{g.guessText}”</div>}
        <div className="mt-4 text-xl font-extrabold animate-slide-up" style={{ color, animationDelay: '450ms' }}>{emoji} {headline}</div>
      </div>
      {g.votes && Object.keys(g.votes).length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-widest text-faint">Who voted for whom</div>
          <ul className="grid gap-1.5">
            {Object.entries(g.votes).map(([voter, target], i) => (
              <li key={voter} className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-2 text-sm animate-slide-up" style={{ animationDelay: `${500 + i * 60}ms` }}>
                <Avatar avatar={avatarOf(view, voter)} seed={voter} size={26} />
                <span className="truncate font-semibold">{nameOf(view, voter)}</span>
                <ArrowRight size={16} className="shrink-0 text-faint" />
                <Avatar avatar={avatarOf(view, target)} seed={target} size={26} />
                <span className={`truncate font-semibold ${target === g.imposterId ? 'text-good' : ''}`}>{nameOf(view, target)}</span>
                {target === g.imposterId && <span className="ml-auto">🎯</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Scores view={view} scores={g.scores} />
      <HostBar view={view}>
        <Button onClick={() => act({ type: 'nextRound' })}>Next round</Button>
      </HostBar>
    </>
  );
}
