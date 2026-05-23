 import { useState, useEffect } from 'react';
import { api } from '../../utils/api.js';

interface Page {
  id: string;
  title: string;
  thumbnailUrl: string | null;
  pageOrder: number;
}

interface Props {
  projectId: string;
  currentPageId: string;
  onPageSwitch: (pageId: string, pageTitle: string) => void;
  onClose: () => void;
}

export function PageLinksPanel({
  projectId,
  currentPageId,
  onPageSwitch,
  onClose,
}: Props) {
  const [pages, setPages] = useState<Page[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);

  useEffect(() => {
    void loadPages();
  }, [projectId]);

  async function loadPages() {
    setIsLoading(true);
    try {
      const data = await api.get<{ project: { pages: Page[] } }>(
        `/projects/${projectId}`
      );
      setPages(data.project.pages);
    } catch {
      // ignore
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddPage() {
    setIsAdding(true);
    try {
      const data = await api.post<{ page: Page }>(
        `/projects/${projectId}/pages`,
        { title: `Page ${pages.length + 1}` }
      );
      setPages((prev) => [...prev, data.page]);
    } catch (err) {
      console.error('Failed to add page', err);
    } finally {
      setIsAdding(false);
    }
  }

  return (
    <div style={styles.panel}>
      <div style={styles.header}>
        <span style={styles.title}>Pages</span>
        <button style={styles.closeBtn} onClick={onClose}>✕</button>
      </div>

      {isLoading ? (
        <div style={styles.loading}>Loading...</div>
      ) : (
        <div style={styles.pageList}>
          {pages.map((page, index) => (
            <div
              key={page.id}
              style={{
                ...styles.pageItem,
                ...(page.id === currentPageId ? styles.pageItemActive : {}),
              }}
              onClick={() => {
                if (page.id !== currentPageId) {
                  onPageSwitch(page.id, page.title);
                }
              }}
            >
              <div style={styles.pageThumb}>
                {page.thumbnailUrl ? (
                  <img
                    src={page.thumbnailUrl}
                    alt={page.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <span style={styles.pageNumber}>{index + 1}</span>
                )}
              </div>
              <div style={styles.pageInfo}>
                <span style={styles.pageTitle}>{page.title}</span>
                {page.id === currentPageId && (
                  <span style={styles.currentBadge}>current</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        style={isAdding ? styles.addBtnDisabled : styles.addBtn}
        onClick={handleAddPage}
        disabled={isAdding || pages.length >= 20}
      >
        {isAdding ? 'Adding...' : '+ Add Page'}
      </button>

      {pages.length >= 20 && (
        <p style={styles.maxNote}>Maximum 20 pages per project</p>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    position: 'fixed',
    left: 0,
    top: 0,
    bottom: 0,
    width: '220px',
    backgroundColor: '#141414',
    borderRight: '1px solid #2e2e2e',
    display: 'flex',
    flexDirection: 'column',
    zIndex: 50,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0.75rem 1rem',
    borderBottom: '1px solid #2e2e2e',
  },
  title: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: '#f0f0f0',
  },
  closeBtn: {
    backgroundColor: 'transparent',
    border: 'none',
    color: '#606060',
    cursor: 'pointer',
    fontSize: '0.875rem',
    padding: '0.25rem',
  },
  loading: {
    padding: '1rem',
    color: '#606060',
    fontSize: '0.875rem',
  },
  pageList: {
    flex: 1,
    overflowY: 'auto',
    padding: '0.5rem',
    display: 'flex',
    flexDirection: 'column',
    gap: '0.5rem',
  },
  pageItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.75rem',
    padding: '0.5rem',
    cursor: 'pointer',
    border: '1px solid transparent',
    backgroundColor: '#1c1c1c',
  },
  pageItemActive: {
    border: '1px solid #c9a84c',
    backgroundColor: '#1c1c1c',
  },
  pageThumb: {
    width: '48px',
    height: '36px',
    backgroundColor: '#2e2e2e',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  pageNumber: {
    color: '#606060',
    fontSize: '0.75rem',
  },
  pageInfo: {
    display: 'flex',
    flexDirection: 'column',
    gap: '0.25rem',
    minWidth: 0,
  },
  pageTitle: {
    fontSize: '0.8rem',
    color: '#f0f0f0',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  },
  currentBadge: {
    fontSize: '0.65rem',
    color: '#c9a84c',
    fontFamily: 'monospace',
  },
  addBtn: {
    margin: '0.5rem',
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.5rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  addBtnDisabled: {
    margin: '0.5rem',
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#444',
    padding: '0.5rem',
    cursor: 'not-allowed',
    fontSize: '0.875rem',
  },
  maxNote: {
    padding: '0 0.5rem 0.5rem',
    fontSize: '0.75rem',
    color: '#606060',
    margin: 0,
  },
};
