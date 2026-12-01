import { useEffect, useReducer, useRef, useState } from 'react';
import { ArrowLeft, Bell, Dices, Minus, Plus, RotateCcw, Shuffle, Timer, Trophy, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { initScoreboard, newSeed, scoreboardReducer, spin, splitTeams, type GroupType } from '@shared/engine';
import { GROUP_COLOR } from '../lib/content';
import { keepAwake, vibrate } from '../lib/device';
import { play } from '../lib/sound';
import { SoundToggle } from '../components/SoundToggle';
import { useSession } from '../lib/session';
import { load, save } from '../lib/storage';
import { Button, Confirm, NameListEditor, Tile } from '../components/ui';

const TABS = [
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'scores', label: 'Scores', icon: Trophy },
  { id: 'timer', label: 'Timer', icon: Timer },
  { id: 'buzzer', label: 'Buzzer', icon: Bell },
  { id: 'spin', label: "Who's next", icon: Dices },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** Facilitator toolkit: teams, scores, timer, buzzer, spinner. */
export default function Toolkit({ group }: { group: GroupType }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<TabId>(() => load<TabId>('toolkit.tab', 'teams'));
  const color = GROUP_COLOR[group];

  useEffect(() => {
    keepAwake(true);
    return () => void keepAwake(false);
  }, []);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pt-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Back" onClick={() => navigate('/games')} className="-ml-2 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
        <h1 className="flex-1 text-lg font-bold">Host Toolkit</h1>
        <SoundToggle className="-mr-2" />
      </div>
      <div className="-mx-4 mt-2 flex gap-1 overflow-x-auto border-b border-line px-4" role="tablist">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => { setTab(id); save('toolkit.tab', id); }}
            className={`flex shrink-0 flex-col items-center gap-1 border-b-2 px-3 pb-2 pt-1 text-sm font-semibold ${tab === id ? 'border-accent text-accent' : 'border-transparent text-subtle'}`}
          >
            <Icon size={20} />{label}
          </button>
        ))}
      </div>
      <div className="flex flex-1 flex-col py-5">
        {tab === 'teams' && <TeamsTab color={color} />}
        {tab === 'scores' && <ScoresTab color={color} />}
        {tab === 'timer' && <TimerTab color={color} />}
        {tab === 'buzzer' && <BuzzerTab color={color} />}
        {tab === 'spin' && <SpinTab color={color} />}
      </div>
    </div>
  );
}

function TeamsTab({ color }: { color: string }) {
  const { players, setPlayers } = useSession();
  const [count, setCount] = useState(2);
  const [teams, setTeams] = useState<string[][] | null>(null);
  return (
    <div>
      <p className="mb-4 text-subtle">Add everyone, pick how many teams, and split them at random.</p>
      <NameListEditor names={players} onChange={setPlayers} />
      <div className="mt-4 flex items-center gap-2">
        <span className="flex-1 font-semibold">Number of teams</span>
        <button type="button" className="size-10 rounded-full border-2 border-line text-xl disabled:opacity-30" disabled={count <= 2} onClick={() => setCount(count - 1)}>−</button>
        <span className="w-8 text-center text-lg font-extrabold">{count}</span>
        <button type="button" className="size-10 rounded-full border-2 border-line text-xl disabled:opacity-30" disabled={count >= 8} onClick={() => setCount(count + 1)}>+</button>
      </div>
      <Button className="mt-3 flex w-full items-center justify-center gap-2" disabled={players.length < count}
        onClick={() => { vibrate(40); void play('tada'); setTeams(splitTeams(players, count, newSeed()).teams); }}>
        <Shuffle size={18} />{teams ? 'Shuffle again' : 'Split into teams'}
      </Button>
      <div className="mt-3 grid gap-3">
        {teams?.map((t, i) => (
          <Tile key={i}>
            <div className="font-extrabold" style={{ color }}>Team {i + 1}</div>
            <div className="mt-1 text-[16px]">{t.join(' · ')}</div>
          </Tile>
        ))}
      </div>
    </div>
  );
}

function ScoresTab({ color }: { color: string }) {
  const [s, dispatch] = useReducer(scoreboardReducer, undefined, () => load('toolkit.scores', initScoreboard(['Team 1', 'Team 2'])));
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => save('toolkit.scores', s), [s]);
  return (
    <div>
      <NameListEditor names={s.teams.map((t) => t.name)} hint="Add a team or player" max={12} onChange={(names) => dispatch({ type: 'setTeams', names })} />
      <div className="mt-3 grid gap-2.5">
        {s.teams.map((t, i) => (
          <div key={t.name} className="flex items-center gap-2 rounded-3xl border border-line bg-surface px-4 py-2.5">
            <span className="flex-1 text-lg font-bold">{t.name}</span>
            <button type="button" aria-label={`Minus one for ${t.name}`} className="rounded-full p-2 hover:bg-elevated" onClick={() => dispatch({ type: 'add', team: i, delta: -1 })}><Minus /></button>
            <span className="w-14 text-center text-3xl font-black" style={{ color }}>{t.score}</span>
            <button type="button" aria-label={`Plus one for ${t.name}`} className="rounded-full bg-accent p-2 text-on-accent" onClick={() => { vibrate(20); void play('pop'); dispatch({ type: 'add', team: i, delta: 1 }); }}><Plus /></button>
          </div>
        ))}
      </div>
      {s.teams.length > 0 && (
        <button type="button" className="mt-4 flex items-center gap-2 font-semibold text-accent" onClick={() => setConfirmReset(true)}>
          <RotateCcw size={18} /> Reset scores
        </button>
      )}
      {confirmReset && (
        <Confirm title="Reset scores?" body="All scores go back to zero." ok="Reset" onCancel={() => setConfirmReset(false)}
          onOk={() => { dispatch({ type: 'reset' }); setConfirmReset(false); }} />
      )}
    </div>
  );
}

