import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { Ban, Check, SkipForward, Trophy, X } from 'lucide-react';
import {
  initTimedTeams, leaderboard, mirrorTimed, newSeed, timedTeamsReducer, type MirrorView,
  type Card, type GameInfo, type GroupType, type MarkResult, type TimedTeamsAction, type TimedTeamsConfig, type TimedTeamsState,
} from '@shared/engine';
import { GROUP_COLOR } from '../lib/content';
import { keepAwake, vibrate } from '../lib/device';
import { play } from '../lib/sound';
import { SoundToggle } from '../components/SoundToggle';
import { RulesButton } from '../components/Rules';
import { Button, Confirm, Pill } from '../components/ui';
import { RateGame } from '../components/RateGame';
import { recordPlay } from '../lib/stats';

interface Props {
  game: GameInfo;
  group: GroupType;
  config: TimedTeamsConfig;
  teams: string[];
  cards: Record<string, Card>;
  onExit: () => void;
  onMirror?: (view: MirrorView) => void;
}

const FLASH: Record<MarkResult, string> = { correct: 'bg-good', pass: 'bg-warn', foul: 'bg-bad' };
const MARK_SOUND = { correct: 'correct', pass: 'pass', foul: 'wrong' } as const;

type Action = TimedTeamsAction | { type: 'newGame'; state: TimedTeamsState };
const reducer = (s: TimedTeamsState, a: Action) => (a.type === 'newGame' ? a.state : timedTeamsReducer(s, a));

