import { useEffect, useRef, useState } from 'react';
import { useHistoryStore } from '../../store/historyStore.js';
import { useToolStore } from '../../store/toolStore.js';
import { useElementStore } from '../../store/elementStore.js';
import { CanvasSurface } from './CanvasSurface.js';
import { offlineSyncManager } from '../../utils/offlineSyncManager.js';
import { api } from '../../utils/api.js';
import type { ToolType } from '@pixelvault/shared';
import { AUTO_SAVE_DEBOUNCE_MS } from '@pixelvault/shared';

interface Props {
  pageId: string;
  pageTitle: string;
}

const TOOLS: { id: ToolType; label: string }[] = [
  { id: 'rectangle', label: '▭' },
  { id: 'circle', label: '○' },
  { id: 'line', label: '╱' },
  { id: 'freehand', label: '✏' },
  { id: 'text', label: 'T' },
  { id: 'eraser', label: '⌫' },
];

export function CanvasEditor({ pageId, pageTitle }: Props) {
  const { activeTool, setTool, fillColor, setFillColor,
          strokeColor, setStrokeColor, strokeWidth,
          setStrokeWidth } = useToolStore();
  const { canUndo, canRedo, undo, redo } = useHistoryStore();
  const { elements, deleteElement, selectedId,
          isDirty, setDirty, serialise, loadFromJSON } = useElementStore();

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [title, setTitle] = useState(pageTitle);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load page from server on mount
  useEffect(() => {
    async function loadPage() {
      try {
        const data = await api.get<{ page: { canvasJson: unknown } }>(
          `/pages/${pageId}`
        );
        if (data.page.canvasJson) {
          loadFromJSON(data.page.canvasJson as never);
        }
      } catch {
        // Try loading from IndexedDB if offline
        const local = await offlineSyncManager.loadLocal(pageId);
        if (local) loadFromJSON(local);
      }
    }
    void loadPage();
    offlineSyncManager.startOnlineListener();
  }, [pageId, loadFromJSON]);

  // Auto-save every 3 seconds when canvas is dirty
  useEffect(() => {
    if (!isDirty) return;

    setSaveStatus('unsaved');

    if (autoSaveTimer.current) {
      clearTimeout(autoSaveTimer.current);
    }

    autoSaveTimer.current = setTimeout(async () => {
      setSaveStatus('saving');
      const canvasJson = serialise();

      if (navigator.onLine) {
        try {
          await api.put(`/pages/${pageId}`, { canvasJson, title });
          await offlineSyncManager.saveLocal(pageId, canvasJson);
          setSaveStatus('saved');
          setDirty(false);
        } catch {
          // Save locally and queue for sync
          await offlineSyncManager.saveLocal(pageId, canvasJson);
          await offlineSyncManager.queueSync(pageId, canvasJson);
          setSaveStatus('saved');
          setDirty(false);
        }
      } else {
        // Offline — save locally and queue
        await offlineSyncManager.saveLocal(pageId, canvasJson);
        await offlineSyncManager.queueSync(pageId, canvasJson);
        setSaveStatus('saved');
        setDirty(false);
      }
    }, AUTO_SAVE_DEBOUNCE_MS);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [isDirty, pageId, title, serialise, setDirty]);

  function getSaveStatusColor() {
    if (saveStatus === 'saving') return '#c9a84c';
    if (saveStatus === 'unsaved') return '#e74c3c';
    return '#27ae60';
  }

  function getSaveStatusText() {
    if (saveStatus === 'saving') return 'Saving...';
    if (saveStatus === 'unsaved') return 'Unsaved';
    return 'Saved';
  }

  return (
    <div style={styles.root}>
      {/* Top toolbar */}
      <div style={styles.toolbar}>
        <span style={styles.logo}>
          Pixel<span style={{ color: '#c9a84c' }}>Vault</span>
        </span>

        {/* Page title */}
        <input
          style={styles.titleInput}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* Tools */}
        <div style={styles.toolGroup}>
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              style={activeTool === tool.id
                ? styles.toolBtnActive
                : styles.toolBtn}
              onClick={() => setTool(tool.id)}
              title={tool.id}
            >
              {tool.label}
            </button>
          ))}
        </div>

        {/* Colors */}
        <div style={styles.toolGroup}>
          <label style={styles.colorLabel}>Fill</label>
          <input
            type="color"
            value={fillColor}
            onChange={(e) => setFillColor(e.target.value)}
            style={styles.colorInput}
          />
          <label style={styles.colorLabel}>Stroke</label>
          <input
            type="color"
            value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            style={styles.colorInput}
          />
          <label style={styles.colorLabel}>Width</label>
          <input
            type="number"
            value={strokeWidth}
            min={1} max={50}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            style={styles.numberInput}
          />
        </div>

        {/* History */}
        <div style={styles.toolGroup}>
          <button
            style={canUndo() ? styles.toolBtn : styles.toolBtnDisabled}
            onClick={undo}
            disabled={!canUndo()}
            title="Undo (Ctrl+Z)"
          >
            ↩
          </button>
          <button
            style={canRedo() ? styles.toolBtn : styles.toolBtnDisabled}
            onClick={redo}
            disabled={!canRedo()}
            title="Redo (Ctrl+Y)"
          >
            ↪
          </button>
        </div>

        {/* Delete selected */}
        {selectedId && (
          <button
            style={styles.deleteBtn}
            onClick={() => deleteElement(selectedId)}
          >
            Delete
          </button>
        )}

        {/* Save status */}
        <span style={{ ...styles.saveStatus, color: getSaveStatusColor() }}>
          ● {getSaveStatusText()}
        </span>

        {/* Element count */}
        <span style={styles.count}>
          {elements.length} element{elements.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Canvas area */}
      <div style={styles.canvasArea}>
        <div style={styles.canvasWrapper}>
          <CanvasSurface width={1280} height={720} />
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    backgroundColor: '#0d0d0d',
    color: '#f0f0f0',
    fontFamily: 'sans-serif',
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    padding: '0.5rem 1rem',
    backgroundColor: '#141414',
    borderBottom: '1px solid #1c1c1c',
    flexWrap: 'wrap',
  },
  logo: {
    fontSize: '1rem',
    fontWeight: 600,
    marginRight: '0.5rem',
  },
  titleInput: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.25rem 0.5rem',
    fontSize: '0.875rem',
    width: '160px',
  },
  toolGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    borderLeft: '1px solid #2e2e2e',
    paddingLeft: '1rem',
  },
  toolBtn: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  toolBtnActive: {
    backgroundColor: '#c9a84c',
    border: '1px solid #c9a84c',
    color: '#0d0d0d',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '1rem',
  },
  toolBtnDisabled: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#444',
    padding: '0.4rem 0.6rem',
    cursor: 'not-allowed',
    fontSize: '1rem',
  },
  colorLabel: {
    fontSize: '0.75rem',
    color: '#a0a0a0',
  },
  colorInput: {
    width: '2rem',
    height: '2rem',
    border: 'none',
    padding: 0,
    cursor: 'pointer',
    backgroundColor: 'transparent',
  },
  numberInput: {
    width: '3rem',
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.25rem',
    fontSize: '0.875rem',
    textAlign: 'center',
  },
  deleteBtn: {
    backgroundColor: '#2a1515',
    border: '1px solid #c0392b',
    color: '#e74c3c',
    padding: '0.4rem 0.75rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  saveStatus: {
    fontSize: '0.75rem',
    fontFamily: 'monospace',
  },
  count: {
    color: '#606060',
    fontSize: '0.75rem',
    fontFamily: 'monospace',
    marginLeft: 'auto',
  },
  canvasArea: {
    flex: 1,
    overflow: 'auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#242424',
    padding: '2rem',
  },
  canvasWrapper: {
    boxShadow: '0 0 0 1px #2e2e2e',
  },
};