import { useState } from 'react';
import { signIn } from '../auth';

export function LoginScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const go = async () => {
    setBusy(true);
    setError('');
    try {
      await signIn();
    } catch (e) {
      console.warn('signIn', e);
      setError('Anmeldung fehlgeschlagen. Bitte noch einmal versuchen.');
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
      {error && <p className="error">{error}</p>}
    </main>
  );
}
