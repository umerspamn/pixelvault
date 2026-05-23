import { useEffect, useRef, useState, useCallback } from 'react';
import { useHistoryStore } from '../../store/historyStore.js';
import { useToolStore } from '../../store/toolStore.js';
import { useElementStore } from '../../store/elementStore.js';
import { CanvasSurface } from './CanvasSurface.js';
import { PageLinksPanel } from './PageLinksPanel.js';
import { offlineSyncManager } from '../../utils/offlineSyncManager.js';
import { api } from '../../utils/api.js';
import type { ToolType } from '@pixelvault/shared';
import { AUTO_SAVE_DEBOUNCE_MS } from '@pixelvault/shared';
import { behavioralLogger } from '../../utils/behavioralLogger.js';

interface Props {
  pageId: string;
  pageTitle: string;
  projectId?: string;
  onPageSwitch?: (pageId: string, pageTitle: string) => void;
}

const TOOLS: { id: ToolType | 'pointer'; label: string; title: string }[] = [
  { id: 'pointer', label: '▲', title: 'Select & Move' },
  { id: 'rectangle', label: '▭', title: 'Rectangle' },
  { id: 'circle', label: '○', title: 'Circle' },
  { id: 'line', label: '╱', title: 'Line' },
  { id: 'freehand', label: '✏', title: 'Freehand' },
  { id: 'text', label: 'T', title: 'Text' },
  { id: 'eraser', label: '⌫', title: 'Eraser' },
];

const FONTS = [
  'sans-serif', 'serif', 'monospace',
  'Georgia', 'Arial', 'Verdana',
  'Courier New', 'Times New Roman',
];

