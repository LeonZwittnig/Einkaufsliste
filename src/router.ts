import { useEffect, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'list'; id: string }
  | { name: 'join'; listId: string; code: string };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '');
  const parts = path.split('/').filter(Boolean).map((p) => {
    try {
      return decodeURIComponent(p);
    } catch {
      return p;
    }
  });
  if (parts[0] === 'liste' && parts.length === 2) return { name: 'list', id: parts[1] };
  if (parts[0] === 'beitreten' && parts.length === 3) {
    return { name: 'join', listId: parts[1], code: parts[2] };
  }
  return { name: 'home' };
}

export function navigate(hash: string): void {
  if (window.location.hash === hash) return;
  window.location.hash = hash;
}

export function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const on = () => setHash(window.location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return parseRoute(hash);
}
