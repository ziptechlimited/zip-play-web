import { useEffect, useRef, useState } from 'react';
import { useRoomSounds } from '../room/useRoomSounds';
import { SoundToggle } from '../components/SoundToggle';
import { Flag, Globe, LogOut, WifiOff } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { REPORT_REASONS, gameName, type ReportReason, type RoomView } from '@shared/engine';
import { findGame } from '../lib/content';
import { ERROR_TEXT, useRoom } from '../lib/room';
import { Button, Confirm, Page, Pill } from '../components/ui';
import { RateGame } from '../components/RateGame';
import { RulesButton } from '../components/Rules';
import Lobby from '../room/Lobby';
import ImposterGame from '../room/ImposterGame';
import MostLikelyGame from '../room/MostLikelyGame';
import TwoTruthsGame from '../room/TwoTruthsGame';
import MirrorWatch from '../room/MirrorWatch';
import TwentyQuestionsGame from '../room/TwentyQuestionsGame';
import TriviaGame from '../room/TriviaGame';
import GuessColleagueGame from '../room/GuessColleagueGame';
import HotTakesGame from '../room/HotTakesGame';
import LudoGame from '../room/LudoGame';
import ChessGame from '../room/ChessGame';
import CardGame from '../room/CardGame';
import LineOfFiveGame from '../room/LineOfFiveGame';
import FunnyAnswersGame from '../room/FunnyAnswersGame';
import MafiaGame from '../room/MafiaGame';
import { CallBar, Talk } from '../room/Talk';
import { LateJoiners, OfflinePlayers, WatchingBanner } from '../room/Presence';

const GAMES: Record<string, typeof ImposterGame> = {
  imposter: ImposterGame,
  'most-likely-to': MostLikelyGame,
  'two-truths': TwoTruthsGame,
  'twenty-questions': TwentyQuestionsGame,
  trivia: TriviaGame,
  'guess-the-colleague': GuessColleagueGame,
  'hot-takes': HotTakesGame,
  ludo: LudoGame,
  chess: ChessGame,
  shapes: CardGame,
  joker: CardGame,
  'line-of-five': LineOfFiveGame,
  'funny-answers': FunnyAnswersGame,
  mafia: MafiaGame,
};

/** Phases where a game (or a round of it) has finished: a good moment to ask for a rating. */
const FINISHED = ['final', 'result', 'over'];
const screenKey = (v: RoomView) => {
  const g = v.game as { phase?: string; round?: number; games?: number } | null;
  return findGame(v.gameId ?? '')?.config?.table ? `${v.gameId}:${g?.games ?? ''}` : `${v.gameId}:${g?.phase}:${g?.round ?? ''}`;
};
const isFinished = (game: unknown) => {
  const g = game as { phase?: string; status?: string } | null;
  return FINISHED.includes(g?.phase ?? '') || (!!g?.status && g.status !== 'playing');
};

