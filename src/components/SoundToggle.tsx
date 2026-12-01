import { Volume2, VolumeX } from 'lucide-react';
import { updateSettings, useSettings } from '../lib/settings';
import { play } from '../lib/sound';

/** Quick mute/unmute for game screens. The full controls are on /settings. */
export function SoundToggle({ className = '' }: { className?: string }) {
  const { sound } = useSettings();
  return (
    <button
      type="button"
      aria-label={sound ? 'Mute sounds' : 'Unmute sounds'}
      aria-pressed={!sound}
      onClick={() => {
        updateSettings({ sound: !sound });
        if (!sound) void play('pop');
      }}
      className={`rounded-full p-2 text-subtle hover:bg-surface ${className}`}
    >
      {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
    </button>
  );
}
