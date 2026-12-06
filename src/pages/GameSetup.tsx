import { useMemo, useState } from 'react';
import { ArrowLeft, MonitorSmartphone, Play } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { decksFor, gameAllowed, gameName, type Card, type TimedTeamsConfig } from '@shared/engine';
import { bundle, findGame, GROUP_COLOR } from '../lib/content';
import { useSession } from '../lib/session';
import { ERROR_TEXT, joinLink, savedName, useRoom } from '../lib/room';
import { initialAvatar } from '../lib/avatar';
import { Qr } from '../components/Qr';
import { gameIcon } from '../components/icons';
import { Button, IconBadge, NameListEditor, Page, SectionLabel, Stepper } from '../components/ui';
import TimedPlay from '../play/TimedPlay';
import DeckPlay from '../play/DeckPlay';
import Toolkit from './Toolkit';

/** Setup for one game (packs, teams/players, settings), then plays it in place. */
export default function GameSetup() {
  const { id = '' } = useParams();
  const { session, players, setPlayers } = useSession();
  const navigate = useNavigate();
  const game = findGame(id);
  const decks = useMemo(() => (session && game ? decksFor(bundle.decks, game.id, session) : []), [session, game]);
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [teams, setTeams] = useState(['Team 1', 'Team 2']);
  const [roundSeconds, setRoundSeconds] = useState<number | null>(null);
  const [rounds, setRounds] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const room = useRoom();
  const [watchError, setWatchError] = useState('');
  const watchRoom = room.view && room.view.me.isHost && room.view.mode !== 'game' ? room.view : null;

  if (!session) return <Navigate to="/" replace />;
  if (!game || !gameAllowed(game, session) || game.kind !== 'host') {
    return <Page><p className="text-subtle">This game is not available for your group.</p></Page>;
  }
  if (game.engine === 'toolkit') return <Toolkit group={session.group} />;

  const color = GROUP_COLOR[session.group];
  const Icon = gameIcon(game.id);
  const cfg = game.config ?? {};
  const isTimed = game.engine === 'timedTeams';
  const playersNotTeams = cfg.playersNotTeams === true;
  const turnBased = cfg.turnBased === true;
  const timedCfg = isTimed ? (cfg as unknown as TimedTeamsConfig) : null;
  const chosen = selected ?? new Set(decks.map((d) => d.id));
  const cards: Record<string, Card> = {};
  for (const d of decks) if (chosen.has(d.id)) for (const c of d.cards) cards[c.id] = c;
  const contestants = isTimed && !playersNotTeams ? teams : players;
  const minContestants = isTimed ? (playersNotTeams ? 1 : 2) : turnBased ? 2 : 0;
  const cardCount = Object.keys(cards).length;
  const canStart = cardCount > 0 && contestants.length >= minContestants;

  const toggleWatch = async () => {
    setWatchError('');
    if (watchRoom) return room.leave();
    const res = await room.create({ name: savedName() || 'Host', avatar: initialAvatar(null), group: session.group, tier: session.tier });
    if (!res.ok) setWatchError(ERROR_TEXT[res.error] ?? ERROR_TEXT.bad_request);
  };

  if (playing) {
    const exit = () => {
      if (watchRoom) void room.send('mirror:stop');
      setPlaying(false);
    };
    const onMirror = watchRoom ? room.mirror : undefined;
    return isTimed ? (
      <TimedPlay
        game={game}
        group={session.group}
        config={{ ...timedCfg!, roundSeconds: roundSeconds ?? timedCfg!.roundSeconds, roundsPerTeam: rounds ?? timedCfg!.roundsPerTeam }}
        teams={contestants}
        cards={cards}
        onExit={exit}
        onMirror={onMirror}
      />
    ) : (
      <DeckPlay game={game} group={session.group} players={turnBased ? players : []} cards={cards} onExit={exit} onMirror={onMirror} />
    );
  }

  return (
    <Page className="pb-36">
      <div className="mb-4 flex items-center gap-2">
        <button type="button" aria-label="Back" onClick={() => navigate('/games')} className="-ml-2 rounded-full p-2 hover:bg-surface">
          <ArrowLeft />
        </button>
        <h1 className="text-lg font-bold">{gameName(game, session.group)}</h1>
      </div>
      <div className="flex items-center gap-3.5">
        <IconBadge color={color} size={56}><Icon size={30} /></IconBadge>
        <p className="text-[16px]">{game.tagline}</p>
      </div>

      <SectionLabel>How to play</SectionLabel>
      <ol className="grid gap-2">
        {game.howToPlay.map((step, i) => (
          <li key={i} className="flex gap-2 text-subtle">
            <span className="font-extrabold" style={{ color }}>{i + 1}.</span>
            {step}
          </li>
        ))}
      </ol>

      {decks.length > 1 && (
        <>
          <SectionLabel>Card packs</SectionLabel>
          <div className="flex flex-wrap gap-2">
            {decks.map((d) => {
              const on = chosen.has(d.id);
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    const next = new Set(chosen);
                    if (on) next.delete(d.id);
                    else next.add(d.id);
                    setSelected(next);
                  }}
                  className={`rounded-xl border px-3 py-2 font-semibold ${on ? 'border-accent bg-accent/20' : 'border-line bg-elevated text-subtle'}`}
                >
                  {on ? '✓ ' : ''}{d.title} · {d.cards.length}
                </button>
              );
            })}
          </div>
        </>
      )}

      {isTimed && !playersNotTeams && (
        <>
          <SectionLabel>Teams</SectionLabel>
          <NameListEditor names={teams} onChange={setTeams} hint="Add a team" max={8} />
        </>
      )}
      {(playersNotTeams || turnBased) && (
        <>
          <SectionLabel>Players</SectionLabel>
          <NameListEditor names={players} onChange={setPlayers} />
        </>
      )}
      {timedCfg && (
        <>
          <SectionLabel>Settings</SectionLabel>
          {timedCfg.roundSeconds >= 30 && (
            <Stepper label="Seconds per round" value={roundSeconds ?? timedCfg.roundSeconds} step={15} min={30} max={180} onChange={setRoundSeconds} />
          )}
          <Stepper label={playersNotTeams ? 'Turns per player' : 'Rounds per team'} value={rounds ?? timedCfg.roundsPerTeam} min={1} max={10} onChange={setRounds} />
        </>
      )}

      <SectionLabel>Watchers</SectionLabel>
      <div className="rounded-3xl bg-surface p-4">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={!!watchRoom} onChange={toggleWatch} />
          <span>
            <span className="flex items-center gap-2 font-bold"><MonitorSmartphone size={18} /> Let others watch on their phones</span>
            <span className="text-sm text-subtle">They see scores, the timer and played cards: handy for keeping score fair. Needs internet.</span>
          </span>
        </label>
        {watchError && <p className="mt-2 text-sm text-warn">{watchError}</p>}
        {watchRoom && (
          <div className="mt-4 flex items-center gap-4">
            <Qr text={joinLink(watchRoom.code)} size={120} />
            <div>
              <div className="text-sm text-subtle">Room code</div>
              <div className="text-3xl font-black tracking-[0.2em]" style={{ color }}>{watchRoom.code}</div>
              <div className="text-sm text-subtle">{watchRoom.players.length - 1} watching</div>
            </div>
          </div>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-bg via-bg to-transparent px-4 pb-5 pt-8">
        <div className="mx-auto max-w-xl">
          {!canStart && (
            <p className="mb-2 text-sm text-warn">
              {cardCount === 0 ? 'Pick at least one card pack.' : `Add at least ${minContestants} ${playersNotTeams || turnBased ? 'players' : 'teams'}.`}
            </p>
          )}
          <Button className="flex w-full items-center justify-center gap-2" disabled={!canStart} onClick={() => setPlaying(true)}>
            <Play size={20} /> Let's play
          </Button>
        </div>
      </div>
    </Page>
  );
}