function TimerTab({ color }: { color: string }) {
  const presets = [30, 60, 120, 300];
  const [total, setTotal] = useState(60);
  const [leftMs, setLeftMs] = useState(60000);
  const [endsAt, setEndsAt] = useState<number | null>(null);

  useEffect(() => {
    if (endsAt === null) return;
    let lastSecond = -1;
    const id = setInterval(() => {
      const left = endsAt - Date.now();
      const sec = Math.ceil(left / 1000);
      if (sec !== lastSecond && sec <= 5 && sec > 0) void play('tick');
      lastSecond = sec;
      if (left <= 0) {
        setEndsAt(null);
        setLeftMs(0);
        void play('timeUp');
        vibrate([300, 100, 300]);
      } else setLeftMs(left);
    }, 100);
    return () => clearInterval(id);
  }, [endsAt]);

  const running = endsAt !== null;
  const secs = Math.ceil(leftMs / 1000);
  const done = leftMs === 0;
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap gap-2">
        {presets.map((p) => (
          <button key={p} type="button" disabled={running}
            onClick={() => { setTotal(p); setLeftMs(p * 1000); }}
            className={`rounded-xl border px-4 py-2 font-semibold disabled:opacity-40 ${total === p ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>
            {p < 60 ? `${p}s` : `${p / 60}m`}
          </button>
        ))}
      </div>
      <div className="flex flex-1 items-center justify-center py-10">
        <span className={`font-black tabular-nums ${done ? 'text-6xl text-bad' : 'text-8xl'}`} style={done ? undefined : { color }}>
          {done ? "Time's up!" : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`}
        </span>
      </div>
      <div className="flex gap-3 pb-5">
        <Button variant="outline" className="flex-1" onClick={() => { setEndsAt(null); setLeftMs(total * 1000); }}>Reset</Button>
        <Button className="flex-[2]" onClick={() => {
          if (running) { setEndsAt(null); return; }
          const ms = leftMs <= 0 ? total * 1000 : leftMs;
          setLeftMs(ms);
          setEndsAt(Date.now() + ms);
          void play('start');
        }}>{running ? 'Pause' : 'Start'}</Button>
      </div>
    </div>
  );
}

function BuzzerTab({ color }: { color: string }) {
  const [on, setOn] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buzz = () => {
    void play('buzzer');
    vibrate(300);
    setOn(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 400);
  };
  return (
    <div className="flex flex-1 items-center justify-center">
      <button
        type="button"
        onPointerDown={buzz}
        className="flex size-60 items-center justify-center rounded-full text-5xl font-black text-on-accent transition-all duration-100"
        style={{ background: on ? '#ff5c6c' : color, boxShadow: `0 0 ${on ? 70 : 28}px ${on ? '#ff5c6c' : color}99`, transform: on ? 'scale(1.06)' : undefined }}
      >
        BUZZ
      </button>
    </div>
  );
}

function SpinTab({ color }: { color: string }) {
  const { players } = useSession();
  const [highlight, setHighlight] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  if (players.length < 2) return <p className="py-10 text-center text-subtle">Add at least two players in the Teams tab first.</p>;

  const go = async () => {
    const target = spin(players.length, newSeed()).index;
    setSpinning(true);
    let current = highlight ?? 0;
    const steps = players.length * 3 + ((target - current + players.length) % players.length);
    for (let i = 0; i < steps; i++) {
      current = (current + 1) % players.length;
      setHighlight(current);
      void play('spin');
      await new Promise((r) => setTimeout(r, 40 + (i * i * 220) / (steps * steps)));
    }
    vibrate(200);
    void play('tada');
    setSpinning(false);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap justify-center gap-2.5">
        {players.map((n, i) => (
          <span key={n} className="rounded-2xl border border-line px-4 py-3 text-lg font-extrabold transition-colors"
            style={i === highlight ? { background: color, color: '#120d24' } : { background: '#1a1433' }}>
            {n}
          </span>
        ))}
      </div>
      {highlight !== null && !spinning && highlight < players.length && (
        <h2 className="mt-8 text-center text-2xl font-extrabold">{players[highlight]}, you're up!</h2>
      )}
      <div className="mt-auto pb-5 pt-8">
        <Button className="flex w-full items-center justify-center gap-2" disabled={spinning} onClick={go}><Dices size={20} />Spin</Button>
      </div>
    </div>
  );
}
