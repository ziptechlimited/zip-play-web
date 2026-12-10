import { useEffect, useState, type FocusEvent, type MouseEvent, type ReactNode } from 'react';
import { ArrowLeft, Bug, Flag, Lightbulb, MessageCircleHeart, Star, ThumbsUp } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GROUPS, GROUP_POLICY, type GroupType } from '@shared/engine';
import { useAuth } from '../lib/auth';
import { SERVER_URL } from '../lib/room';
import { Page } from '../components/ui';

// Chart colours: each group keeps its brand hue, stepped for the dark chart
// surface and validated (dataviz validate_palette.js, dark, adjacent pairs in
// this fixed order: all checks pass). Order never changes, so magenta (Friends)
// and aqua (Campus) are never neighbours.
const SERIES: Record<GroupType, string> = { friends: '#e24d8b', office: '#338ced', church: '#d28e05', campus: '#00a888' };
const SINGLE = '#338ced';

interface GameRow {
  gameId: string;
  name: string;
  plays: number;
  likes: number;
  dislikes: number;
  likePercent: number | null;
  groups: Record<GroupType, { plays: number; likes: number; dislikes: number }>;
  modes: { online: number; local: number; solo: number };
}
interface Report {
  roomCode: string;
  isPublic: boolean;
  group: GroupType;
  reporterName: string;
  targetName: string;
  reason: string;
  autoKicked: boolean;
  at: number;
  /** The reported player's last chat messages. */
  chat?: string[];
}
interface FeedbackItem {
  id: string;
  kind: 'experience' | 'idea' | 'bug';
  message: string;
  rating: number | null;
  contact: string | null;
  platform: string;
  appVersion: string | null;
  device: string | null;
  userEmail: string | null;
  at: number;
}
const FEEDBACK_KIND = {
  experience: { label: 'Experience', icon: MessageCircleHeart },
  idea: { label: 'Game idea', icon: Lightbulb },
  bug: { label: 'Bug', icon: Bug },
} as const;
interface Stats {
  days: number;
  totals: { plays: number; likes: number; dislikes: number; devices: number };
  groups: Record<GroupType, number>;
  games: GameRow[];
  daily: { day: string; plays: number }[];
  publicRooms: number;
  liveRooms: number;
}

const fmt = (n: number) => n.toLocaleString();

