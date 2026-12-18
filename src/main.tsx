import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { AuthProvider, useAuth } from './auth';
import { useHashRoute } from './router';
import { initTheme } from './lib/theme';
import { ErrorToast } from './ui/notify';
import { HomeScreen } from './ui/HomeScreen';
import { JoinScreen } from './ui/JoinScreen';
import { ListScreen } from './ui/ListScreen';
import { LoginScreen } from './ui/LoginScreen';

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
      return <ListScreen key={route.id} listId={route.id} />;
    case 'join':
      return <JoinScreen key={`${route.listId}/${route.code}`} listId={route.listId} code={route.code} />;
    default:
      return <HomeScreen />;
  }
}

initTheme();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Routes />
      <ErrorToast />
    </AuthProvider>
  </StrictMode>,
);
