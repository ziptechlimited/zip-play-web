import { useEffect, useRef } from 'react';
import { roomPhaseSound, type RoomView } from '@shared/engine';
import { play } from '../lib/sound';

/**
 * Plays the room's sounds: a "bloop" when someone joins, and the shared
 * phase sounds (round start, drumroll reveal, fanfare...) as the game moves
 * on. The first view after opening or rejoining a room stays silent.
 */
export function useRoomSounds(view: RoomView | null) {
  const prev = useRef<RoomView | null>(null);
  useEffect(() => {
    const before = prev.current;
    prev.current = view;
    if (!view || !before || before.code !== view.code) return;
    if (view.players.length > before.players.length) void play('join');
    if (view.mode !== 'game' || !view.gameId) return;
    const prevGame = before.mode === 'game' && before.gameId === view.gameId ? (before.game as { phase?: string } | null) : null;
    const sound = roomPhaseSound(view.gameId, prevGame, view.game as { phase?: string } | null);
    if (sound) void play(sound);
  }, [view]);
}