export function CanvasEditor({ pageId, pageTitle, projectId, onPageSwitch }: Props) {
  const { activeTool, setTool, fillColor, setFillColor,
          strokeColor, setStrokeColor, strokeWidth,
          setStrokeWidth, fontSize, setFontSize } = useToolStore();
  const { canUndo, canRedo, undo, redo } = useHistoryStore();
  const { elements, deleteElement, selectedId,
          isDirty, setDirty, serialise, loadFromJSON, reset,
          updateElement, selectElement } = useElementStore();

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<string | null>(null);
  const [title, setTitle] = useState(pageTitle);
  const [activePseudoTool, setActivePseudoTool] = useState<'pointer' | ToolType>('pointer');
  const [fontFamily, setFontFamily] = useState('sans-serif');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [showPages, setShowPages] = useState(false);

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isDragging = useRef(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const dragElementStart = useRef({ x: 0, y: 0 });

  useEffect(() => {
    reset();
    behavioralLogger.reset();
    setTitle(pageTitle);

    async function loadPage() {
      try {
        const data = await api.get<{ page: { canvasJson: unknown } }>(
          `/pages/${pageId}`
        );
        if (data.page.canvasJson) {
          loadFromJSON(data.page.canvasJson as never);
        }
      } catch {
        const local = await offlineSyncManager.loadLocal(pageId);
        if (local) loadFromJSON(local);
      }
    }
    void loadPage();
    offlineSyncManager.startOnlineListener();
  }, [pageId]);

  useEffect(() => {
    if (!isDirty) return;
    setSaveStatus('unsaved');
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);

    autoSaveTimer.current = setTimeout(async () => {
      setSaveStatus('saving');
      const canvasJson = serialise();
      try {
        await api.put(`/pages/${pageId}`, { canvasJson, title });
        await offlineSyncManager.saveLocal(pageId, canvasJson);
      } catch {
        await offlineSyncManager.saveLocal(pageId, canvasJson);
        await offlineSyncManager.queueSync(pageId, canvasJson);
      }
      setSaveStatus('saved');
      setDirty(false);
    }, AUTO_SAVE_DEBOUNCE_MS);

    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
  }, [isDirty, pageId, title, serialise, setDirty]);

  async function handleTitleChange(newTitle: string) {
    setTitle(newTitle);
    try {
      await api.put(`/pages/${pageId}`, {
        canvasJson: serialise(),
        title: newTitle,
      });
    } catch {
      // ignore
    }
  }

  function handleToolClick(toolId: string) {
    if (toolId === 'pointer') {
      setActivePseudoTool('pointer');
    } else {
      setActivePseudoTool(toolId as ToolType);
      setTool(toolId as ToolType);
    }
  }

  const handleElementPointerDown = useCallback((e: React.PointerEvent, elementId: string) => {
    e.stopPropagation();
    selectElement(elementId);

    const el = elements.find(el => el.id === elementId);
    if (!el) return;

    if (el.type === 'text') {
      setFontFamily(el.fontFamily);
      setIsBold(el.fontWeight === 'bold' || el.fontWeight === '700');
      setIsItalic(false);
    }

    isDragging.current = true;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    dragElementStart.current = { x: el.x, y: el.y };

    const onMove = (moveEvent: PointerEvent) => {
      if (!isDragging.current) return;
      const dx = moveEvent.clientX - dragStartPos.current.x;
      const dy = moveEvent.clientY - dragStartPos.current.y;
      updateElement(elementId, {
        x: dragElementStart.current.x + dx,
        y: dragElementStart.current.y + dy,
      });
    };

    const onUp = () => {
      isDragging.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [elements, selectElement, updateElement]);

  function applyTextFormat(patch: Record<string, unknown>) {
    if (!selectedId) return;
    const el = elements.find(e => e.id === selectedId);
    if (!el || el.type !== 'text') return;
    updateElement(selectedId, patch as never);
  }

  function handleBoldToggle() {
    const newBold = !isBold;
    setIsBold(newBold);
    applyTextFormat({ fontWeight: newBold ? 'bold' : '400' });
  }

  function handleItalicToggle() {
    const newItalic = !isItalic;
    setIsItalic(newItalic);
    applyTextFormat({ fontStyle: newItalic ? 'italic' : 'normal' });
  }

  function handleFontChange(font: string) {
    setFontFamily(font);
    applyTextFormat({ fontFamily: font });
  }

  function handleFontSizeChange(size: number) {
    setFontSize(size);
    applyTextFormat({ fontSize: size });
  }

  async function handlePublish() {
    setIsPublishing(true);
    setPublishResult(null);
    try {
      const summary = behavioralLogger.computeSummary();
      const data = await api.post<{ message: string; humanVerified: boolean }>(
        `/pages/${pageId}/publish`,
        { behavioralSummary: summary }
      );
      setPublishResult(data.message);
    } catch (err) {
      setPublishResult(err instanceof Error ? err.message : 'Publish failed');
    } finally {
      setIsPublishing(false);
    }
  }

  function getSaveStatusColor() {
    if (saveStatus === 'saving') return '#c9a84c';
    if (saveStatus === 'unsaved') return '#e74c3c';
    return '#27ae60';
  }

  const selectedElement = elements.find(el => el.id === selectedId);
  const isTextSelected = selectedElement?.type === 'text';

  return (
    <div style={styles.root}>
      {/* Top toolbar */}
      <div style={styles.toolbar}>
        <span style={styles.logo}>
          Pixel<span style={{ color: '#c9a84c' }}>Vault</span>
        </span>

        {/* Pages panel toggle — only for project pages */}
        {projectId && (
          <button
            style={showPages ? styles.toolBtnActive : styles.toolBtn}
            onClick={() => setShowPages(!showPages)}
            title="Pages"
          >
            ☰ Pages
          </button>
        )}

        <input
          style={styles.titleInput}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={(e) => handleTitleChange(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleTitleChange(title); }}
        />

        {/* Tools */}
        <div style={styles.toolGroup}>
          {TOOLS.map((tool) => (
            <button
              key={tool.id}
              style={activePseudoTool === tool.id
                ? styles.toolBtnActive : styles.toolBtn}
              onClick={() => handleToolClick(tool.id)}
              title={tool.title}
            >
              {tool.label}
            </button>
          ))}
        </div>

        {/* Colors */}
        <div style={styles.toolGroup}>
          <label style={styles.colorLabel}>Fill</label>
          <input type="color" value={fillColor}
            onChange={(e) => setFillColor(e.target.value)}
            style={styles.colorInput} />
          <label style={styles.colorLabel}>Stroke</label>
          <input type="color" value={strokeColor}
            onChange={(e) => setStrokeColor(e.target.value)}
            style={styles.colorInput} />
          <label style={styles.colorLabel}>W</label>
          <input type="number" value={strokeWidth} min={1} max={50}
            onChange={(e) => setStrokeWidth(Number(e.target.value))}
            style={styles.numberInput} />
        </div>

        {/* Text formatting */}
        {(activePseudoTool === 'text' || isTextSelected) && (
          <div style={styles.toolGroup}>
            <select value={fontFamily}
              onChange={(e) => handleFontChange(e.target.value)}
              style={styles.select}>
              {FONTS.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <input type="number" value={fontSize} min={8} max={200}
              onChange={(e) => handleFontSizeChange(Number(e.target.value))}
              style={styles.numberInput} title="Font size" />
            <button
              style={isBold ? styles.toolBtnActive : styles.toolBtn}
              onClick={handleBoldToggle} title="Bold">
              <strong>B</strong>
            </button>
            <button
              style={isItalic ? styles.toolBtnActive : styles.toolBtn}
              onClick={handleItalicToggle} title="Italic">
              <em>I</em>
            </button>
          </div>
        )}

        {/* History */}
        <div style={styles.toolGroup}>
          <button style={canUndo() ? styles.toolBtn : styles.toolBtnDisabled}
            onClick={undo} disabled={!canUndo()} title="Undo (Ctrl+Z)">↩</button>
          <button style={canRedo() ? styles.toolBtn : styles.toolBtnDisabled}
            onClick={redo} disabled={!canRedo()} title="Redo (Ctrl+Y)">↪</button>
        </div>

        {selectedId && (
          <button style={styles.deleteBtn}
            onClick={() => { deleteElement(selectedId); selectElement(null); }}>
            Delete
          </button>
        )}

        <button
          style={isPublishing ? styles.publishBtnDisabled : styles.publishBtn}
          onClick={handlePublish} disabled={isPublishing}>
          {isPublishing ? 'Publishing...' : 'Publish'}
        </button>

        {publishResult && (
          <span style={{
            fontSize: '0.75rem',
            color: publishResult.includes('badge') ? '#27ae60' : '#c9a84c',
            fontFamily: 'monospace',
          }}>
            {publishResult}
          </span>
        )}

        <span style={{ ...styles.saveStatus, color: getSaveStatusColor() }}>
          ● {saveStatus === 'saving' ? 'Saving...' :
             saveStatus === 'unsaved' ? 'Unsaved' : 'Saved'}
        </span>

        <span style={styles.count}>
          {elements.length} element{elements.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Canvas area */}
      <div style={styles.canvasArea}>
        <div style={styles.canvasWrapper}>
          <CanvasSurface
            width={1280}
            height={720}
            onElementPointerDown={handleElementPointerDown}
            pointerMode={activePseudoTool === 'pointer'}
          />
        </div>
      </div>

      {/* Pages panel */}
      {showPages && projectId && (
        <PageLinksPanel
          projectId={projectId}
          currentPageId={pageId}
          onPageSwitch={(pid, ptitle) => {
            setShowPages(false);
            onPageSwitch?.(pid, ptitle);
          }}
          onClose={() => setShowPages(false)}
        />
      )}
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
    gap: '0.75rem',
    padding: '0.5rem 1rem',
    backgroundColor: '#141414',
    borderBottom: '1px solid #1c1c1c',
    flexWrap: 'wrap',
  },
  logo: { fontSize: '1rem', fontWeight: 600 },
  titleInput: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.25rem 0.5rem',
    fontSize: '0.875rem',
    width: '140px',
  },
  toolGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.25rem',
    borderLeft: '1px solid #2e2e2e',
    paddingLeft: '0.75rem',
  },
  toolBtn: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  toolBtnActive: {
    backgroundColor: '#c9a84c',
    border: '1px solid #c9a84c',
    color: '#0d0d0d',
    padding: '0.4rem 0.6rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  toolBtnDisabled: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#444',
    padding: '0.4rem 0.6rem',
    cursor: 'not-allowed',
    fontSize: '0.875rem',
  },
  colorLabel: { fontSize: '0.75rem', color: '#a0a0a0' },
  colorInput: {
    width: '2rem', height: '2rem',
    border: 'none', padding: 0,
    cursor: 'pointer', backgroundColor: 'transparent',
  },
  numberInput: {
    width: '3.5rem',
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.25rem',
    fontSize: '0.875rem',
    textAlign: 'center',
  },
  select: {
    backgroundColor: '#1c1c1c',
    border: '1px solid #2e2e2e',
    color: '#f0f0f0',
    padding: '0.25rem',
    fontSize: '0.8rem',
    cursor: 'pointer',
  },
  deleteBtn: {
    backgroundColor: '#2a1515',
    border: '1px solid #c0392b',
    color: '#e74c3c',
    padding: '0.4rem 0.75rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
  },
  publishBtn: {
    backgroundColor: '#c9a84c',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.4rem 0.75rem',
    cursor: 'pointer',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  publishBtnDisabled: {
    backgroundColor: '#6b5a2a',
    color: '#0d0d0d',
    border: 'none',
    padding: '0.4rem 0.75rem',
    cursor: 'not-allowed',
    fontSize: '0.875rem',
    fontWeight: 600,
  },
  saveStatus: { fontSize: '0.75rem', fontFamily: 'monospace' },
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
  canvasWrapper: { boxShadow: '0 0 0 1px #2e2e2e' },
};