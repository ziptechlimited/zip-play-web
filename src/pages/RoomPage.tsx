import { useEffect, useState } from 'react';
import { LogOut, WifiOff } from 'lucide-react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { gameName } from '@shared/engine';
import { findGame } from '../lib/content';
import { ERROR_TEXT, useRoom } from '../lib/room';
import { Button, Confirm, Page } from '../components/ui';
import Lobby from '../room/Lobby';
import ImposterGame from '../room/ImposterGame';
import MostLikelyGame from '../room/MostLikelyGame';
import TwoTruthsGame from '../room/TwoTruthsGame';
import MirrorWatch from '../room/MirrorWatch';

const GAMES: Record<string, typeof ImposterGame> = {
  imposter: ImposterGame,
  'most-likely-to': MostLikelyGame,
  'two-truths': TwoTruthsGame,
};

export default function RoomPage() {
  const { code = '' } = useParams();
  const navigate = useNavigate();
  const { view, status, closed, resume, leave, send } = useRoom();
  const [tried, setTried] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const upper = code.toUpperCase();
  const here = view?.code === upper ? view : null;

  useEffect(() => {
    if (here || tried) return;
    void resume(upper).then(() => setTried(true));
  }, [here, tried, upper, resume]);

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
    if (tried && status === 'online') return <Navigate to={`/join/${upper}`} replace />;
    return <Page><p className="text-subtle">{status === 'offline' ? ERROR_TEXT.offline : 'Connecting…'}</p></Page>;
  }

  const Game = here.mode === 'game' && here.gameId ? GAMES[here.gameId] : null;
  const info = here.gameId ? findGame(here.gameId) : undefined;
  return (
    <Page>
      <div className="mb-4 flex items-center gap-2">
        <span className="flex-1 truncate text-lg font-bold">
          {here.mode === 'lobby' ? 'Lobby' : info ? gameName(info, here.group) : 'ZipPlay'}
          <span className="ml-2 text-sm font-semibold tracking-widest text-faint">{here.code}</span>
        </span>
        {here.mode === 'game' && here.me.isHost && <Button variant="outline" className="!min-h-10 !px-3 text-sm" onClick={() => send('game:end')}>End game</Button>}
        <button type="button" aria-label="Leave room" onClick={() => setLeaving(true)} className="rounded-full p-2 text-subtle hover:bg-surface"><LogOut size={20} /></button>
      </div>
      {status !== 'online' && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl bg-warn/15 px-4 py-3 text-warn"><WifiOff size={18} /> Reconnecting…</div>
      )}
      {here.mode === 'lobby' && <Lobby view={here} />}
      {Game && <Game view={here} />}
      {here.mode === 'mirror' && here.mirror && <MirrorWatch view={here} />}
      {leaving && (
        <Confirm title="Leave the room?" body={here.me.isHost ? 'Someone else will become host.' : 'You can join again with the code.'} ok="Leave"
          onCancel={() => setLeaving(false)} onOk={async () => { await leave(); navigate('/'); }} />
      )}
    </Page>
  );
}
