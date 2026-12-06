import { Navigate, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Tier from './pages/Tier';
import Games from './pages/Games';
import GameSetup from './pages/GameSetup';
import Join from './pages/Join';
import HostRoom from './pages/HostRoom';
import RoomPage from './pages/RoomPage';
import SignIn from './pages/SignIn';
import PublicRooms from './pages/PublicRooms';
import Admin from './pages/Admin';
import DeleteAccount from './pages/DeleteAccount';
import Settings from './pages/Settings';
import Feedback from './pages/Feedback';
import { Privacy, Terms } from './pages/Legal';
import { useSession } from './lib/session';

export default function App() {
  const { session } = useSession();
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/tier" element={<Tier />} />
      <Route path="/games" element={<Games />} />
      <Route path="/game/:id" element={<GameSetup />} />
      <Route path="/join" element={<Join />} />
      <Route path="/join/:code" element={<Join />} />
      <Route path="/host/:gameId" element={<HostRoom />} />
      <Route path="/room/:code" element={<RoomPage />} />
      <Route path="/signin" element={<SignIn />} />
      <Route path="/public" element={<PublicRooms />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/account/delete" element={<DeleteAccount />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="/feedback" element={<Feedback />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="*" element={<Navigate to={session ? '/games' : '/'} replace />} />
    </Routes>
  );
}
