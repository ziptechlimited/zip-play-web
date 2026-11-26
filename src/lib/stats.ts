// Anonymous play + like tracking. Events queue in this browser and upload to
// the server whenever it's reachable, so offline one-phone games still count.
// Only a random device id is sent: no names, no typed text.
import type { GroupType } from '@shared/engine';
import { SERVER_URL } from './room';
import { load, save } from './storage';

type Mode = 'solo' | 'local';
export type StatsEvent =
  | { id: string; type: 'play'; gameId: string; group: GroupType; mode: Mode; players: number; at: number }
  | { id: string; type: 'rate'; playId: string; gameId: string; group: GroupType; vote: 1 | -1; at: number };

const MAX_QUEUE = 500;
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);

export function deviceId(): string {
  let id = load<string | null>('stats.device', null);
  if (!id) {
    id = uuid();
    save('stats.device', id);
  }
  return id;
}

function enqueue(e: StatsEvent) {
  const q = load<StatsEvent[]>('stats.queue', []);
  q.push(e);
  save('stats.queue', q.slice(-MAX_QUEUE));
  void flush();
}

let flushing = false;
export async function flush() {
  if (flushing) return;
  const q = load<StatsEvent[]>('stats.queue', []);
  if (q.length === 0) return;
  flushing = true;
  try {
    const batch = q.slice(0, 100);
    const res = await fetch(`${SERVER_URL}/stats/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ deviceId: deviceId(), events: batch }),
    });
    // Drop what was sent (even if some events were rejected as invalid), keep the rest.
    if (res.ok || res.status === 400) save('stats.queue', load<StatsEvent[]>('stats.queue', []).slice(batch.length));
  } catch {
    /* offline: try again later */
  } finally {
    flushing = false;
  }
}

if (typeof window !== 'undefined') window.addEventListener('online', () => void flush());

/** A one-phone game (or a Local Play game) started. Returns the play id used for rating it. */
export function recordPlay(p: { gameId: string; group: GroupType; players: number; mode?: Mode }): string {
  const id = uuid();
  enqueue({ id, type: 'play', gameId: p.gameId, group: p.group, mode: p.mode ?? 'solo', players: Math.max(1, p.players), at: Date.now() });
  return id;
}

export function hasRated(playId: string) {
  return load<string[]>('stats.rated', []).includes(playId);
}

export function rate(p: { playId: string; gameId: string; group: GroupType; vote: 1 | -1 }) {
  save('stats.rated', [...load<string[]>('stats.rated', []), p.playId].slice(-200));
  enqueue({ id: uuid(), type: 'rate', ...p, at: Date.now() });
}

// ── Recommendations (cached for offline) ──────────────────────────────────
export interface Recommendation {
  gameId: string;
  plays: number;
  likePercent: number | null;
  reason: string | null;
}

export async function fetchRecommendations(group: GroupType): Promise<Recommendation[] | null> {
  const key = `recs.${group}`;
  try {
    const res = await fetch(`${SERVER_URL}/stats/recommendations?group=${group}`);
    if (res.ok) {
      const body = (await res.json()) as { games: Recommendation[] };
      save(key, body.games);
      return body.games;
    }
  } catch {
    /* offline */
  }
  return load<Recommendation[] | null>(key, null);
}
