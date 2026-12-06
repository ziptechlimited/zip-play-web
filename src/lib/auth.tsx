// Host accounts: needed to open a public room. Admins also see /admin.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { SERVER_URL } from './room';
import { load, save } from './storage';
import { googleSignedIn, googleSignedOut } from '../components/GoogleButton';

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'host' | 'admin';
  avatar: string | null;
  hasPassword: boolean;
  google: boolean;
}

export const AUTH_ERROR_TEXT: Record<string, string> = {
  bad_email: "That doesn't look like an email address.",
  bad_password: 'Use at least 8 characters for your password.',
  bad_name: 'Pick a name with 1–20 letters or numbers.',
  email_taken: 'There is already an account with that email. Sign in instead.',
  bad_credentials: "That email and password don't match.",
  unauthorized: 'Your sign-in has expired. Sign in again.',
  rate_limited: 'Too many attempts. Wait a minute and try again.',
  use_google: 'This account uses Google. Tap "Continue with Google" instead.',
  bad_google: "Google sign-in didn't work. Make sure your Google email is verified and try again.",
  google_unavailable: "Google sign-in isn't available right now. Use email and password instead.",
  bad_avatar: "That picture can't be used. Pick another one.",
  offline: "Can't reach the ZipPlay server. Try again shortly.",
};

interface AuthCtx {
  user: User | null;
  token: string | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string, name: string) => Promise<string | null>;
  /** Sign in or sign up with a Google ID token. */
  googleSignIn: (idToken: string) => Promise<string | null>;
  signOut: () => void;
  /** Change display name and/or profile picture. */
  updateProfile: (p: { name?: string; avatar?: string | null }) => Promise<string | null>;
  /** Deletes the account for good (password, or a fresh Google sign-in). Returns an error code, or null on success. */
  deleteAccount: (proof: { password: string } | { googleIdToken: string }) => Promise<string | null>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => load<string | null>('auth.token', null));
  const [user, setUser] = useState<User | null>(() => load<User | null>('auth.user', null));
  const [ready, setReady] = useState(!token);

  const set = useCallback((t: string | null, u: User | null) => {
    setToken(t);
    setUser(u);
    save('auth.token', t);
    save('auth.user', u);
  }, []);

  // Check a saved token is still valid (and pick up role changes).
  useEffect(() => {
    if (!token) return;
    fetch(`${SERVER_URL}/auth/me`, { headers: { authorization: `Bearer ${token}` } })
      .then(async (r) => {
        if (r.status === 401) set(null, null);
        else if (r.ok) setUser((await r.json()).user);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, [token, set]);

  const value = useMemo<AuthCtx>(() => {
    /** POST/PATCH to the server; on success `done` gets the body. Returns an error code or null. */
    const call = async (path: string, body: object, done: (j: any) => void = (j) => set(j.token, j.user), method = 'POST') => {
      try {
        const r = await fetch(`${SERVER_URL}${path}`, {
          method,
          headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
          body: JSON.stringify(body),
        });
        const j = await r.json();
        if (!j.ok) return (j.error as string) ?? 'bad_credentials';
        done(j);
        return null;
      } catch {
        return 'offline';
      }
    };
    return {
      user,
      token,
      ready,
      signIn: (email, password) => call('/auth/login', { email, password }),
      signUp: (email, password, name) => call('/auth/register', { email, password, name }),
      signOut: () => {
        googleSignedOut();
        set(null, null);
      },
      googleSignIn: (idToken) =>
        call('/auth/google', { idToken }, (j) => {
          googleSignedIn();
          set(j.token, j.user);
        }),
      updateProfile: (p) =>
        call('/auth/me', p, (j) => {
          setUser(j.user);
          save('auth.user', j.user);
        }, 'PATCH'),
      deleteAccount: (proof) =>
        call('/auth/delete', proof, () => {
          googleSignedOut();
          set(null, null);
        }),
    };
  }, [user, token, ready, set]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useAuth outside AuthProvider');
  return ctx;
}
