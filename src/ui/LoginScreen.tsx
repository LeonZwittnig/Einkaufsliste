import { useState } from 'react';
import { errorCode, signIn, useAuth } from '../auth';

export function LoginScreen() {
  const [busy, setBusy] = useState(false);
  const { error, setError } = useAuth();
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn();
    } catch (e) {
      console.warn('signIn', e);
      setError(errorCode(e));
      setBusy(false);
    }
  };
  return (
    <main className="login">
      <div className="login-logo">🛒</div>
      <h1>Einkaufsliste</h1>
      <button className="btn-primary" onClick={go} disabled={busy}>
        Mit Google anmelden
      </button>
      {error && (
        <div className="error" role="alert">
          <p>Anmeldung fehlgeschlagen. Bitte versuche es noch einmal.</p>
          <p className="error-code">{error}</p>
        </div>
      )}
    </main>
  );
}
