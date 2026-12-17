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
}

const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });

  useEffect(() => {
    let active = true;
    getRedirectResult(auth).catch((e) => console.warn('getRedirectResult', e));
    const unsub = onAuthStateChanged(auth, (user) => {
      if (active) setState({ user, loading: false });
    });
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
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