/** ZipTech-only numbers: most played, most liked, by group, over time. */
export default function Admin() {
  const navigate = useNavigate();
  const { user, token, ready } = useAuth();
  const [days, setDays] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [fbKind, setFbKind] = useState<'all' | FeedbackItem['kind']>('all');
  const [error, setError] = useState('');

  useEffect(() => {
    if (user?.role !== 'admin' || !token) return;
    const headers = { authorization: `Bearer ${token}` };
    setError('');
    Promise.all([
      fetch(`${SERVER_URL}/admin/stats?days=${days}`, { headers }).then((r) => r.json()),
      fetch(`${SERVER_URL}/admin/reports`, { headers }).then((r) => r.json()),
      fetch(`${SERVER_URL}/admin/feedback`, { headers }).then((r) => r.json()).catch(() => ({})),
    ])
      .then(([s, r, f]) => {
        if (!s.ok) throw new Error(s.error);
        setStats(s);
        setReports(r.reports ?? []);
        setFeedback(f.feedback ?? []);
      })
      .catch(() => setError("Couldn't load stats. Is the server reachable?"));
  }, [user, token, days]);

  if (ready && !user) return <Navigate to="/signin?next=/admin" replace />;
  if (user && user.role !== 'admin') {
    return <Page><h1 className="text-2xl font-extrabold">Admins only</h1><p className="mt-2 text-subtle">This account ({user.email}) isn't an admin. Admins are set with ADMIN_EMAILS on the server.</p></Page>;
  }

  const t = stats?.totals;
  const votes = t ? t.likes + t.dislikes : 0;
  const played = stats?.games.filter((g) => g.plays > 0) ?? [];
  const mostLiked = [...(stats?.games ?? [])].filter((g) => g.likes + g.dislikes >= 3).sort((a, b) => (b.likePercent ?? 0) - (a.likePercent ?? 0))[0];

  return (
    <div className="mx-auto min-h-dvh w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-label="Back" onClick={() => navigate('/')} className="-ml-2 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
        <h1 className="flex-1 text-2xl font-extrabold">ZipPlay stats</h1>
        {/* Filters: one row, above every chart */}
        <div className="flex rounded-xl border border-line p-0.5" role="group" aria-label="Date range">
          {[7, 30, 90].map((d) => (
            <button key={d} type="button" aria-pressed={days === d} onClick={() => setDays(d)}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${days === d ? 'bg-elevated text-ink' : 'text-subtle'}`}>{d} days</button>
          ))}
        </div>
      </div>
      {error && <p className="mt-4 text-warn">{error}</p>}
      {!stats ? (
        !error && <p className="mt-8 text-subtle">Loading…</p>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
            <Tile label="Games played" value={fmt(t!.plays)} sub={`last ${stats.days} days`} />
            <Tile label="Liked" value={votes ? `${Math.round((100 * t!.likes) / votes)}%` : '—'} sub={`${fmt(votes)} ratings`} />
            <Tile label="Devices" value={fmt(t!.devices)} sub="phones & browsers playing" />
            <Tile label="Live rooms" value={fmt(stats.liveRooms)} sub={`${stats.publicRooms} public now`} />
          </div>

          <Card title="Games played per day" note="Online, Local Play and one-phone games. Offline plays arrive when the phone is next online.">
            <DailyColumns data={stats.daily} />
          </Card>

          <Card
            title="Most played games, by group"
            note={mostLiked ? `Most liked: ${mostLiked.name} (${mostLiked.likePercent}% 👍 from ${mostLiked.likes + mostLiked.dislikes} ratings)` : 'Ratings appear once players start tapping 👍/👎.'}
          >
            <Legend />
            {played.length === 0 ? <p className="py-8 text-center text-subtle">No plays in this period yet.</p> : <StackedBars rows={played} />}
          </Card>

          <Card title="Every game" note="Same numbers as the charts, as a table. Sorted by plays.">
            <GameTable rows={stats.games} />
          </Card>

          <Card title="Feedback" note="What players tell us from the Feedback page: their experience, games they want, and bugs.">
            <div className="mb-2 flex flex-wrap gap-2">
              {(['all', 'experience', 'idea', 'bug'] as const).map((k) => (
                <button key={k} type="button" onClick={() => setFbKind(k)}
                  className={`rounded-full px-3 py-1 text-sm font-semibold ${fbKind === k ? 'bg-accent text-on-accent' : 'bg-elevated text-subtle'}`}>
                  {k === 'all' ? 'All' : FEEDBACK_KIND[k].label} · {k === 'all' ? feedback.length : feedback.filter((f) => f.kind === k).length}
                </button>
              ))}
            </div>
            {feedback.filter((f) => fbKind === 'all' || f.kind === fbKind).length === 0 ? (
              <p className="py-4 text-subtle">Nothing yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {feedback.filter((f) => fbKind === 'all' || f.kind === fbKind).map((f) => {
                  const K = FEEDBACK_KIND[f.kind];
                  return (
                    <li key={f.id} className="grid gap-1 py-3 text-sm">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <K.icon size={16} className={f.kind === 'bug' ? 'text-bad' : 'text-accent'} aria-hidden />
                        <span className="font-semibold">{K.label}</span>
                        {f.rating && <span className="inline-flex items-center gap-0.5 text-[#f5b301]">{Array.from({ length: f.rating }, (_, i) => <Star key={i} size={13} className="fill-current" />)}</span>}
                        <span className="text-subtle">· {f.platform}{f.appVersion ? ` ${f.appVersion}` : ''}</span>
                        <span className="ml-auto text-faint">{new Date(f.at).toLocaleString()}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words text-ink">{f.message}</p>
                      {(f.contact || f.userEmail) && (
                        <a className="w-fit font-semibold text-accent" href={`mailto:${f.contact ?? f.userEmail}?subject=Your%20ZipPlay%20feedback`}>Reply to {f.contact ?? f.userEmail}</a>
                      )}
                      {f.device && <p className="break-all text-xs text-faint">{f.device}</p>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="Reports" note="Players reporting others. In public rooms, enough reports remove a player automatically.">
            {reports.length === 0 ? (
              <p className="py-4 text-subtle">No reports. 🎉</p>
            ) : (
              <ul className="divide-y divide-line">
                {reports.map((r, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 text-sm">
                    <Flag size={16} className="text-warn" aria-hidden />
                    <span className="font-semibold">{r.targetName}</span>
                    <span className="text-subtle">reported by {r.reporterName} · {r.reason}</span>
                    <span className="text-subtle">· room {r.roomCode}{r.isPublic ? ' (public)' : ''} · {GROUP_POLICY[r.group]?.label}</span>
                    {r.autoKicked && <span className="rounded-md bg-bad/15 px-1.5 py-0.5 text-xs font-bold text-bad">removed</span>}
                    <span className="ml-auto text-faint">{new Date(r.at).toLocaleString()}</span>
                    {r.chat && r.chat.length > 0 && (
                      <ul className="w-full pl-7 text-subtle">
                        {r.chat.map((m, j) => <li key={j} className="truncate">“{m}”</li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="text-sm text-subtle">{label}</div>
      <div className="mt-1 text-3xl font-extrabold tabular-nums">{value}</div>
      <div className="text-xs text-faint">{sub}</div>
    </div>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="mt-6 rounded-3xl bg-surface p-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-subtle">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Legend() {
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm" aria-label="Legend">
      {GROUPS.map((g) => (
        <span key={g} className="inline-flex items-center gap-1.5 text-subtle">
          <span className="size-3 rounded-sm" style={{ background: SERIES[g] }} aria-hidden />{GROUP_POLICY[g].label}
        </span>
      ))}
    </div>
  );
}

/** Tooltip that follows the hovered mark. */
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null);
  const show = (e: MouseEvent | FocusEvent, lines: string[]) => {
    const host = (e.currentTarget as HTMLElement).closest('[data-chart]')!.getBoundingClientRect();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setTip({ x: r.left - host.left + r.width / 2, y: r.top - host.top, lines });
  };
  const el = tip && (
    <div role="tooltip" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-elevated px-2.5 py-1.5 text-xs shadow-lg"
      style={{ left: tip.x, top: tip.y - 6 }}>
      {tip.lines.map((l, i) => <div key={i} className={i === 0 ? 'font-bold text-ink' : 'text-subtle'}>{l}</div>)}
    </div>
  );
  return { show, hide: () => setTip(null), el };
}

/** One series over time: thin columns, 2px gaps, rounded data-ends, hover tooltip. */
function DailyColumns({ data }: { data: { day: string; plays: number }[] }) {
  const { show, hide, el } = useTip();
  const max = Math.max(1, ...data.map((d) => d.plays));
  const ticks = [0, Math.round(max / 2), max];
  const label = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <div data-chart className="relative">
      <div className="flex gap-2">
        <div className="flex h-44 flex-col-reverse justify-between text-right text-xs tabular-nums text-faint" aria-hidden>
          {ticks.map((t) => <span key={t}>{t}</span>)}
        </div>
        <div className="relative flex h-44 flex-1 items-end gap-[2px] border-b border-line" role="list" aria-label="Games played per day">
          {ticks.slice(1).map((t) => (
            <div key={t} className="pointer-events-none absolute inset-x-0 border-t border-line/60" style={{ bottom: `${(t / max) * 100}%` }} aria-hidden />
          ))}
          {data.map((d) => (
            <div key={d.day} role="listitem" tabIndex={0} aria-label={`${label(d.day)}: ${d.plays} games`}
              className="group flex h-full flex-1 items-end outline-none"
              onMouseEnter={(e) => show(e, [label(d.day), `${d.plays} game${d.plays === 1 ? '' : 's'} played`])} onMouseLeave={hide}
              onFocus={(e) => show(e, [label(d.day), `${d.plays} games played`])} onBlur={hide}>
              <div className="w-full rounded-t-[4px] group-hover:opacity-80 group-focus:opacity-80"
                style={{ height: d.plays ? `${Math.max(2, (d.plays / max) * 100)}%` : 0, background: SINGLE }} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1 flex justify-between pl-8 text-xs text-faint" aria-hidden>
        <span>{label(data[0].day)}</span>
        <span>{label(data[data.length - 1].day)}</span>
      </div>
      {el}
    </div>
  );
}

/** Horizontal bars per game, segmented by group (fixed order, 2px gaps), total labelled at the end. */
function StackedBars({ rows }: { rows: GameRow[] }) {
  const { show, hide, el } = useTip();
  const max = Math.max(1, ...rows.map((r) => r.plays));
  return (
    <div data-chart className="relative grid gap-2.5">
      {rows.map((r) => (
        <div key={r.gameId} className="grid grid-cols-[minmax(7rem,11rem)_1fr] items-center gap-3 text-sm">
          <span className="truncate text-subtle" title={r.name}>{r.name}</span>
          <div className="flex items-center gap-2">
            <div className="flex h-5 gap-[2px]" style={{ width: `${(r.plays / max) * 85}%` }}>
              {GROUPS.filter((g) => r.groups[g].plays > 0).map((g, i, shown) => (
                <div key={g} tabIndex={0} aria-label={`${r.name}, ${GROUP_POLICY[g].label}: ${r.groups[g].plays} plays`}
                  className={`h-full outline-none hover:opacity-80 focus:opacity-80 ${i === shown.length - 1 ? 'rounded-r-[4px]' : ''}`}
                  style={{ flexGrow: r.groups[g].plays, flexBasis: 0, minWidth: 3, background: SERIES[g] }}
                  onMouseEnter={(e) => show(e, [`${r.name} · ${GROUP_POLICY[g].label}`, `${fmt(r.groups[g].plays)} plays`, likeLine(r.groups[g])])}
                  onMouseLeave={hide}
                  onFocus={(e) => show(e, [`${r.name} · ${GROUP_POLICY[g].label}`, `${fmt(r.groups[g].plays)} plays`])} onBlur={hide} />
              ))}
            </div>
            <span className="tabular-nums text-ink">{fmt(r.plays)}</span>
          </div>
        </div>
      ))}
      {el}
    </div>
  );
}

const likeLine = (g: { likes: number; dislikes: number }) =>
  g.likes + g.dislikes ? `${Math.round((100 * g.likes) / (g.likes + g.dislikes))}% 👍 (${g.likes + g.dislikes} ratings)` : 'No ratings yet';

function GameTable({ rows }: { rows: GameRow[] }) {
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-faint">
          <tr>
            <th className="py-2 font-semibold">Game</th>
            <th className="py-2 text-right font-semibold">Plays</th>
            <th className="py-2 text-right font-semibold"><ThumbsUp size={14} className="inline" aria-label="Liked" /></th>
            {GROUPS.map((g) => <th key={g} className="py-2 text-right font-semibold">{GROUP_POLICY[g].label}</th>)}
            <th className="py-2 text-right font-semibold">Online</th>
            <th className="py-2 text-right font-semibold">Local</th>
            <th className="py-2 text-right font-semibold">One phone</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line tabular-nums">
          {rows.map((r) => (
            <tr key={r.gameId}>
              <td className="py-2 font-semibold">{r.name}</td>
              <td className="py-2 text-right">{fmt(r.plays)}</td>
              <td className="py-2 text-right text-subtle">{r.likePercent === null ? '—' : `${r.likePercent}% (${r.likes + r.dislikes})`}</td>
              {GROUPS.map((g) => <td key={g} className="py-2 text-right text-subtle">{r.groups[g].plays || '—'}</td>)}
              <td className="py-2 text-right text-subtle">{r.modes.online || '—'}</td>
              <td className="py-2 text-right text-subtle">{r.modes.local || '—'}</td>
              <td className="py-2 text-right text-subtle">{r.modes.solo || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
