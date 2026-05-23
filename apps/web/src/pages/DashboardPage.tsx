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
  projectId: string | null;
}

interface Project {
  id: string;
  title: string;
  pageCount: number;
  updatedAt: string;
  pages: { id: string; title: string; thumbnailUrl: string | null }[];
}

interface Props {
  onOpenCanvas: (pageId: string, pageTitle: string, projectId?: string) => void;
  onMarketplace: () => void;
}

export default function DashboardPage({ onOpenCanvas, onMarketplace }: Props) {
  const { user, clear } = useAuthStore();
  const [pages, setPages] = useState<Page[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [activeTab, setActiveTab] = useState<'designs' | 'projects'>('designs');
  const [newProjectTitle, setNewProjectTitle] = useState('');
  const [showProjectForm, setShowProjectForm] = useState(false);

  useEffect(() => {
    void loadPages();
    void loadProjects();
  }, []);

  async function loadPages() {
    try {
      const data = await api.get<{ pages: Page[] }>('/pages');
      setPages(data.pages.filter(p => !p.projectId));
    } catch {
      // ignore
    }
  }

  async function loadProjects() {
    try {
      const data = await api.get<{ projects: Project[] }>('/projects');
      setProjects(data.projects);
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

  async function handleNewProject() {
    if (!newProjectTitle.trim()) return;
    setIsCreatingProject(true);
    try {
      const data = await api.post<{
        project: Project;
        firstPage: Page;
      }>('/projects', { title: newProjectTitle.trim() });
      setProjects(prev => [data.project, ...prev]);
      setShowProjectForm(false);
      setNewProjectTitle('');
      onOpenCanvas(data.firstPage.id, data.firstPage.title, data.project.id);
    } catch (err) {
      console.error('Failed to create project', err);
    } finally {
      setIsCreatingProject(false);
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
          <button style={styles.marketplaceBtn} onClick={onMarketplace}>
            Marketplace
          </button>
          <button style={styles.logoutBtn} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      <main style={styles.main}>
        {/* Tabs */}
        <div style={styles.tabs}>
          <button
            style={activeTab === 'designs' ? styles.tabActive : styles.tab}
            onClick={() => setActiveTab('designs')}
          >
            Designs
          </button>
          <button
            style={activeTab === 'projects' ? styles.tabActive : styles.tab}
            onClick={() => setActiveTab('projects')}
          >
            Projects
          </button>
        </div>

        {/* Designs tab */}
        {activeTab === 'designs' && (
          <>
            <div style={styles.topRow}>
              <h2 style={styles.sectionTitle}>Standalone Designs</h2>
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
          </>
        )}

        {/* Projects tab */}
        {activeTab === 'projects' && (
          <>
            <div style={styles.topRow}>
              <h2 style={styles.sectionTitle}>Multi-Page Projects</h2>
              <button
                style={styles.newBtn}
                onClick={() => setShowProjectForm(!showProjectForm)}
              >
                + New Project
              </button>
            </div>

            {/* New project form */}
            {showProjectForm && (
              <div style={styles.projectForm}>
                <input
                  style={styles.projectInput}
                  type="text"
                  placeholder="Project name..."
                  value={newProjectTitle}
                  onChange={(e) => setNewProjectTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void handleNewProject(); }}
                  autoFocus
                />
                <button
                  style={isCreatingProject ? styles.newBtnDisabled : styles.newBtn}
                  onClick={handleNewProject}
                  disabled={isCreatingProject || !newProjectTitle.trim()}
                >
                  {isCreatingProject ? 'Creating...' : 'Create'}
                </button>
                <button
                  style={styles.logoutBtn}
                  onClick={() => { setShowProjectForm(false); setNewProjectTitle(''); }}
                >
                  Cancel
                </button>
              </div>
            )}

            {projects.length === 0 ? (
              <div style={styles.emptyState}>
                <p style={styles.emptyText}>No projects yet.</p>
                <p style={styles.emptySubText}>
                  Create a project to build multi-page designs.
                </p>
              </div>
            ) : (
              <div style={styles.grid}>
                {projects.map((project) => (
                  <div key={project.id} style={styles.card}>
                    <div style={styles.cardThumb}>
                      {project.pages[0]?.thumbnailUrl ? (
                        <img
                          src={project.pages[0].thumbnailUrl}
                          alt={project.title}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <span style={styles.cardThumbEmpty}>
                          {project.pageCount} page{project.pageCount !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>
                    <div style={styles.cardInfo}>
                      <span style={styles.cardTitle}>{project.title}</span>
                      <span style={styles.cardDate}>
                        {project.pageCount} page{project.pageCount !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {/* Open first page of project */}
                    {project.pages[0] && (
                      <button
                        style={styles.openProjectBtn}
                        onClick={() => onOpenCanvas(
                          project.pages[0]!.id,
                          project.pages[0]!.title,
                          project.id
                        )}
                      >
                        Open →
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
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
  marketplaceBtn: {
    backgroundColor: 'transparent',
    border: '1px solid #c9a84c',
    color: '#c9a84c',
    padding: '0.5rem 1rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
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
  tabs: {
    display: 'flex',
    gap: '0',
    marginBottom: '2rem',
    borderBottom: '1px solid #2e2e2e',
  },
  tab: {
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid transparent',
    color: '#606060',
    padding: '0.75rem 1.5rem',
    fontSize: '0.875rem',
    cursor: 'pointer',
    marginBottom: '-1px',
  },
  tabActive: {
    backgroundColor: 'transparent',
    border: 'none',
    borderBottom: '2px solid #c9a84c',
    color: '#f0f0f0',
    padding: '0.75rem 1.5rem',
    fontSize: '0.875rem',
    cursor: 'pointer',
    marginBottom: '-1px',
    fontWeight: 600,
  },
  topRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '1.5rem',
  },
  sectionTitle: {
    fontSize: '1.1rem',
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
  projectForm: {
    display: 'flex',
    gap: '0.75rem',
    alignItems: 'center',
    marginBottom: '1.5rem',
    padding: '1rem',
    backgroundColor: '#141414',
    border: '1px solid #2e2e2e',
  },
  projectInput: {
    flex: 1,
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.5rem 0.75rem',
    fontSize: '0.875rem',
    outline: 'none',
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
  openProjectBtn: {
    width: '100%',
    backgroundColor: '#1c1c1c',
    border: 'none',
    borderTop: '1px solid #2e2e2e',
    color: '#c9a84c',
    padding: '0.5rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
    textAlign: 'center',
  },
};