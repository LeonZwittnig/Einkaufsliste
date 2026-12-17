import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { AuthProvider, useAuth } from './auth';
import { navigate, useHashRoute } from './router';
import { ErrorToast } from './ui/notify';
import { HomeScreen } from './ui/HomeScreen';
import { ListScreen } from './ui/ListScreen';
import { LoginScreen } from './ui/LoginScreen';

function Placeholder({ text }: { text: string }) {
  return (
    <div className="screen">
      <header className="topbar">
        <button className="icon-btn" aria-label="Zurück" onClick={() => navigate('#/')}>
          ‹
        </button>
        <h1>{text}</h1>
      </header>
    </div>
  );
}

function Routes() {
  const { user, loading } = useAuth();
  const route = useHashRoute();
  if (loading) {
    return (
      <div className="center">
        <div className="spinner" aria-label="Lädt" />
      </div>
    );
  }
  if (!user) return <LoginScreen />;
  switch (route.name) {
    case 'list':
      return (
        <ListScreen
          key={route.id}
          listId={route.id}
          onOpenItem={(item, prefill) => console.info('onOpenItem (Task 8)', item, prefill)}
        />
      );
    case 'join':
      return <Placeholder text="Beitreten …" />; // Task 9
    default:
      return <HomeScreen />;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Routes />
      <ErrorToast />
    </AuthProvider>
  </StrictMode>,
);
