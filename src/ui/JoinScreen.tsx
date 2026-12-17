import { useState } from 'react';
import { useAuth } from '../auth';
import { joinList } from '../data/lists';
import { joinErrorMessage } from '../lib/joinError';
import { navigate } from '../router';

interface Props {
  listId: string;
  code: string;
}

type State = { kind: 'ask' } | { kind: 'busy' } | { kind: 'error'; message: string; retry: boolean };

export function JoinScreen({ listId, code }: Props) {
  const { user } = useAuth();
  const [state, setState] = useState<State>({ kind: 'ask' });

  const join = async () => {
    if (!user) return;
    setState({ kind: 'busy' });
    try {
      await joinList(listId, user.uid, code);
      navigate(`#/liste/${listId}`);
    } catch (e) {
      console.warn('joinList', e);
      setState({ kind: 'error', ...joinErrorMessage(e) });
    }
  };

  return (
    <main className="login join">
      <div className="login-logo">🛒</div>
      {state.kind === 'ask' && (
        <>
          <h1>Geteilte Einkaufsliste hinzufügen?</h1>
          <div className="join-actions">
            <button className="btn-primary" onClick={() => void join()}>
              Hinzufügen
            </button>
            <button className="btn-secondary" onClick={() => navigate('#/')}>
              Abbrechen
            </button>
          </div>
        </>
      )}
      {state.kind === 'busy' && (
        <>
          <div className="spinner" aria-hidden="true" />
          <p role="status">Liste wird hinzugefügt …</p>
        </>
      )}
      {state.kind === 'error' && (
        <>
          <p className="error" role="alert">
            {state.message}
          </p>
          <div className="join-actions">
            {state.retry && (
              <button className="btn-primary" onClick={() => void join()}>
                Noch einmal versuchen
              </button>
            )}
            <button className={state.retry ? 'btn-secondary' : 'btn-primary'} onClick={() => navigate('#/')}>
              Zum Startbildschirm
            </button>
          </div>
        </>
      )}
    </main>
  );
}