/** Plays Charades, Forbidden Words, Draw It and 5-Second Challenge. */
export default function TimedPlay({ game, group, config, teams, cards, onExit, onMirror }: Props) {
  const init = () => initTimedTeams({ game: game.id, config, teams, cardIds: Object.keys(cards), seed: newSeed() });
  const [s, dispatch] = useReducer(reducer, undefined, init);
  const [now, setNow] = useState(Date.now());
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState<MarkResult | null>(null);
  const [leaving, setLeaving] = useState(false);
  const lastSecond = useRef(-1);
  // Counted as a play once the first round actually starts.
  const [playId, setPlayId] = useState<string | null>(null);
  const color = GROUP_COLOR[group];
  const unit = game.config?.playersNotTeams ? 'player' : 'team';
  const hasFoul = config.scoring.foul !== 0;
  const team = s.teams[s.teamIndex];

  useEffect(() => {
    onMirror?.(mirrorTimed(s, game, group, cards, Date.now()));
  }, [s, onMirror, game, group, cards]);

  useEffect(() => {
    keepAwake(true);
    return () => void keepAwake(false);
  }, []);

  useEffect(() => {
    if (s.phase !== 'playing' || s.roundEndsAt === null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = s.roundEndsAt! - t;
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSecond.current && sec <= 5 && sec > 0) void play('tick');
      lastSecond.current = sec;
      if (left <= 0) {
        void play('timeUp');
        vibrate([200, 100, 200]);
        dispatch({ type: 'timeUp' });
      }
    }, 100);
    return () => clearInterval(id);
  }, [s.phase, s.roundEndsAt]);

  const start = async () => {
    if (game.id === 'charades') {
      for (let i = 3; i > 0; i--) {
        setCountdown(i);
        void play('tick');
        await new Promise((r) => setTimeout(r, 1000));
      }
      setCountdown(null);
    }
    lastSecond.current = -1;
    if (!playId) setPlayId(recordPlay({ gameId: game.id, group, players: teams.length }));
    dispatch({ type: 'startRound', now: Date.now() });
    setNow(Date.now());
    void play('start');
  };

  // Fanfare when the last round ends.
  const prevPhase = useRef(s.phase);
  useEffect(() => {
    if (s.phase === 'gameOver' && prevPhase.current !== 'gameOver') void play('win');
    prevPhase.current = s.phase;
  }, [s.phase]);

  const mark = (result: MarkResult) => {
    dispatch({ type: 'mark', result });
    vibrate(result === 'correct' ? 40 : [30, 40, 30]);
    void play(MARK_SOUND[result]);
    setFlash(result);
    setTimeout(() => setFlash(null), 500);
  };

  const leave = () => (s.phase === 'gameOver' ? onExit() : setLeaving(true));

  const scores = (
    <div className="flex flex-wrap justify-center gap-2">
      {s.teams.map((t, i) => (
        <Pill key={t.name} color={i === s.teamIndex && s.phase !== 'gameOver' ? color : '#a79fc9'}>{t.name} · {t.score}</Pill>
      ))}
    </div>
  );

  let body;
  if (countdown !== null) {
    body = (
      <Center>
        <div className="text-[120px] font-black leading-none" style={{ color }}>{countdown}</div>
        <div className="text-xl">Get ready…</div>
      </Center>
    );
  } else if (s.phase === 'ready') {
    const instructions: Record<string, string> = {
      charades: 'Actor: hold the screen so your team can see it, then act it out. Tap Got it or Pass.',
      'forbidden-words': 'Describer: only you look at the screen. The other team watches for banned words.',
      'draw-it': 'Artist: peek at the word, then draw it on paper. No letters or numbers!',
      'five-second': 'Read the challenge out loud. You have 5 seconds to name three.',
    };
    body = (
      <Center>
        <div className="font-bold text-subtle">Round {s.round} of {s.config.roundsPerTeam}</div>
        <h1 className="mt-2 text-center text-[32px] font-extrabold">{team.name}'s turn</h1>
        <p className="mt-3 max-w-sm text-center text-subtle">{instructions[game.id]}</p>
        <Button className="mt-7 px-10" onClick={start}>Start</Button>
        <div className="mt-7">{scores}</div>
      </Center>
    );
  } else if (s.phase === 'playing' || s.phase === 'judging') {
    const card = s.currentCardId ? cards[s.currentCardId] : null;
    const judging = s.phase === 'judging';
    const left = s.roundEndsAt === null ? 0 : Math.max(0, Math.ceil((s.roundEndsAt - now) / 1000));
    body = (
      <div className="flex min-h-dvh flex-col px-4 pb-5 pt-4">
        <div className={`text-center font-black ${judging ? 'text-3xl' : 'text-5xl'}`} style={{ color: !judging && left <= 5 ? '#ff5c6c' : color }}>
          {judging ? "Time's up!" : left}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <div className="text-[clamp(32px,9vw,56px)] font-black leading-tight">{card?.text}</div>
          {card?.banned && (
            <div className="flex flex-wrap justify-center gap-2">
              {card.banned.map((b) => <Pill key={b} color="#ff5c6c"><Ban size={14} />{b}</Pill>)}
            </div>
          )}
          {judging && <div className="text-lg">Did they get it?</div>}
        </div>
        <div className="mx-auto flex w-full max-w-xl gap-2.5">
          <Button variant="outline" className="flex flex-1 items-center justify-center gap-1.5" onClick={() => mark('pass')}>
            <SkipForward size={18} />{judging ? 'Missed' : 'Pass'}
          </Button>
          {hasFoul && !judging && (
            <Button variant="bad" className="flex-1" onClick={() => mark('foul')}>Foul</Button>
          )}
          <Button variant="good" className="flex flex-[2] items-center justify-center gap-1.5" onClick={() => mark('correct')}>
            <Check size={20} />Got it!
          </Button>
        </div>
      </div>
    );
  } else if (s.phase === 'roundOver') {
    const points = s.roundLog.reduce((sum, e) => sum + config.scoring[e.result], 0);
    const last = s.teamIndex === s.teams.length - 1 && s.round === s.config.roundsPerTeam;
    body = (
      <Center>
        <div className="text-subtle">{team.name} scored</div>
        <div className="text-6xl font-black" style={{ color }}>{points >= 0 ? '+' : ''}{points}</div>
        {s.roundLog.length > 0 && (
          <ul className="mt-4 max-h-56 w-full max-w-sm overflow-auto">
            {s.roundLog.map((e, i) => (
              <li key={i} className="flex items-center gap-3 py-1.5">
                {e.result === 'correct' ? <Check className="text-good" size={18} /> : e.result === 'pass' ? <SkipForward className="text-warn" size={18} /> : <Ban className="text-bad" size={18} />}
                <span>{cards[e.cardId]?.text}</span>
              </li>
            ))}
          </ul>
        )}
        <Button className="mt-6 px-8" onClick={() => dispatch({ type: 'nextTurn' })}>{last ? 'See final scores' : `Next ${unit}`}</Button>
        <div className="mt-6">{scores}</div>
      </Center>
    );
  } else {
    const board = leaderboard(s.teams);
    const winners = board.filter((p) => p.place === 1);
    body = (
      <Center>
        <Trophy size={72} style={{ color }} />
        <h1 className="mt-2 text-center text-[32px] font-extrabold">{winners.length > 1 ? "It's a tie!" : `${winners[0].name} wins!`}</h1>
        <div className="mt-5 grid gap-2">
          {board.map((p) => (
            <div key={p.name} className="flex items-center gap-4 text-lg">
              <span className="w-8 text-subtle">{p.place}.</span>
              <span className="w-40 font-bold">{p.name}</span>
              <span className="font-black" style={{ color }}>{p.score}</span>
            </div>
          ))}
        </div>
        <RateGame playId={playId} gameId={game.id} group={group} />
        <div className="mt-7 flex gap-3">
          <Button variant="outline" onClick={onExit}>Done</Button>
          <Button onClick={() => { setPlayId(null); dispatch({ type: 'newGame', state: init() }); }}>Play again</Button>
        </div>
      </Center>
    );
  }

  return (
    <div className={`relative min-h-dvh transition-colors duration-150 ${flash ? FLASH[flash] : 'bg-bg'}`}>
      <button type="button" aria-label="Leave game" onClick={leave} className="absolute left-2 top-2 z-10 rounded-full p-2 text-subtle hover:bg-surface">
        <X />
      </button>
      <div className="absolute right-2 top-2 z-10 flex items-center">
        <RulesButton gameId={game.id} group={group} />
        <SoundToggle />
      </div>
      {body}
      {leaving && (
        <Confirm title="Leave this game?" body="Scores for this game will be lost." ok="Leave" onCancel={() => setLeaving(false)} onOk={onExit} />
      )}
    </div>
  );
}

function Center({ children }: { children: ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center px-6 py-14">{children}</div>;
}
