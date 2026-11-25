import { Play, SlidersHorizontal } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router-dom';
import { CURRENT_PHASE, GROUP_POLICY, TIER_INFO, allowedTiers, effectiveTier, gameAllowed, gameName, type GameInfo, type GroupType } from '@shared/engine';
import { bundle, GROUP_COLOR } from '../lib/content';
import { useSession } from '../lib/session';
import { GROUP_ICON, gameIcon } from '../components/icons';
import { IconBadge, Page, Pill, SectionLabel, Tile } from '../components/ui';

/** Step 3: games available to this group. */
export default function Games() {
  const { session } = useSession();
  const navigate = useNavigate();
  if (!session) return <Navigate to="/" replace />;
  const color = GROUP_COLOR[session.group];
  const GroupIcon = GROUP_ICON[session.group];
  const games = bundle.games.filter((g) => gameAllowed(g, session));
  const now = games.filter((g) => g.kind === 'host' && g.phase <= CURRENT_PHASE && g.id !== 'toolkit');
  const tools = games.filter((g) => g.id === 'toolkit');
  const rooms = games.filter((g) => g.kind === 'room' && g.phase <= CURRENT_PHASE);
  const soon = games.filter((g) => g.phase > CURRENT_PHASE);
  const tier = effectiveTier(session);
  const canChangeTier = allowedTiers(session.group, false).length > 1;

  return (
    <Page>
      <div className="flex flex-wrap gap-2">
        <Pill color={color} onClick={() => navigate('/')}><GroupIcon size={16} />{GROUP_POLICY[session.group].label}</Pill>
        <Pill color={tier === 'afterDark' ? '#ff5c6c' : '#a79fc9'} onClick={canChangeTier ? () => navigate('/tier') : undefined}>
          <SlidersHorizontal size={14} />{TIER_INFO[tier].label}
        </Pill>
      </div>
      <h1 className="mt-5 text-[32px] font-extrabold tracking-tight">Pick a game</h1>
      <SectionLabel>One phone · play now</SectionLabel>
      <GameList games={now} group={session.group} onPick={(g) => navigate(`/game/${g.id}`)} />
      <SectionLabel>Everyone joins on their phone</SectionLabel>
      <GameList games={rooms} group={session.group} onPick={(g) => navigate(`/host/${g.id}`)} />
      <SectionLabel>Host tools</SectionLabel>
      <GameList games={tools} group={session.group} onPick={(g) => navigate(`/game/${g.id}`)} />
      <SectionLabel>Coming soon</SectionLabel>
      <GameList games={soon} group={session.group} />
    </Page>
  );
}

function GameList({ games, group, onPick }: { games: GameInfo[]; group: GroupType; onPick?: (g: GameInfo) => void }) {
  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {games.map((g) => {
        const Icon = gameIcon(g.id);
        return (
          <Tile key={g.id} disabled={!onPick} onClick={onPick && (() => onPick(g))} className="!p-3.5">
            <div className="flex items-center gap-3.5">
              <IconBadge color={onPick ? GROUP_COLOR[group] : '#6e6690'}><Icon size={26} /></IconBadge>
              <div className="min-w-0 flex-1">
                <div className="text-[17px] font-bold">{gameName(g, group)}</div>
                <div className="line-clamp-2 text-sm text-subtle">{g.tagline}</div>
              </div>
              {onPick ? <Play size={20} className="text-faint" /> : <span className="text-xs font-bold text-faint">Soon</span>}
            </div>
          </Tile>
        );
      })}
    </div>
  );
}
