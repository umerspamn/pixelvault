 import { useAuthStore } from '../store/authStore.js';
import { api } from '../utils/api.js';

export default function DashboardPage() {
  const { user, clear } = useAuthStore();

  async function handleLogout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // ignore
    } finally {
      clear();
    }
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.logo}>
          Pixel<span style={{ color: '#c9a84c' }}>Vault</span> Studio
        </h1>
        <div style={styles.headerRight}>
          <span style={styles.username}>@{user?.username}</span>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.welcome}>
          <h2 style={styles.welcomeTitle}>
            Welcome, {user?.firstName}
          </h2>
          <p style={styles.welcomeSub}>
            Your canvas is ready. Start creating.
          </p>
        </div>

        <div style={styles.emptyState}>
          <p style={styles.emptyText}>No designs yet.</p>
          <button style={styles.newBtn}>
            + New Design
          </button>
        </div>
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    backgroundColor: '#0d0d0d',
    color: '#f0f0f0',
    fontFamily: 'sans-serif',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '1rem 2rem',
    borderBottom: '1px solid #1c1c1c',
    backgroundColor: '#141414',
  },
  logo: {
    fontSize: '1.25rem',
    fontWeight: 600,
    margin: 0,
  },
  headerRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  username: {
    color: '#a0a0a0',
    fontSize: '0.875rem',
    fontFamily: 'monospace',
  },
  logoutBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #2e2e2e',
    color: '#a0a0a0',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  main: {
    padding: '3rem 2rem',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  welcome: {
    marginBottom: '3rem',
  },
  welcomeTitle: {
    fontSize: '2rem',
    fontWeight: 600,
    margin: '0 0 0.5rem 0',
  },
  welcomeSub: {
    color: '#a0a0a0',
    margin: 0,
  },
  emptyState: {
    border: '1px dashed #2e2e2e',
    padding: '4rem',
    textAlign: 'center',
  },
  emptyText: {
    color: '#606060',
    marginBottom: '1.5rem',
  },
  newBtn: {
    backgroundColor: '#c9a84c',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.875rem 2rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
};
