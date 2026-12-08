// One socket connection to the room server, shared by the whole app.
// Remembers the current seat so a dropped connection resumes automatically.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { play } from './sound';
import { io, type Socket } from 'socket.io-client';
import { PROTOCOL_VERSION, type GroupType, type MirrorView, type RoomError, type RoomView, type Tier } from '@shared/engine';
import { load, save } from './storage';

export const SERVER_URL: string =
  import.meta.env.VITE_SERVER_URL ?? `${location.protocol}//${location.hostname}:4000`;

export type Status = 'idle' | 'connecting' | 'online' | 'offline';
interface Seat { code: string; token: string; playerId: string }
type Res = { ok: true; [k: string]: unknown } | { ok: false; error: RoomError };

export const ERROR_TEXT: Record<string, string> = {
  auth_required: 'Sign in to open a public room.',
  update_required: 'This version of ZipPlay is out of date. Refresh the page to update.',
  not_found: "That room doesn't exist (or has closed). Check the code.",
  room_full: 'That room is full.',
  bad_name: 'Pick a name with 1–20 letters or numbers.',
  name_taken: 'Someone in the room already has that name.',
  bad_token: 'Your seat has expired. Join again.',
  not_host: 'Only the host can do that.',
  bad_game: "That game isn't available for this room.",
  not_enough_players: 'Not enough players yet.',
  rate_limited: 'Slow down a little!',
  kicked: 'The host removed you from this room.',
  bad_request: 'Something went wrong. Try again.',
  offline: "Can't reach the ZipPlay server. If nobody has played for a while it may be waking up (up to a minute). Try again shortly.",
  opened_elsewhere: 'You opened this room on another tab or device.',
};

interface RoomCtx {
  status: Status;
  view: RoomView | null;
  closed: string | null;
  create: (p: { name: string; avatar: string; group: GroupType; tier: Tier; gameId?: string | null; public?: boolean; auth?: string | null }) => Promise<Res>;
  join: (code: string, name: string, avatar: string) => Promise<Res>;
  resume: (code: string) => Promise<Res | null>;
  leave: () => Promise<void>;
  send: (event: string, payload?: object) => Promise<Res>;
  act: (action: { type: string; [k: string]: unknown }) => Promise<Res>;
  /** Host: add a computer player ('bot') or a player on this device ('local'). */
  addSeat: (kind: 'bot' | 'local', name?: string, avatar?: string) => Promise<Res>;
  mirror: (view: MirrorView) => void;
}

const Ctx = createContext<RoomCtx | null>(null);

export function RoomProvider({ children }: { children: ReactNode }) {
  const socketRef = useRef<Socket | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [view, setView] = useState<RoomView | null>(null);
  const [closed, setClosed] = useState<string | null>(null);

  const socket = useCallback((): Socket => {
    if (socketRef.current) return socketRef.current;
    const s = io(SERVER_URL, { transports: ['websocket'], reconnectionDelayMax: 4000 });
    socketRef.current = s;
    setStatus('connecting');
    s.on('connect', () => {
      setStatus('online');
      const seat = load<Seat | null>('seat', null);
      if (seat) {
        s.timeout(4000).emitWithAck('room:resume', { v: PROTOCOL_VERSION, code: seat.code, token: seat.token }).then(
          (res: Res) => {
            // Only forget the seat if it's still the current one: the user may
            // have created or joined another room while this was in flight.
            if (!res.ok && load<Seat | null>('seat', null)?.token === seat.token) {
              save('seat', null);
              setClosed(res.error);
              setView((v) => (v?.code === seat.code ? null : v));
            }
          },
          () => {},
        );
      }
    });
    s.on('disconnect', () => setStatus('offline'));
    s.on('connect_error', () => setStatus('offline'));
    s.on('room:state', (v: RoomView) => {
      setView(v);
      setClosed(null);
    });
    s.on('room:closed', ({ reason }: { reason: string }) => {
      save('seat', null);
      setView(null);
      setClosed(reason);
    });
    return s;
  }, []);

  useEffect(() => () => void socketRef.current?.disconnect(), []);

  // Wake the server early: a sleeping free-tier host takes up to a minute to
  // start, so begin as soon as the site opens rather than when someone joins.
  useEffect(() => {
    fetch(`${SERVER_URL}/health`).catch(() => {});
  }, []);

  const value = useMemo<RoomCtx>(() => {
    const emit = async (event: string, payload: object = {}): Promise<Res> => {
      try {
        return (await socket().timeout(5000).emitWithAck(event, payload)) as Res;
      } catch {
        return { ok: false, error: 'offline' as RoomError };
      }
    };
    const seated = (res: Res) => {
      if (res.ok) {
        save('seat', { code: res.code, token: res.token, playerId: res.playerId });
        setClosed(null);
      }
      return res;
    };
    let lastMirror = '';
    return {
      status,
      view,
      closed,
      create: async (p) => seated(await emit('room:create', { v: PROTOCOL_VERSION, ...p })),
      join: async (code, name, avatar) => seated(await emit('room:join', { v: PROTOCOL_VERSION, code, name, avatar })),
      resume: async (code) => {
        const seat = load<Seat | null>('seat', null);
        if (!seat || seat.code !== code.toUpperCase()) return null;
        const res = await emit('room:resume', { v: PROTOCOL_VERSION, code: seat.code, token: seat.token });
        if (!res.ok && load<Seat | null>('seat', null)?.token === seat.token) save('seat', null);
        return res;
      },
      leave: async () => {
        // Forget the seat first so closing the tab mid-leave can't resurrect it.
        save('seat', null);
        setView(null);
        await emit('room:leave');
      },
      send: emit,
      act: (action) => {
        // A soft pop confirms your vote/answer (the automatic timeUp call is silent).
        if (action.type !== 'timeUp') void play('pop');
        // Pass and play: act for the seat on screen.
        return emit('game:action', view?.seats ? { action, as: view.me.id } : { action });
      },
      addSeat: (kind, name, avatar) => emit('room:addSeat', { kind, name, avatar }),
      mirror: (v) => {
        const json = JSON.stringify(v);
        if (json === lastMirror) return;
        lastMirror = json;
        void emit('mirror:update', { view: v });
      },
    };
  }, [socket, status, view, closed]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useRoom() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useRoom outside RoomProvider');
  return ctx;
}

export const savedName = () => load<string>('myName', '');
export const rememberName = (name: string) => save('myName', name);

export const nameOf = (view: RoomView, id: string | null | undefined) =>
  view.players.find((p) => p.id === id)?.name ?? 'Someone';

export const avatarOf = (view: RoomView, id: string | null | undefined) => view.players.find((p) => p.id === id)?.avatar ?? null;

export const joinLink = (code: string) => `${location.origin}/join/${code}`;
