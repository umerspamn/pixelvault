import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore.js';
import { api } from '../utils/api.js';

interface Page {
  id: string;
  title: string;
  canvasWidth: number;
  canvasHeight: number;
  thumbnailUrl: string | null;
  updatedAt: string;
}

interface Props {
  onOpenCanvas: (pageId: string, pageTitle: string) => void;
}

export default function DashboardPage({ onOpenCanvas }: Props) {
  const { user, clear } = useAuthStore();
  const [pages, setPages] = useState<Page[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    void loadPages();
  }, []);

  async function loadPages() {
    try {
      const data = await api.get<{ pages: Page[] }>('/pages');
      setPages(data.pages);
    } catch {
      // ignore
    }
  }

  async function handleNewDesign() {
    setIsCreating(true);
    try {
      const data = await api.post<{ page: Page }>('/pages', {
        title: 'Untitled Design',
        width: 1280,
        height: 720,
      });
      onOpenCanvas(data.page.id, data.page.title);
    } catch (err) {
      console.error('Failed to create page', err);
    } finally {
      setIsCreating(false);
    }
  }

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
        <div style={styles.topRow}>
          <h2 style={styles.sectionTitle}>My Designs</h2>
          <button
            style={isCreating ? styles.newBtnDisabled : styles.newBtn}
            onClick={handleNewDesign}
            disabled={isCreating}
          >
            {isCreating ? 'Creating...' : '+ New Design'}
          </button>
        </div>

        {pages.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={styles.emptyText}>No designs yet.</p>
            <p style={styles.emptySubText}>
              Click + New Design to start drawing.
            </p>
          </div>
        ) : (
          <div style={styles.grid}>
            {pages.map((page) => (
              <div
                key={page.id}
                style={styles.card}
                onClick={() => onOpenCanvas(page.id, page.title)}
              >
                <div style={styles.cardThumb}>
                  {page.thumbnailUrl ? (
                    <img
                      src={page.thumbnailUrl}
                      alt={page.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={styles.cardThumbEmpty}>No preview</span>
                  )}
                </div>
                <div style={styles.cardInfo}>
                  <span style={styles.cardTitle}>{page.title}</span>
                  <span style={styles.cardDate}>
                    {new Date(page.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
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
    padding: '2rem',
    maxWidth: '1200px',
    margin: '0 auto',
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '2rem',
  },
  sectionTitle: {
    fontSize: '1.25rem',
    fontWeight: 600,
    margin: 0,
  },
  newBtn: {
    backgroundColor: '#c9a84c',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.75rem 1.5rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  newBtnDisabled: {
    backgroundColor: '#6b5a2a',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.75rem 1.5rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'not-allowed',
  },
  emptyState: {
    border: '1px dashed #2e2e2e',
    padding: '4rem',
    textAlign: 'center',
  },
  emptyText: {
    color: '#606060',
    margin: '0 0 0.5rem 0',
    fontSize: '1rem',
  },
  emptySubText: {
    color: '#444',
    margin: 0,
    fontSize: '0.875rem',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
    gap: '1rem',
  },
  card: {
    backgroundColor: '#141414',
    border: '1px solid #1c1c1c',
    cursor: 'pointer',
    transition: 'border-color 0.15s',
  },
  cardThumb: {
    width: '100%',
    height: '140px',
    backgroundColor: '#1c1c1c',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardThumbEmpty: {
    color: '#444',
    fontSize: '0.75rem',
  },
  cardInfo: {
    padding: '0.75rem',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTitle: {
    fontSize: '0.875rem',
    color: '#f0f0f0',
  },
  cardDate: {
    fontSize: '0.75rem',
    color: '#606060',
    fontFamily: 'monospace',
  },
};