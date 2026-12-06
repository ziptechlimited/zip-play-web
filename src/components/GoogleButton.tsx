// "Continue with Google" via Google Identity Services. Gives an ID token,
// which the server checks (POST /auth/google). Hidden when no client id is set.
import { useEffect, useRef, useState } from 'react';

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '';

interface Gsi {
  accounts: {
    id: {
      initialize(o: {
        client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: 'popup'; auto_select?: boolean;
        use_fedcm_for_button?: boolean; use_fedcm_for_prompt?: boolean; cancel_on_tap_outside?: boolean; itp_support?: boolean; context?: 'signin' | 'signup' | 'use';
      }): void;
      renderButton(el: HTMLElement, o: Record<string, unknown>): void;
      prompt(): void;
      cancel(): void;
      disableAutoSelect(): void;
    };
  };
}
declare global {
  interface Window {
    google?: Gsi;
  }
}

// After signing out, Google must not sign the person straight back in.
const NO_AUTO_KEY = 'google.noAutoSelect';
const noAutoSelect = () => {
  try {
    return localStorage.getItem(NO_AUTO_KEY) === '1';
  } catch {
    return false;
  }
};

/** Call when someone signs out of ZipPlay (or deletes their account). */
export function googleSignedOut() {
  try {
    localStorage.setItem(NO_AUTO_KEY, '1');
  } catch {
    /* ignore */
  }
  window.google?.accounts?.id?.disableAutoSelect();
}

/** Call after a successful Google sign-in: automatic sign-in may resume. */
export function googleSignedIn() {
  try {
    localStorage.removeItem(NO_AUTO_KEY);
  } catch {
    /* ignore */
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

/**
 * Google One Tap: a small "Continue as …" card for anyone signed in to
 * Google in this browser. Someone who has used Google sign-in here before is
 * signed straight back in (unless they signed out of ZipPlay). Google slows
 * the prompt down by itself after it's dismissed. Renders nothing.
 */
export function GoogleOneTap({ onToken }: { onToken: (idToken: string) => void }) {
  const cb = useRef(onToken);
  cb.current = onToken;
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let live = true;
    let gsi: Gsi | null = null;
    // A moment after the page settles, so it doesn't fight the first paint.
    const timer = setTimeout(() => {
      loadGsi()
        .then((g) => {
          if (!live) return;
          gsi = g;
          g.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (r) => r.credential && cb.current(r.credential),
            auto_select: !noAutoSelect(),
            cancel_on_tap_outside: true,
            itp_support: true,
            use_fedcm_for_prompt: true,
            context: 'signin',
          });
          g.accounts.id.prompt();
        })
        .catch(() => {});
    }, 1200);
    return () => {
      live = false;
      clearTimeout(timer);
      gsi?.accounts.id.cancel();
    };
  }, []);
  return null;
}
