import { useEffect, useState } from 'react';

const EVENT = 'app-error';

/** Zeigt eine kurze Fehlermeldung (Schreibfehler). Ein gemeinsames Snackbar folgt in Task 7. */
export function notifyError(message = 'Speichern fehlgeschlagen', e?: unknown): void {
  if (e !== undefined) console.warn(message, e);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: message }));
}

export function ErrorToast() {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    let t: number | undefined;
    const on = (e: Event) => {
      setMsg((e as CustomEvent<string>).detail);
      window.clearTimeout(t);
      t = window.setTimeout(() => setMsg(null), 4000);
    };
    window.addEventListener(EVENT, on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.clearTimeout(t);
    };
  }, []);
  if (!msg) return null;
  return (
    <div className="toast" role="alert">
      {msg}
    </div>
  );
}
