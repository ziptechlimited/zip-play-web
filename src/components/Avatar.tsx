import { useRef, useState } from 'react';
import { Camera, Loader2 } from 'lucide-react';
import { AVATARS, avatarPreset, defaultAvatar, isPhotoAvatar } from '@shared/engine';
import { UPLOAD_ERROR_TEXT, uploadAvatar, useFeatures } from '../lib/avatar';
import { useAuth } from '../lib/auth';

/** A player's avatar: preset emoji disc, or their photo (falls back to a preset if it won't load). */
export function Avatar({ avatar, seed = '', size = 40, className = '' }: { avatar?: string | null; seed?: string; size?: number; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  const photo = isPhotoAvatar(avatar) && broken !== avatar ? avatar : null;
  if (photo) {
    return (
      <img src={photo} alt="" width={size} height={size} referrerPolicy="no-referrer" onError={() => setBroken(photo)}
        className={`shrink-0 rounded-full bg-elevated object-cover ${className}`} style={{ width: size, height: size }} />
    );
  }
  const p = avatarPreset(avatar) ?? avatarPreset(defaultAvatar(seed))!;
  return (
    <span aria-hidden className={`inline-flex shrink-0 select-none items-center justify-center rounded-full leading-none ${className}`}
      style={{ width: size, height: size, background: p.bg, fontSize: Math.round(size * 0.58) }}>
      {p.emoji}
    </span>
  );
}

/**
 * Pick a preset avatar or upload a photo. `presetsOnly` for public rooms,
 * which never show photos.
 */
export function AvatarPicker({ value, onChange, presetsOnly = false, label = 'Your avatar' }: {
  value: string; onChange: (avatar: string) => void; presetsOnly?: boolean; label?: string;
}) {
  const features = useFeatures();
  const { token } = useAuth();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canUpload = !presetsOnly && !!features?.photos;

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError('');
    const r = await uploadAvatar(file, token);
    setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
    if (!r.ok) return setError(UPLOAD_ERROR_TEXT[r.error]);
    onChange(r.url);
  };

  return (
    // min-w-0: inside a form grid the 6-wide avatar grid must shrink to the screen, not stretch the page.
    <div className="grid min-w-0 gap-2">
      <span className="text-sm font-semibold text-subtle">{label}</span>
      <div className="flex items-center gap-4 rounded-2xl bg-surface p-3">
        <Avatar avatar={presetsOnly && isPhotoAvatar(value) ? null : value} seed={value} size={64} />
        <div className="flex-1 text-sm text-subtle">
          {presetsOnly ? 'Public rooms show avatars, not photos.' : canUpload ? 'Pick one below, or use a photo.' : 'Pick one below.'}
        </div>
        {canUpload && (
          <>
            <button type="button" disabled={busy} onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-xl border border-line px-3 py-2 text-sm font-semibold disabled:opacity-50">
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}{busy ? 'Uploading…' : 'Use a photo'}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className="hidden"
              onChange={(e) => void pick(e.target.files?.[0])} />
          </>
        )}
      </div>
      {error && <p className="text-sm text-warn">{error}</p>}
      <div role="radiogroup" aria-label="Avatars" className="grid w-full grid-cols-6 gap-2 sm:grid-cols-8">
        {AVATARS.map((a) => {
          const ref = `a:${a.id}`;
          const on = value === ref;
          return (
            <button key={a.id} type="button" role="radio" aria-checked={on} aria-label={a.id} onClick={() => onChange(ref)}
              className={`flex aspect-square items-center justify-center rounded-full transition active:scale-95 ${on ? 'ring-4 ring-accent' : 'ring-1 ring-line'}`}
              style={{ background: a.bg }}>
              <span className="text-2xl leading-none sm:text-[26px]">{a.emoji}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
