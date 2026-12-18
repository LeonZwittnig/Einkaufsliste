import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  GoogleAuthProvider,
  getRedirectResult,
  onAuthStateChanged,
  signInWithRedirect,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

interface AuthState {
  user: User | null;
  loading: boolean;
  /** Fehlercode einer fehlgeschlagenen Anmeldung (Redirect oder Start) */
  error: string | null;
  setError(code: string | null): void;
}

const AuthContext = createContext<AuthState>({ user: null, loading: true, error: null, setError: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ user: User | null; loading: boolean }>({ user: null, loading: true });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getRedirectResult(auth).catch((e) => {
      console.warn('getRedirectResult', e);
      if (active) setError(errorCode(e));
    });
    const unsub = onAuthStateChanged(auth, (user) => {
      if (active) setState({ user, loading: false });
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return <AuthContext.Provider value={{ ...state, error, setError }}>{children}</AuthContext.Provider>;
}

export function errorCode(e: unknown): string {
  const code = (e as { code?: string } | null)?.code;
  return code ?? 'unbekannter Fehler';
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}

export function signIn(): Promise<never> {
  return signInWithRedirect(auth, new GoogleAuthProvider()) as Promise<never>;
}

export function signOut(): Promise<void> {
  return fbSignOut(auth);
}
