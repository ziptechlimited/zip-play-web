import { useEffect, useReducer, useRef, useState } from 'react';
import { Armchair, Eye, X } from 'lucide-react';
import { deckReducer, initDeck, mirrorDeck, newSeed, type Card, type DeckState, type GameInfo, type GroupType, type MirrorView } from '@shared/engine';
import { GROUP_COLOR } from '../lib/content';
import { keepAwake, vibrate } from '../lib/device';
import { play } from '../lib/sound';
import { SoundToggle } from '../components/SoundToggle';
import { RulesButton } from '../components/Rules';
import { Button, Pill } from '../components/ui';
import { RateGame } from '../components/RateGame';
import { recordPlay } from '../lib/stats';

interface Props {
  game: GameInfo;
  group: GroupType;
  players: string[];
  cards: Record<string, Card>;
  onExit: () => void;
  onMirror?: (view: MirrorView) => void;
}

/** Plays Truth or Dare, Never Have I Ever, Would You Rather, Hot Seat and Finish the Verse. */
export default function DeckPlay({ game, group, players, cards, onExit, onMirror }: Props) {
  const turnBased = game.config?.turnBased === true;
  const seatSeconds = (game.config?.timerSeconds as number | undefined) ?? 60;
  const color = GROUP_COLOR[group];
  const [s, dispatch] = useReducer(deckReducer, undefined, (): DeckState => {
    const st = initDeck({ game: game.id, players, seed: newSeed(), cards: Object.values(cards).map((c) => ({ id: c.id, kind: c.kind ?? null })) });
    return turnBased ? st : deckReducer(st, { type: 'draw' });
  });
  const [seatEndsAt, setSeatEndsAt] = useState<number | null>(null);
  // Counted as a play on the group's first tap (not on render, which React may repeat).
  const [playId, setPlayId] = useState<string | null>(null);
  const act = (a: Parameters<typeof dispatch>[0]) => {
    if (!playId) setPlayId(recordPlay({ gameId: game.id, group, players: Math.max(players.length, 2) }));
    if (a.type === 'draw') void play('card');
    if (a.type === 'reveal') void play('tada');
    dispatch(a);
  };
  const lastSecond = useRef(-1);
  const [seatOver, setSeatOver] = useState(false);
  const [now, setNow] = useState(Date.now());
  const card = s.currentCardId ? cards[s.currentCardId] : null;
  const player = s.players[s.turn];

  useEffect(() => {
    keepAwake(true);
    return () => void keepAwake(false);
  }, []);

  useEffect(() => {
    if (seatEndsAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const sec = Math.ceil((seatEndsAt - t) / 1000);
      if (sec !== lastSecond.current && sec <= 5 && sec > 0) void play('tick');
      lastSecond.current = sec;
      if (t >= seatEndsAt) {
        void play('timeUp');
        vibrate([200, 100, 200]);
        setSeatEndsAt(null);
        setSeatOver(true);
      }
    }, 250);
    return () => clearInterval(id);
  }, [seatEndsAt]);

  useEffect(() => {
    if (!onMirror) return;
    const p = s.players[s.turn];
    const headline = game.id === 'hot-seat'
      ? seatOver ? `${p} survived the hot seat` : `${p} is in the hot seat`
      : game.id === 'truth-or-dare' ? `${p}'s turn` : `Card ${s.drawn}`;
    onMirror(mirrorDeck(s, game, group, cards, {
      headline,
      kindLabel: (k) => (game.config?.kindLabels as Record<string, Record<string, string>> | undefined)?.[group]?.[k] ?? k[0].toUpperCase() + k.slice(1),
      remainingMs: seatEndsAt === null ? null : Math.max(0, seatEndsAt - Date.now()),
    }));
  }, [s, seatEndsAt, seatOver, onMirror, game, group, cards]);

  const kindLabel = (kind: string) => {
    const labels = game.config?.kindLabels as Record<string, Record<string, string>> | undefined;
    return labels?.[group]?.[kind] ?? kind[0].toUpperCase() + kind.slice(1);
  };

  const cardFace = (label?: string) => (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 py-6 text-center">
      {label && <Pill color={color}>{label}</Pill>}
      {card?.options ? (
        <div className="grid w-full gap-3">
          <div className="text-lg text-subtle">Would you rather…</div>
          <Option text={card.options[0]} color={color} />
          <div className="text-lg font-black text-faint">OR</div>
          <Option text={card.options[1]} color="#8b5cf6" />
        </div>
      ) : (
        <div className="text-[clamp(26px,6.5vw,34px)] font-extrabold leading-snug">{card?.text}</div>
      )}
      {card?.answer &&
        (s.revealed ? (
          <div className="text-xl font-bold leading-snug" style={{ color }}>{card.answer}</div>
        ) : (
          <Button variant="outline" className="flex items-center gap-2" onClick={() => act({ type: 'reveal' })}>
            <Eye size={18} /> Reveal
          </Button>
        ))}
    </div>
  );

  const whose = (verb: string) => (
    <div className="text-center">
      <div className="text-4xl font-black" style={{ color }}>{player}</div>
      {verb && <div className="text-subtle">{verb}</div>}
    </div>
  );

  let body;
  if (game.id === 'truth-or-dare') {
    body = !card ? (
      <>
        <div className="flex flex-1 items-center justify-center">{whose('your turn: choose one')}</div>
        <div className="flex gap-3">
          {(['truth', 'dare'] as const).map((k) => (
            <Button key={k} variant={k === 'truth' ? 'primary' : 'brand'} className="h-32 flex-1 !text-[26px] font-black" onClick={() => act({ type: 'draw', kind: k })}>
              {kindLabel(k)}
            </Button>
          ))}
        </div>
      </>
    ) : (
      <>
        {whose('')}
        {cardFace(kindLabel(s.currentKind!))}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => act({ type: 'draw', kind: s.currentKind })}>Skip</Button>
          <Button className="flex-[2]" onClick={() => act({ type: 'nextTurn' })}>Done: next player</Button>
        </div>
      </>
    );
  } else if (game.id === 'hot-seat') {
    if (seatEndsAt === null && !seatOver) {
      body = (
        <>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
            <Armchair size={72} style={{ color }} />
            {whose('is in the hot seat')}
            <p className="text-subtle">{seatSeconds} seconds of rapid-fire questions. No dodging!</p>
          </div>
          <Button onClick={() => { act({ type: 'draw' }); setSeatEndsAt(Date.now() + seatSeconds * 1000); setNow(Date.now()); }}>
            Start the clock
          </Button>
        </>
      );
    } else if (seatOver) {
      body = (
        <>
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <h1 className="text-[32px] font-extrabold">Time's up!</h1>
            <p className="mt-2 text-subtle">{player} survived the hot seat.</p>
          </div>
          <Button onClick={() => { act({ type: 'nextTurn' }); setSeatOver(false); }}>Next player</Button>
        </>
      );
    } else {
      const left = Math.max(0, Math.ceil((seatEndsAt! - now) / 1000));
      body = (
        <>
          <div className="text-center text-5xl font-black" style={{ color: left <= 5 ? '#ff5c6c' : color }}>{left}</div>
          <div className="text-center text-subtle">Asking {player}</div>
          {cardFace()}
          <Button onClick={() => act({ type: 'draw' })}>Next question</Button>
        </>
      );
    }
  } else {
    body = (
      <>
        {cardFace()}
        <Button onClick={() => act({ type: 'draw' })}>Next card</Button>
      </>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-5 pt-3">
      <div className="mb-2 flex items-center gap-2">
        <button type="button" aria-label="Close" onClick={onExit} className="-ml-2 rounded-full p-2 text-subtle hover:bg-surface"><X /></button>
        <span className="flex-1 text-lg font-bold">{game.groupNames?.[group] ?? game.name}</span>
        <span className="text-faint">#{s.drawn}</span>
        <RulesButton gameId={game.id} group={group} />
        <SoundToggle className="-mr-2" />
      </div>
      {body}
      {s.drawn >= 8 && <RateGame playId={playId} gameId={game.id} group={group} title="Enjoying it?" />}
    </div>
  );
}

function Option({ text, color }: { text: string; color: string }) {
  return (
    <div className="rounded-3xl border-2 p-5 text-[clamp(20px,5.5vw,24px)] font-extrabold leading-snug" style={{ background: `${color}24`, borderColor: `${color}80` }}>
      {text}
    </div>
  );
}
