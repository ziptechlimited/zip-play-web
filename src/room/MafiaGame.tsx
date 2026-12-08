import { useEffect, useState } from 'react';
import { Eye, Volume2, VolumeX } from 'lucide-react';
import type { MafiaRole, MafiaView, RoomView } from '@shared/engine';
import { avatarOf, nameOf, useRoom } from '../lib/room';
import { load, save } from '../lib/storage';
import { Avatar } from '../components/Avatar';
import { Button } from '../components/ui';
import { HostBar, PlayerChips } from './common';

type Theme = Record<MafiaRole, { name: string; emoji: string; goal: string }>;
const CLASSIC: Theme = {
  mafia: { name: 'Mafia', emoji: '🦹', goal: 'Each night, agree with your team on who to take out. Blend in by day.' },
  doctor: { name: 'Doctor', emoji: '🩺', goal: 'Each night, protect one person (not the same one twice in a row).' },
  detective: { name: 'Detective', emoji: '🔍', goal: "Each night, check one person: you'll learn if they're Mafia." },
  villager: { name: 'Villager', emoji: '🧑🏾‍🌾', goal: 'Find the Mafia by talking and voting during the day.' },
};
const CLEAN: Theme = {
  mafia: { name: 'Spy', emoji: '🕵️', goal: 'Each night, agree with your fellow spies on who to send away. Blend in by day.' },
  doctor: { name: 'Healer', emoji: '💚', goal: 'Each night, protect one person (not the same one twice in a row).' },
  detective: { name: 'Watchman', emoji: '🔦', goal: "Each night, check one person: you'll learn if they're a Spy." },
  villager: { name: 'Villager', emoji: '🏡', goal: 'Find the spies by talking and voting during the day.' },
};
export const mafiaTheme = (group: string): Theme => (group === 'church' || group === 'office' ? CLEAN : CLASSIC);

/** What the narrator says for this moment of the game. */
export function narration(g: MafiaView, t: Theme, name: (id: string | null) => string): string {
  switch (g.phase) {
    case 'roles': return 'Check your secret role, then tap Ready. Keep it to yourself!';
    case 'night': return `Night ${g.night} falls. Everyone, close your eyes. ${t.mafia.name}, choose your target. ${t.doctor.name}, choose someone to protect. ${t.detective.name}, choose someone to check.`;
    case 'morning':
      return g.killed ? `Morning comes. ${name(g.killed)} was taken out in the night. They were a ${t[g.roles[g.killed] ?? 'villager'].name}.`
        : g.saved ? `Morning comes. The ${t.mafia.name} struck, but the ${t.doctor.name} saved them! Nobody is out.`
        : 'Morning comes. A quiet night: nobody is out.';
    case 'day': return 'Time to talk. Who do you suspect? Vote to put someone out of the game.';
    case 'verdict': return g.eliminated ? `The village has spoken: ${name(g.eliminated)} is out. They were a ${t[g.roles[g.eliminated] ?? 'villager'].name}.` : 'No agreement: nobody is out today.';
    case 'over': return g.winner === 'village' ? `The village wins! Every ${t.mafia.name} has been found.` : `The ${t.mafia.name} win! They now match the village.`;
  }
}

