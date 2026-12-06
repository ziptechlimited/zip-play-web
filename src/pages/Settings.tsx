import { ArrowLeft, Play } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { SoundId } from '@shared/engine';
import { updateSettings, useSettings } from '../lib/settings';
import { play } from '../lib/sound';
import { vibrate } from '../lib/device';
import { Page, SectionLabel } from '../components/ui';

const SOUND_NAMES: [SoundId, string][] = [
  ['buzzer', 'Buzzer'], ['timeUp', "Time's up horn"], ['correct', 'Correct'], ['wrong', 'Wrong / foul'],
  ['pass', 'Pass'], ['tick', 'Countdown tick'], ['start', 'Round start'], ['card', 'New card'],
  ['reveal', 'Drumroll reveal'], ['tada', 'Ta-da'], ['win', 'Victory fanfare'], ['join', 'Player joined'],
  ['pop', 'Vote'], ['spin', 'Spinner'],
];

function Toggle({ label, hint, on, onChange }: { label: string; hint: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-4 rounded-2xl bg-surface px-4 py-3.5">
      <span className="flex-1">
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-subtle">{hint}</span>
      </span>
      <input type="checkbox" role="switch" checked={on} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden className="relative h-8 w-14 shrink-0 rounded-full bg-elevated transition peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-accent after:absolute after:left-1 after:top-1 after:h-6 after:w-6 after:rounded-full after:bg-ink after:transition peer-checked:after:translate-x-6" />
    </label>
  );
}

/** Sound, volume and vibration preferences for this device. */
export default function Settings() {
  const navigate = useNavigate();
  const s = useSettings();
  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate(-1)} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Settings</h1>

      <SectionLabel>Sound</SectionLabel>
      <div className="grid gap-3">
        <Toggle label="Sound effects" hint="Buzzers, timers, reveals and fanfares" on={s.sound}
          onChange={(v) => { updateSettings({ sound: v }); if (v) void play('pop'); }} />
        <div className={`rounded-2xl bg-surface px-4 py-3.5 ${s.sound ? '' : 'opacity-40'}`}>
          <label htmlFor="volume" className="flex justify-between font-bold">Volume <span className="text-subtle">{Math.round(s.volume * 100)}%</span></label>
          <input id="volume" type="range" min={0} max={100} step={5} value={Math.round(s.volume * 100)} disabled={!s.sound}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) / 100 })}
            onPointerUp={() => void play('correct')} onKeyUp={() => void play('correct')}
            className="mt-3 w-full accent-[var(--color-accent)]" />
        </div>
        <Toggle label="Vibration" hint="Buzz the phone on time-up and scores" on={s.vibration}
          onChange={(v) => { updateSettings({ vibration: v }); if (v) vibrate(60); }} />
      </div>

      <SectionLabel>Hear the sounds</SectionLabel>
      <div className="grid grid-cols-2 gap-2">
        {SOUND_NAMES.map(([id, name]) => (
          <button key={id} type="button" disabled={!s.sound} onClick={() => void play(id)}
            className="flex items-center gap-2 rounded-2xl bg-surface px-3 py-3 text-left font-semibold hover:bg-elevated disabled:opacity-40">
            <Play size={16} className="shrink-0 text-accent" /> {name}
          </button>
        ))}
      </div>

      <SectionLabel>Help us improve</SectionLabel>
      <div className="grid gap-2">
        {([['experience', 'Share your experience', 'How did your game night go?'], ['idea', 'Suggest a game', 'Games you would like to see next'], ['bug', 'Report a bug', 'Something broken? Tell us and we will fix it']] as const).map(([kind, label, hint]) => (
          <Link key={kind} to={`/feedback?kind=${kind}`} className="rounded-2xl bg-surface px-4 py-3.5 hover:bg-elevated">
            <div className="font-bold">{label}</div>
            <div className="text-sm text-subtle">{hint}</div>
          </Link>
        ))}
      </div>

      <SectionLabel>About</SectionLabel>
      <div className="flex gap-5 px-1 text-subtle">
        <Link to="/privacy" className="hover:text-ink">Privacy</Link>
        <Link to="/terms" className="hover:text-ink">Terms</Link>
        <Link to="/signin" className="hover:text-ink">Account &amp; profile</Link>
      </div>
    </Page>
  );
}
