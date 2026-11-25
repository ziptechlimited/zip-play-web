import { useEffect, useState } from 'react';
import { Ban, Check, EyeOff, MonitorSmartphone, SkipForward } from 'lucide-react';
import type { MirrorView, RoomView } from '@shared/engine';
import { Pill } from '../components/ui';
import { Big, accentOf } from './common';

/** Read-only copy of the host's screen. */
export default function MirrorWatch({ view }: { view: RoomView }) {
  const m = view.mirror as MirrorView;
  const color = accentOf(view);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    setEndsAt(m.remainingMs === null ? null : Date.now() + m.remainingMs);
  }, [m]);
  useEffect(() => {
    if (endsAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [endsAt]);

  const left = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <div>
      <div className="flex items-center gap-2 text-sm text-subtle"><MonitorSmartphone size={16} /> Watching the host's screen</div>
      <h1 className="mt-2 text-2xl font-extrabold">{m.title}</h1>
      <p className="text-subtle">{m.headline}</p>
      {left !== null && <div className="mt-4 text-center text-6xl font-black" style={{ color: left <= 5 ? '#ff5c6c' : color }}>{left}</div>}
      <div className="mt-5 rounded-3xl bg-surface p-6 text-center">
        {m.cardHidden ? (
          <div className="flex flex-col items-center gap-2 text-subtle"><EyeOff size={36} /> Card hidden while they play</div>
        ) : m.card ? (
          <>
            {m.card.label && <Pill color={color}>{m.card.label}</Pill>}
            {m.card.options ? (
              <div className="mt-2 grid gap-2">
                <Big>{m.card.options[0]}</Big>
                <div className="font-black text-faint">OR</div>
                <Big>{m.card.options[1]}</Big>
              </div>
            ) : <Big className="mt-2">{m.card.text}</Big>}
            {m.card.banned && <div className="mt-3 flex flex-wrap justify-center gap-2">{m.card.banned.map((b) => <Pill key={b} color="#ff5c6c"><Ban size={14} />{b}</Pill>)}</div>}
            {m.card.answer && <p className="mt-4 text-lg font-bold" style={{ color }}>{m.card.answer}</p>}
          </>
        ) : (
          <div className="text-subtle">Waiting for the next card…</div>
        )}
      </div>
      {m.scores.length > 0 && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {m.scores.map((t) => <Pill key={t.name} color={t.active ? color : '#a79fc9'}>{t.name} · {t.score}</Pill>)}
        </div>
      )}
      {m.log.length > 0 && (
        <ul className="mt-5 grid gap-1">
          {m.log.map((e, i) => (
            <li key={i} className="flex items-center gap-3 rounded-xl bg-surface px-4 py-2">
              {e.result === 'correct' ? <Check size={18} className="text-good" /> : e.result === 'pass' ? <SkipForward size={18} className="text-warn" /> : <Ban size={18} className="text-bad" />}
              {e.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
