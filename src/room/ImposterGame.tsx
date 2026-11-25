import { useState } from 'react';
import { Eye, EyeOff, VenetianMask } from 'lucide-react';
import type { ImposterView, RoomView } from '@shared/engine';
import { nameOf, useRoom } from '../lib/room';
import { Button } from '../components/ui';
import { Big, HostBar, PlayerChips, Scores, Waiting, accentOf } from './common';

export default function ImposterGame({ view }: { view: RoomView }) {
  const g = view.game as ImposterView;
  const { act } = useRoom();
  const [peek, setPeek] = useState(false);
  const [clue, setClue] = useState('');
  const color = accentOf(view);
  const me = view.me.id;
  const myTurn = g.phase === 'clues' && g.turnOrder[g.turn] === me;

  const secret = (
    <div className="rounded-3xl bg-surface p-6 text-center">
      {g.me.role === 'imposter' ? (
        <>
          <VenetianMask size={56} className="mx-auto text-bad" />
          <Big className="mt-2 text-bad">You're the imposter</Big>
          <p className="mt-2 text-subtle">{g.me.category ? <>Category: <b className="text-ink">{g.me.category}</b>. Blend in!</> : 'Blend in and work out the word.'}</p>
        </>
      ) : (
        <>
          <div className="text-subtle">{g.me.category}</div>
          <Big className="mt-1" >{g.me.word}</Big>
          <p className="mt-2 text-subtle">One of you doesn't know this word.</p>
        </>
      )}
    </div>
  );

  // One element stays mounted while its contents swap, so releasing always hides the secret.
  const holdToPeek = (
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
      {peek ? secret : (
        <div className="flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-line p-8 text-subtle">
          <Eye size={36} /> <span className="font-bold text-ink">Hold to see your secret</span> Keep it hidden from others
        </div>
      )}
    </div>
  );

  const showSecret = g.me.inRound && g.phase !== 'result' && g.phase !== 'guess';
  let body;
  if (!g.me.inRound && g.phase !== 'result' && g.phase !== 'guess') {
    body = <Waiting>You joined mid-round, so you'll play from the next round. Watch closely!</Waiting>;
  } else if (g.phase === 'reveal') {
    body = (
      <>
        {holdToPeek}
        <Button className="mt-4 w-full" disabled={g.me.ready} onClick={() => act({ type: 'ready' })}>
          {g.me.ready ? 'Waiting for others…' : "I've seen it"}
        </Button>
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.ready} /></div>
      </>
    );
  } else if (g.phase === 'clues') {
    body = (
      <>
        <Big>{myTurn ? 'Your turn: give a clue!' : `${nameOf(view, g.turnOrder[g.turn])} is giving a clue`}</Big>
        <p className="mt-2 text-center text-subtle">One word that hints at the secret, without giving it away.</p>
        {myTurn && (g.options.typedClues ? (
          <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (clue.trim()) { void act({ type: 'clue', text: clue.trim() }); setClue(''); } }}>
            <input value={clue} onChange={(e) => setClue(e.target.value)} maxLength={40} placeholder="Your clue"
              className="min-w-0 flex-1 rounded-2xl bg-elevated px-4 py-3.5 text-ink focus:outline-2 focus:outline-accent" />
            <Button type="submit" disabled={!clue.trim()}>Send</Button>
          </form>
        ) : (
          <Button className="mt-4 w-full" onClick={() => act({ type: 'clue' })}>I've said my clue</Button>
        ))}
        <ol className="mt-5 grid gap-1.5">
          {g.turnOrder.map((id, i) => {
            const c = g.clues.find((x) => x.by === id);
            return (
              <li key={id} className={`flex items-center gap-3 rounded-2xl px-4 py-2.5 ${i === g.turn ? 'border-2 border-accent bg-accent/10' : 'bg-surface'}`}>
                <span className="flex-1 font-semibold">{nameOf(view, id)}{id === me ? ' (you)' : ''}</span>
                <span className="text-subtle">{c ? c.text ?? '✓' : i === g.turn ? '…' : ''}</span>
              </li>
            );
          })}
        </ol>
        <details className="mt-4 text-sm text-subtle"><summary className="cursor-pointer">Check my secret</summary><div className="mt-2">{secret}</div></details>
        <HostBar view={view}>
          <Button variant="outline" onClick={() => act({ type: 'skipClue' })}>Skip {nameOf(view, g.turnOrder[g.turn])}</Button>
          <Button onClick={() => act({ type: 'startVote' })}>Go to vote</Button>
        </HostBar>
      </>
    );
  } else if (g.phase === 'vote') {
    body = (
      <>
        <Big>Who's the imposter?</Big>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          {g.players.filter((id) => id !== me).map((id) => (
            <button key={id} type="button" onClick={() => act({ type: 'vote', target: id })}
              className={`min-h-16 rounded-2xl border-2 px-3 text-lg font-bold ${g.me.vote === id ? 'border-accent bg-accent/20' : 'border-line bg-surface'}`}>
              {nameOf(view, id)}
            </button>
          ))}
        </div>
        {g.clues.some((c) => c.text) && (
          <p className="mt-4 text-center text-sm text-subtle">Clues: {g.clues.filter((c) => c.text).map((c) => `${nameOf(view, c.by)}: “${c.text}”`).join(' · ')}</p>
        )}
        <div className="mt-4"><PlayerChips view={view} ids={g.players} done={g.voted} /></div>
        <HostBar view={view}>
          <Button variant="outline" onClick={() => act({ type: 'moreClues' })}>Another round of clues</Button>
          <Button disabled={g.voted.length === 0} onClick={() => act({ type: 'closeVote' })}>Close the vote</Button>
        </HostBar>
      </>
    );
  } else {
    const outcome = g.imposterLeft
      ? 'The imposter left the room!'
      : g.caught
        ? g.imposterGuess === null ? 'Caught! Can they guess the word?' : g.imposterGuess === 'right' ? 'Caught, but they guessed the word!' : 'Caught, and they missed the word!'
        : g.accused ? `Wrong! ${nameOf(view, g.accused)} was innocent.` : 'Tied vote: the imposter slips away!';
    body = (
      <>
        <div className="rounded-3xl bg-surface p-6 text-center">
          <div className="text-subtle">The imposter was</div>
          <Big className="text-bad">{nameOf(view, g.imposterId)}{g.imposterId === me ? ' (you!)' : ''}</Big>
          <div className="mt-3 text-subtle">The word was <b className="text-ink">{g.word}</b></div>
          <div className="mt-4 text-xl font-extrabold" style={{ color }}>{outcome}</div>
        </div>
        {g.votes && (
          <ul className="mt-4 grid gap-1 text-sm text-subtle">
            {Object.entries(g.votes).map(([voter, target]) => <li key={voter}>{nameOf(view, voter)} voted {nameOf(view, target)}</li>)}
          </ul>
        )}
        <Scores view={view} scores={g.scores} />
        <HostBar view={view}>
          {g.phase === 'guess' ? (
            <>
              <Button variant="good" onClick={() => act({ type: 'imposterGuess', right: true })}>They guessed it</Button>
              <Button variant="bad" onClick={() => act({ type: 'imposterGuess', right: false })}>Wrong guess</Button>
            </>
          ) : (
            <Button onClick={() => act({ type: 'nextRound' })}>Next round</Button>
          )}
        </HostBar>
      </>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between text-sm text-subtle">
        <span>Round {g.round}</span>
        {showSecret && g.phase !== 'reveal' && <span className="inline-flex items-center gap-1"><EyeOff size={14} /> keep your screen hidden</span>}
      </div>
      {body}
    </div>
  );
}
