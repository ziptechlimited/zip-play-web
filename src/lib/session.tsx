import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GROUP_POLICY, effectiveTier, type GroupType, type Session, type Tier } from '@shared/engine';
import { GROUP_COLOR } from './content';
import { load, save } from './storage';

interface SessionCtx {
  session: Session | null;
  chooseGroup: (g: GroupType) => void;
  chooseTier: (t: Tier) => void;
  players: string[];
  setPlayers: (names: string[]) => void;
}

const Ctx = createContext<SessionCtx | null>(null);

function sanitize(s: Session | null): Session | null {
  if (!s || !(s.group in GROUP_POLICY)) return null;
  return { ...s, isPublic: false, tier: effectiveTier({ ...s, isPublic: false }) };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => sanitize(load<Session | null>('session', null)));
  const [players, setPlayersState] = useState<string[]>(() => load<string[]>('players', []));

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', session ? GROUP_COLOR[session.group] : '#8b5cf6');
  }, [session]);

  const value = useMemo<SessionCtx>(() => {
    const set = (s: Session) => {
      const clean = sanitize(s);
      setSession(clean);
      save('session', clean);
    };
    return {
      session,
      chooseGroup: (group) => set({ group, tier: GROUP_POLICY[group].defaultTier, isPublic: false }),
      chooseTier: (tier) => session && set({ ...session, tier }),
      players,
      setPlayers: (names) => {
        setPlayersState(names);
        save('players', names);
      },
    };
  }, [session, players]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSession() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSession outside SessionProvider');
  return ctx;
}
