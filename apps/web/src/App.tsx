import { useState } from 'react';
import { useAuthStore } from './store/authStore.js';
import { LoginForm } from './components/auth/LoginForm.js';
import { RegistrationForm } from './components/auth/RegistrationForm.js';
import DashboardPage from './pages/DashboardPage.js';

type View = 'login' | 'register' | 'dashboard';

export default function App() {
  const { user } = useAuthStore();
  const [view, setView] = useState<View>(user ? 'dashboard' : 'login');

  if (user || view === 'dashboard') {
    return <DashboardPage />;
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