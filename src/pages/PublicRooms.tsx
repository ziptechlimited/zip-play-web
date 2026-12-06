import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Globe, RefreshCw, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { GROUPS, GROUP_POLICY, gameName, type GroupType, type PublicRoomInfo } from '@shared/engine';
import { findGame, GROUP_COLOR } from '../lib/content';
import { SERVER_URL } from '../lib/room';
import { Avatar } from '../components/Avatar';
import { Page, Pill, Tile } from '../components/ui';

/** Open rooms anyone can join. Always Clean content. */
export default function PublicRooms() {
  const navigate = useNavigate();
  const [group, setGroup] = useState<GroupType | null>(null);
  const [rooms, setRooms] = useState<PublicRoomInfo[] | null>(null);
  const [error, setError] = useState(false);
  // Only the newest request may update the list (a slow older one must not
  // overwrite a newer filter's results).
  const latest = useRef(0);

  const load = async () => {
    const id = ++latest.current;
    try {
      const r = await fetch(`${SERVER_URL}/rooms/public${group ? `?group=${group}` : ''}`);
      const body = await r.json();
      if (id !== latest.current) return;
      setRooms(body.rooms);
      setError(false);
    } catch {
      if (id === latest.current) setError(true);
    }
  };
  useEffect(() => {
    setRooms(null);
    void load();
    const id = setInterval(load, 10_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group]);

  return (
    <Page>
      <button type="button" aria-label="Back" onClick={() => navigate('/')} className="-ml-2 mb-3 rounded-full p-2 hover:bg-surface"><ArrowLeft /></button>
      <h1 className="text-[32px] font-extrabold tracking-tight">Public rooms</h1>
      <p className="mt-2 text-subtle">Open games anyone can join. Always Clean content; report anyone who spoils it.
        By joining you agree to the <Link to="/terms" className="font-semibold text-accent">community rules</Link>.</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setGroup(null)} className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${group === null ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>All</button>
        {GROUPS.map((g) => (
          <button key={g} type="button" onClick={() => setGroup(g)}
            className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${group === g ? 'border-accent bg-accent/20' : 'border-line bg-elevated'}`}>
            {GROUP_POLICY[g].label}
          </button>
        ))}
        <button type="button" aria-label="Refresh" onClick={() => void load()} className="ml-auto rounded-xl p-2 text-subtle hover:bg-surface"><RefreshCw size={18} /></button>
      </div>
      <div className="mt-5 grid gap-2.5">
        {error && <p className="text-warn">Can't reach the ZipPlay server right now.</p>}
        {rooms?.length === 0 && (
          <div className="rounded-3xl bg-surface p-6 text-center text-subtle">
            <Globe className="mx-auto mb-2" />No public rooms right now. Host one from any "Everyone joins" game.
          </div>
        )}
        {rooms?.map((r) => {
          const game = r.gameId ? findGame(r.gameId) : undefined;
          return (
            <Tile key={r.code} onClick={() => navigate(`/join/${r.code}`)} className="!p-3.5">
              <div className="flex items-center gap-3">
                <Avatar avatar={r.hostAvatar} seed={r.code} size={40} />
                <div className="flex-1">
                  <div className="font-bold">{r.hostName}'s room <span className="ml-1 text-sm tracking-widest text-faint">{r.code}</span></div>
                  <div className="text-sm text-subtle">
                    {game ? gameName(game, r.group) : 'Picking a game'}{r.mode === 'game' ? ' · in progress' : ''}
                  </div>
                </div>
                <Pill color={GROUP_COLOR[r.group]}>{GROUP_POLICY[r.group].label}</Pill>
                <span className="inline-flex items-center gap-1 text-sm text-subtle"><Users size={16} />{r.players}/{r.maxPlayers}</span>
              </div>
            </Tile>
          );
        })}
      </div>
    </Page>
  );
}
