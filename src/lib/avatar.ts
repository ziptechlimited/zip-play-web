// The player's avatar (preset or photo) and photo uploads.
import { useEffect, useState } from 'react';
import { AVATARS, isPhotoAvatar } from '@shared/engine';
import { SERVER_URL } from './room';
import { load, save } from './storage';

/** Last avatar picked on this device, or null. */
export const savedAvatar = () => load<string | null>('myAvatar', null);
export const rememberAvatar = (avatar: string) => save('myAvatar', avatar);

/** Device choice, then the account's profile picture, then a random preset. */
export function initialAvatar(profile: string | null | undefined): string {
  return savedAvatar() ?? profile ?? `a:${AVATARS[Math.floor(Math.random() * AVATARS.length)].id}`;
}

/** Public rooms only show presets: a photo choice falls back to this. */
export const presetOnly = (avatar: string, fallback: string) => (isPhotoAvatar(avatar) ? fallback : avatar);

// ── Server features (photo uploads may be switched off) ────────────────────

export interface Features {
  photos: boolean;
  google: boolean;
}
let featuresPromise: Promise<Features> | null = null;
export function fetchFeatures(): Promise<Features> {
  featuresPromise ??= fetch(`${SERVER_URL}/health`)
    .then((r) => r.json())
    .then((j) => ({ photos: !!j.features?.photos, google: !!j.features?.google }))
    .catch(() => {
      featuresPromise = null; // try again next time
      return { photos: false, google: false };
    });
  return featuresPromise;
}
export function useFeatures(): Features | null {
  const [f, setF] = useState<Features | null>(null);
  useEffect(() => {
    let live = true;
    void fetchFeatures().then((x) => live && setF(x));
    return () => {
      live = false;
    };
  }, []);
  return f;
}

// ── Photos ─────────────────────────────────────────────────────────────────

const SIZE = 320;

/** Centre-crops a picked image to a small square JPEG data URL (~30–60 kB). */
export async function squareJpeg(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

export type UploadError = 'bad_image' | 'photos_unavailable' | 'rate_limited' | 'offline';

/** Uploads a photo; signed-in users' photos are kept with their account. */
export async function uploadAvatar(file: File, token: string | null): Promise<{ ok: true; url: string } | { ok: false; error: UploadError }> {
  let image: string;
  try {
    image = await squareJpeg(file);
  } catch {
    return { ok: false, error: 'bad_image' };
  }
  try {
    const r = await fetch(`${SERVER_URL}/uploads/avatar`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ image }),
    });
    const j = await r.json();
    return j.ok ? { ok: true, url: j.url } : { ok: false, error: j.error ?? 'bad_image' };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

export const UPLOAD_ERROR_TEXT: Record<UploadError, string> = {
  bad_image: "That picture didn't work. Try a JPEG or PNG photo.",
  photos_unavailable: "Photos aren't available right now. Pick an avatar instead.",
  rate_limited: 'Too many uploads. Wait a few minutes and try again.',
  offline: "Can't reach the ZipPlay server. Try again shortly.",
};