export default function MafiaGame({ view }: { view: RoomView }) {
  const g = view.game as MafiaView;
  const { act } = useRoom();
  const me = view.me.id;
  const t = mafiaTheme(view.group);
  const alive = g.alive.includes(me);
  const role = g.myRole;
  const [peek, setPeek] = useState(false);
  const [voice, setVoice] = useState(() => load<boolean>('mafia.voice', false));
  const text = narration(g, t, (id) => (id === me ? 'You' : nameOf(view, id)));

  // The host's device can read the narration aloud.
  useEffect(() => {
    if (!voice || !view.me.isHost || typeof speechSynthesis === 'undefined') return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.95;
    speechSynthesis.speak(u);
  }, [text, voice, view.me.isHost]);

  const targets = g.phase === 'night' && alive && role && role !== 'villager'
    ? g.alive.filter((p) => (role === 'mafia' ? g.roles[p] !== 'mafia' : role === 'doctor' ? p !== g.lastSave : p !== me))
    : [];
  const canPick = role === 'mafia' || g.myTarget === null;
  const tally = (id: string) => Object.values(g.votes).filter((v) => v === id).length;

  return (
    <div>
      <div className={`rounded-3xl p-5 text-center transition-colors duration-700 ${g.phase === 'night' ? 'bg-indigo-950' : 'bg-amber-400/15'}`}>
        <div className="text-5xl animate-float">{g.phase === 'night' ? '🌙' : g.phase === 'over' ? (g.winner === 'village' ? '🎉' : t.mafia.emoji) : '☀️'}</div>
        <p key={text} className="mt-2 text-lg font-semibold leading-snug animate-slide-up">{text}</p>
        {view.me.isHost && typeof speechSynthesis !== 'undefined' && (
          <button type="button" onClick={() => { const v = !voice; setVoice(v); save('mafia.voice', v); if (!v) speechSynthesis.cancel(); }}
            className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-bold text-subtle">
            {voice ? <Volume2 size={14} /> : <VolumeX size={14} />} {voice ? 'Narrator on' : 'Read aloud'}
          </button>
        )}
      </div>

      {/* Your role: hold to see */}
      {role && (
        <div role="button" tabIndex={0} aria-label="Hold to see your role" className="mt-4 cursor-pointer touch-none select-none"
          onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)} onPointerCancel={() => setPeek(false)}
          onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setPeek(true)} onKeyUp={() => setPeek(false)} onContextMenu={(e) => e.preventDefault()}>
          {peek || g.phase === 'over' ? (
            <div key="role" className={`rounded-3xl p-5 text-center animate-flip-in ${role === 'mafia' ? 'bg-bad/15' : 'bg-surface'}`}>
              <div className="text-5xl">{t[role].emoji}</div>
              <div className="mt-1 text-2xl font-extrabold">{role === 'villager' ? 'You are a Villager' : `You are the ${t[role].name}`}</div>
              <p className="mt-1 text-subtle">{t[role].goal}</p>
              {role === 'mafia' && Object.keys(g.roles).length > 1 && (
                <p className="mt-2 text-sm">Your team: {Object.entries(g.roles).filter(([, r]) => r === 'mafia').map(([id]) => (id === me ? 'you' : nameOf(view, id))).join(', ')}</p>
              )}
              {role === 'detective' && g.checks.length > 0 && (
                <ul className="mt-2 text-sm">{g.checks.map((c, i) => <li key={i}>{nameOf(view, c.target)}: {c.mafia ? `🚨 ${t.mafia.name}!` : '✅ not ' + t.mafia.name}</li>)}</ul>
              )}
            </div>
          ) : (
            <div key="hidden" className="flex flex-col items-center gap-1 rounded-3xl border-2 border-dashed border-line p-5 text-subtle animate-flip-in">
              <Eye size={28} /><span className="font-bold text-ink">Hold to see your role</span>{!alive && <span className="text-sm">You're out: stay quiet and watch.</span>}
            </div>
          )}
        </div>
      )}

      {g.phase === 'roles' && (
        <>
          <Button className="mt-4 w-full" disabled={g.ready.includes(me) || !alive} onClick={() => act({ type: 'ready' })}>
            {g.ready.includes(me) ? 'Waiting for everyone…' : "I've seen my role"}
          </Button>
          <div className="mt-3"><PlayerChips view={view} ids={g.players} done={g.ready} /></div>
          <HostBar view={view}><Button variant="outline" onClick={() => act({ type: 'next' })}>Start the night now</Button></HostBar>
        </>
      )}

      {g.phase === 'night' && (
        <div className="mt-4">
          {targets.length > 0 && canPick ? (
            <>
              <p className="mb-2 text-center font-bold">{role === 'mafia' ? `Who do the ${t.mafia.name} target?` : role === 'doctor' ? 'Who will you protect?' : 'Who will you check?'}</p>
              <div className="grid grid-cols-2 gap-2">
                {targets.map((p) => (
                  <button key={p} type="button" onClick={() => act({ type: 'night', target: p })}
                    className={`flex items-center gap-2 rounded-2xl border-2 p-2.5 text-left font-semibold ${g.myTarget === p ? 'border-accent bg-accent/15' : 'border-line bg-surface'}`}>
                    <Avatar avatar={avatarOf(view, p)} seed={p} size={32} />
                    <span className="truncate">{p === me ? 'You' : nameOf(view, p)}</span>
                  </button>
                ))}
              </div>
              {g.mafiaVotes && Object.keys(g.mafiaVotes).length > 0 && (
                <p className="mt-2 text-center text-sm text-subtle">Team picks: {Object.entries(g.mafiaVotes).map(([m, v]) => `${m === me ? 'you' : nameOf(view, m)} → ${nameOf(view, v)}`).join(' · ')}</p>
              )}
            </>
          ) : (
            <p className="text-center text-subtle">{alive ? (g.myTarget ? '✓ Done. Close your eyes and wait for morning… 😴' : 'Close your eyes and wait for morning… 😴') : 'You are out of the game.'}</p>
          )}
          <p className="mt-2 text-center text-xs text-faint">{g.waiting} night choice{g.waiting === 1 ? '' : 's'} still to come</p>
          <HostBar view={view}><Button variant="outline" onClick={() => act({ type: 'endNight' })}>End the night now</Button></HostBar>
        </div>
      )}

      {g.phase === 'morning' && (
        <HostBar view={view}><Button onClick={() => act({ type: 'next' })}>Start the day ☀️</Button></HostBar>
      )}

      {g.phase === 'day' && (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-2">
            {g.alive.map((p) => (
              <button key={p} type="button" disabled={!alive || p === me} onClick={() => act({ type: 'vote', target: p })}
                className={`relative flex items-center gap-2 rounded-2xl border-2 p-2.5 text-left font-semibold disabled:opacity-60 ${g.votes[me] === p ? 'border-accent bg-accent/15' : 'border-line bg-surface'}`}>
                <Avatar avatar={avatarOf(view, p)} seed={p} size={32} />
                <span className="flex-1 truncate">{p === me ? 'You' : nameOf(view, p)}</span>
                {tally(p) > 0 && <span key={tally(p)} className="rounded-full bg-bad px-2 text-xs font-black text-white animate-pop-in">{tally(p)}</span>}
              </button>
            ))}
          </div>
          <p className="mt-2 text-center text-sm text-subtle">{Object.keys(g.votes).length}/{g.alive.length} voted</p>
          <HostBar view={view}><Button onClick={() => act({ type: 'closeVote' })}>Close the vote</Button></HostBar>
        </div>
      )}

      {g.phase === 'verdict' && (
        <HostBar view={view}><Button onClick={() => act({ type: 'next' })}>Next night 🌙</Button></HostBar>
      )}

      {g.phase === 'over' && (
        <>
          <ul className="mt-4 grid grid-cols-2 gap-2">
            {g.players.map((p, i) => {
              const r = g.roles[p] ?? 'villager';
              return (
                <li key={p} className={`flex items-center gap-2 rounded-2xl p-2 animate-slide-up ${r === 'mafia' ? 'bg-bad/15' : 'bg-surface'}`} style={{ animationDelay: `${i * 60}ms` }}>
                  <Avatar avatar={avatarOf(view, p)} seed={p} size={30} className={g.alive.includes(p) ? '' : 'opacity-50 grayscale'} />
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{nameOf(view, p)}</span>
                  <span title={t[r].name}>{t[r].emoji}</span>
                </li>
              );
            })}
          </ul>
          <HostBar view={view}><Button onClick={() => act({ type: 'rematch' })}>Play again (new roles)</Button></HostBar>
        </>
      )}

      {g.phase !== 'over' && g.phase !== 'roles' && (
        <div className="mt-5">
          <div className="mb-2 text-xs font-extrabold uppercase tracking-widest text-faint">Still in · {g.alive.length}</div>
          <div className="flex flex-wrap gap-2">
            {g.players.map((p) => (
              <span key={p} className={`inline-flex items-center gap-1.5 rounded-xl border border-line py-1 pl-1 pr-2.5 text-sm ${g.alive.includes(p) ? '' : 'opacity-40 line-through'}`}>
                <Avatar avatar={avatarOf(view, p)} seed={p} size={22} />{p === me ? 'You' : nameOf(view, p)}
                {!g.alive.includes(p) && g.roles[p] && <span>{t[g.roles[p]].emoji}</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
