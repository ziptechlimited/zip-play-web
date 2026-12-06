// "Continue with Google" via Google Identity Services. Gives an ID token,
// which the server checks (POST /auth/google). Hidden when no client id is set.
import { useEffect, useRef, useState } from 'react';

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '';

interface Gsi {
  accounts: {
    id: {
      initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: 'popup'; auto_select?: boolean; use_fedcm_for_button?: boolean }): void;
      renderButton(el: HTMLElement, o: Record<string, unknown>): void;
    };
  };
}
declare global {
  interface Window {
    google?: Gsi;
  }
}

let script: Promise<Gsi> | null = null;
function loadGsi(): Promise<Gsi> {
  script ??= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve(window.google);
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (window.google ? resolve(window.google) : reject(new Error('gsi')));
    s.onerror = () => {
      script = null;
      reject(new Error('gsi'));
    };
    document.head.appendChild(s);
  });
  return script;
}

/** Renders Google's own button; `onToken` gets the ID token. */
export function GoogleButton({ onToken, text = 'continue_with' }: { onToken: (idToken: string) => void; text?: 'continue_with' | 'signin_with' | 'signup_with' }) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onToken);
  cb.current = onToken;
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let live = true;
    loadGsi()
      .then((g) => {
        if (!live || !ref.current) return;
        // initialize() is global: re-run so the latest button's callback wins.
        g.accounts.id.initialize({ client_id: GOOGLE_CLIENT_ID, callback: (r) => r.credential && cb.current(r.credential), ux_mode: 'popup', use_fedcm_for_button: true });
        const dark = matchMedia('(prefers-color-scheme: dark)').matches;
        g.accounts.id.renderButton(ref.current, {
          type: 'standard', theme: dark ? 'filled_black' : 'outline', size: 'large', shape: 'pill', text,
          width: Math.min(400, ref.current.clientWidth || 320),
        });
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) return null;
  if (failed) return <p className="text-sm text-subtle">Google sign-in couldn't load. Check your connection, or use email below.</p>;
  return <div ref={ref} className="flex min-h-11 w-full justify-center" />;
}