export default function RoomPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { view, status, closed, resume, resuming, leave, send } = useRoom();
  useRoomSounds(view);
  /** How getting back into this room's seat went: no seat here, ok, slow/offline (keep trying), or a real failure. */
  const [outcome, setOutcome] = useState<'none' | 'ok' | 'offline' | 'failed' | null>(null);
  const resumeRef = useRef(resume);
  resumeRef.current = resume;
  const [leaving, setLeaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [lastPlay, setLastPlay] = useState<{ playId: string; gameId: string } | null>(null);
  const upper = code.toUpperCase();
  const here = view?.code === upper ? view : null;

  // Remember the last game played here, to ask for a rating back in the lobby.
  useEffect(() => {
    if (here?.playId && here.gameId) setLastPlay({ playId: here.playId, gameId: here.gameId });
  }, [here?.playId, here?.gameId]);

  // Try to take this device's seat back; after a slow/offline answer, try again once connected.
  useEffect(() => {
    if (here) return;
    if (outcome !== null && !(outcome === 'offline' && status === 'online')) return;
    let current = true;
    void resumeRef.current(upper).then((res) => {
      if (current) setOutcome(res === null ? 'none' : res.ok ? 'ok' : (res.error as string) === 'offline' ? 'offline' : 'failed');
    });
    return () => {
      current = false;
    };
  }, [here, outcome, status, upper]);

  if (closed && !here) {
    return (
      <Page>
        <h1 className="text-2xl font-extrabold">You're out of the room</h1>
        <p className="mt-2 text-subtle">{ERROR_TEXT[closed] ?? 'The room closed.'}</p>
        <Button className="mt-6" onClick={() => navigate(`/join/${upper}`)}>Join again</Button>
      </Page>
    );
  }
  if (!here) {
    // Only send people to the join page when their seat is really gone, never because the network was slow.
    if ((outcome === 'none' || outcome === 'failed') && !resuming && status === 'online') return <Navigate to={`/join/${upper}`} replace />;
    return (
      <Page>
        <p className="text-subtle">{status === 'offline' ? ERROR_TEXT.offline : outcome === 'offline' ? 'Getting you back into your seat…' : 'Connecting…'}</p>
        {outcome === 'offline' && <Button variant="outline" className="mt-4" onClick={() => setOutcome(null)}>Try again</Button>}
      </Page>
    );
  }

  const Game = here.mode === 'game' && here.gameId ? GAMES[here.gameId] : null;
  const info = here.gameId ? findGame(here.gameId) : undefined;
  return (
    // Room for the floating chat button below the last game button.
    <Page className="pb-28">
      <div className="mb-4 flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-lg font-bold">
          {here.mode === 'lobby' ? 'Lobby' : info ? gameName(info, here.group) : 'ZipPlay'}
          <span className="ml-2 text-sm font-semibold tracking-widest text-faint">{here.code}</span>
        </span>
        {here.isPublic && <Pill color="#2edb8a"><Globe size={14} />Public</Pill>}
        {here.mode === 'game' && here.me.isHost && (
          <Button variant="outline" className="!min-h-9 shrink-0 !px-2.5 text-sm" onClick={() => send('game:end')}>End<span className="hidden sm:inline">&nbsp;game</span></Button>
        )}
        {here.mode !== 'lobby' && <RulesButton gameId={here.gameId} group={here.group} />}
        {here.players.length > 1 && (
          <button type="button" aria-label="Report a player" onClick={() => setReporting(true)} className="rounded-full p-2 text-subtle hover:bg-surface"><Flag size={18} /></button>
        )}
        <SoundToggle />
        <button type="button" aria-label="Leave room" onClick={() => setLeaving(true)} className="rounded-full p-2 text-subtle hover:bg-surface"><LogOut size={20} /></button>
      </div>
      {status !== 'online' && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-warn/15 px-4 py-3 text-warn"><WifiOff size={18} /> Reconnecting…</div>
      )}
      <CallBar view={here} />
      <WatchingBanner view={here} />
      <LateJoiners view={here} />
      <OfflinePlayers view={here} />
      {here.mode === 'lobby' && lastPlay && (
        <RateGame playId={lastPlay.playId} gameId={lastPlay.gameId} group={here.group} title={`Enjoy ${findGame(lastPlay.gameId) ? gameName(findGame(lastPlay.gameId)!, here.group) : 'that game'}?`} />
      )}
      {here.mode === 'lobby' && <Lobby view={here} />}
      {Game && (
        // Re-keyed on every phase, so each new screen of a game slides in. Board and
        // card games change phase every move, so they only re-key per game.
        <div key={screenKey(here)} className="animate-phase-in">
          <Game view={here} />
        </div>
      )}
      {Game && isFinished(here.game) && (
        <RateGame playId={here.playId} gameId={here.gameId!} group={here.group} />
      )}
      {here.mode === 'mirror' && here.mirror && <div className="animate-phase-in"><MirrorWatch view={here} /></div>}
      <Talk view={here} />
      {reporting && <ReportDialog view={here} onClose={() => setReporting(false)} />}
      {leaving && (
        <Confirm title="Leave the room?" body={here.me.isHost ? 'Someone else will become host.' : 'You can join again with the code.'} ok="Leave"
          onCancel={() => setLeaving(false)} onOk={async () => { await leave(); navigate('/'); }} />
      )}
    </Page>
  );
}

const REASON_TEXT: Record<ReportReason, string> = {
  offensive: 'Offensive or hurtful',
  spam: 'Spam or flooding',
  cheating: 'Cheating',
  other: 'Something else',
};

function ReportDialog({ view, onClose }: { view: RoomView; onClose: () => void }) {
  const { send } = useRoom();
  const [target, setTarget] = useState<string | null>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [sent, setSent] = useState(false);
  const others = view.players.filter((p) => p.id !== view.me.id);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-5" role="dialog" aria-modal="true" aria-label="Report a player">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-6">
        {sent ? (
          <>
            <h2 className="text-xl font-extrabold">Thanks for telling us</h2>
            <p className="mt-2 text-subtle">
              {view.isPublic ? 'If several people report the same player, they are removed automatically. ' : 'The host can remove players from the room. '}
              ZipTech reviews reports.
            </p>
            <Button className="mt-5 w-full" onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-extrabold">Report a player</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {others.map((p) => (
                <button key={p.id} type="button" onClick={() => setTarget(p.id)}
                  className={`rounded-xl border px-3 py-2 font-semibold ${target === p.id ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>{p.name}</button>
              ))}
            </div>
            <div className="mt-4 grid gap-2">
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex items-center gap-3 rounded-xl bg-elevated px-3 py-2.5">
                  <input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} className="accent-[var(--accent)]" />
                  {REASON_TEXT[r]}
                </label>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>Cancel</Button>
              <Button variant="bad" disabled={!target || !reason} onClick={async () => {
                const res = await send('room:report', { playerId: target, reason });
                if (res.ok) setSent(true);
              }}>Report</Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
