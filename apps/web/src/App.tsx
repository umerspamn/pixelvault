import { useState } from 'react';
import { useAuthStore } from './store/authStore.js';
import { LoginForm } from './components/auth/LoginForm.js';
import { RegistrationForm } from './components/auth/RegistrationForm.js';
import { CanvasEditor } from './components/canvas/CanvasEditor.js';
import DashboardPage from './pages/DashboardPage.js';
import MarketplacePage from './pages/marketplace/MarketplacePage.js';

type View = 'login' | 'register' | 'dashboard' | 'canvas' | 'marketplace';

export default function App() {
  const { user } = useAuthStore();
  const [view, setView] = useState<View>(user ? 'dashboard' : 'login');
  const [currentPage, setCurrentPage] = useState<{
    id: string;
    title: string;
  } | null>(null);

  function openCanvas(pageId: string, pageTitle: string) {
    setCurrentPage({ id: pageId, title: pageTitle });
    setView('canvas');
  }

  if (view === 'canvas' && currentPage) {
    return (
      <div>
        <button
          onClick={() => setView('dashboard')}
          style={{
            position: 'fixed',
            top: '0.5rem',
            right: '1rem',
            zIndex: 100,
            backgroundColor: '#1c1c1c',
            border: '1px solid #2e2e2e',
            color: '#a0a0a0',
            padding: '0.25rem 0.75rem',
            cursor: 'pointer',
            fontSize: '0.75rem',
          }}
        >
          ← Dashboard
        </button>
        <CanvasEditor
          pageId={currentPage.id}
          pageTitle={currentPage.title}
        />
      </div>
    );
  }

  if (view === 'marketplace') {
  return (
    <MarketplacePage
      onBack={() => setView('dashboard')}
      onOpenCanvas={openCanvas}
    />
  );
}

if (user || view === 'dashboard') {
  return (
    <DashboardPage
      onOpenCanvas={openCanvas}
      onMarketplace={() => setView('marketplace')}
    />
  );
}

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {view === 'login' ? (
          <LoginForm
            onSuccess={() => setView('dashboard')}
            onRegister={() => setView('register')}
          />
        ) : (
          <RegistrationForm
            onSuccess={() => setView('dashboard')}
            onLogin={() => setView('login')}
          />
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#0d0d0d',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: 'sans-serif',
    padding: '2rem',
  },
  card: {
    backgroundColor: '#141414',
    border: '1px solid #1c1c1c',
    padding: '2.5rem',
    width: '100%',
    maxWidth: '420px',
  },
};