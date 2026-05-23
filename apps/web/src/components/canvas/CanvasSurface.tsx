import { useRef, useEffect, useCallback, useState } from 'react';
import { useElementStore } from '../../store/elementStore.js';
import { useToolStore } from '../../store/toolStore.js';
import { useHistoryStore } from '../../store/historyStore.js';
import { behavioralLogger } from '../../utils/behavioralLogger.js';
import type { CanvasElement, Point, TextElement } from '@pixelvault/shared';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  width: number;
  height: number;
  onElementPointerDown?: (e: React.PointerEvent, elementId: string) => void;
  pointerMode?: boolean;
}

export function CanvasSurface({ width, height, onElementPointerDown, pointerMode }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawing = useRef(false);
  const startPoint = useRef<Point>({ x: 0, y: 0 });
  const currentId = useRef<string>('');
  const freehandPoints = useRef<Point[]>([]);

  const [editingText, setEditingText] = useState<{
    id: string;
    x: number;
    y: number;
    value: string;
    fontSize: number;
  } | null>(null);

  const { elements, addElement, updateElement, selectedId,
          selectElement, serialise, layers } = useElementStore();
  const { activeTool, fillColor, strokeColor, strokeWidth,
          fontSize, opacity } = useToolStore();
  const { push } = useHistoryStore();

  const defaultLayerId = layers[0]?.id ?? '';

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (editingText) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        useHistoryStore.getState().undo();
        behavioralLogger.onUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        useHistoryStore.getState().redo();
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        const { selectedId: sid, deleteElement } = useElementStore.getState();
        if (sid) { deleteElement(sid); selectElement(null); }
      }
      if (e.key === 'Escape') selectElement(null);
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingText, selectElement]);

  function getSVGPoint(e: PointerEvent | MouseEvent): Point {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function pointsToPath(points: Point[]): string {
    if (points.length < 2) return '';
    if (points.length === 2) {
      return `M ${points[0]!.x} ${points[0]!.y} L ${points[1]!.x} ${points[1]!.y}`;
    }
    let d = `M ${points[0]!.x} ${points[0]!.y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[Math.max(0, i - 1)]!;
      const p1 = points[i]!;
      const p2 = points[i + 1]!;
      const p3 = points[Math.min(points.length - 1, i + 2)]!;
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
    }
    return d;
  }

  function openTextEditor(el: TextElement) {
    const svg = svgRef.current;
    const container = containerRef.current;
    if (!svg || !container) return;
    const svgRect = svg.getBoundingClientRect();
    const containerRect = container.getBoundingClientRect();
    setEditingText({
      id: el.id,
      x: svgRect.left - containerRect.left + el.x,
      y: svgRect.top - containerRect.top + el.y,
      value: el.content,
      fontSize: el.fontSize,
    });
  }

  function commitTextEdit() {
    if (!editingText) return;
    updateElement(editingText.id, { content: editingText.value } as never);
    setEditingText(null);
  }

  // Fill bucket — flood fills by changing fill color of clicked element
  function handleFillBucket(elementId: string) {
    updateElement(elementId, { fill: fillColor } as never);
  }

  const onPointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    // In pointer mode — never draw
    if (pointerMode) return;
    // Only draw on SVG background, not on elements
    if ((e.target as SVGElement).tagName !== 'svg') return;
    if (editingText) { commitTextEdit(); return; }
    if (activeTool === 'eraser') return;

    // Fill bucket on background click — select nothing
    if (activeTool === 'fill') return;

    const point = getSVGPoint(e.nativeEvent);
    isDrawing.current = true;
    startPoint.current = point;
    currentId.current = uuidv4();
    freehandPoints.current = [point];

    behavioralLogger.record(e.nativeEvent, activeTool);
    behavioralLogger.onStrokeStart();
    push(serialise());

    const base = {
      id: currentId.current,
      x: point.x, y: point.y,
      width: 1, height: 1,
      zIndex: elements.length,
      layerId: defaultLayerId,
      fill: activeTool === 'line' || activeTool === 'freehand' ? 'none' : fillColor,
      stroke: strokeColor,
      strokeWidth,
      opacity,
      linkToPageId: null,
    };

    if (activeTool === 'rectangle') {
      addElement({ ...base, type: 'rectangle' });
    } else if (activeTool === 'circle') {
      addElement({ ...base, type: 'circle' });
    } else if (activeTool === 'line') {
      addElement({ ...base, type: 'line', x2: point.x, y2: point.y });
    } else if (activeTool === 'freehand') {
      addElement({ ...base, type: 'freehand', pathData: `M ${point.x} ${point.y}`, points: [point] });
    } else if (activeTool === 'text') {
      const newEl: TextElement = {
        ...base,
        type: 'text',
        width: 200, height: fontSize + 8,
        content: 'Text',
        fontSize,
        fontFamily: 'sans-serif',
        fontWeight: '400',
        textAlign: 'left',
      };
      addElement(newEl);
      isDrawing.current = false;
      selectElement(currentId.current);
      setTimeout(() => openTextEditor({ ...newEl }), 30);
      return;
    }

    svgRef.current?.setPointerCapture(e.pointerId);
  }, [pointerMode, activeTool, fillColor, strokeColor, strokeWidth,
      opacity, fontSize, elements.length, defaultLayerId,
      addElement, push, serialise, editingText, selectElement]);

  const onPointerMove = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing.current) return;
    const point = getSVGPoint(e.nativeEvent);
    behavioralLogger.record(e.nativeEvent, activeTool);
    const id = currentId.current;
    const start = startPoint.current;

    if (activeTool === 'rectangle') {
      updateElement(id, {
        x: Math.min(start.x, point.x),
        y: Math.min(start.y, point.y),
        width: Math.abs(point.x - start.x),
        height: Math.abs(point.y - start.y),
      });
    } else if (activeTool === 'circle') {
      const r = Math.sqrt(Math.pow(point.x - start.x, 2) + Math.pow(point.y - start.y, 2));
      updateElement(id, { x: start.x - r, y: start.y - r, width: r * 2, height: r * 2 });
    } else if (activeTool === 'line') {
      updateElement(id, { x2: point.x, y2: point.y });
    } else if (activeTool === 'freehand') {
      freehandPoints.current.push(point);
      updateElement(id, {
        pathData: pointsToPath(freehandPoints.current),
        points: [...freehandPoints.current],
      });
    }
  }, [activeTool, updateElement]);

  const onPointerUp = useCallback(() => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    freehandPoints.current = [];
    behavioralLogger.onStrokeEnd();
  }, []);

  function getCursor(): string {
    if (pointerMode) return 'default';
    if (activeTool === 'text') return 'text';
    if (activeTool === 'eraser') return 'cell';
    if (activeTool === 'fill') return 'crosshair';
    return 'crosshair';
  }

  function renderElement(el: CanvasElement) {
    const isSelected = el.id === selectedId;
    const selStroke = isSelected ? '#c9a84c' : el.stroke;
    const selStrokeWidth = isSelected ? Math.max(2, el.strokeWidth + 1) : el.strokeWidth;

    const sharedHandlers = {
      onClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        if (activeTool === 'fill') { handleFillBucket(el.id); return; }
        if (activeTool === 'eraser') {
          useElementStore.getState().deleteElement(el.id);
          return;
        }
        selectElement(el.id);
      },
      onPointerDown: (e: React.PointerEvent) => {
        e.stopPropagation();
        if (activeTool === 'fill' || activeTool === 'eraser') return;
        onElementPointerDown?.(e, el.id);
      },
      onDoubleClick: (e: React.MouseEvent) => {
        e.stopPropagation();
        if (el.type === 'text') openTextEditor(el);
      },
      style: { cursor: pointerMode ? 'move' : getCursor() } as React.CSSProperties,
    };

    switch (el.type) {
      case 'rectangle':
        return (
          <rect key={el.id}
            x={el.x} y={el.y}
            width={Math.max(1, el.width)} height={Math.max(1, el.height)}
            fill={el.fill} stroke={selStroke}
            strokeWidth={selStrokeWidth} opacity={el.opacity}
            {...sharedHandlers}
          />
        );
      case 'circle':
        return (
          <ellipse key={el.id}
            cx={el.x + el.width / 2} cy={el.y + el.height / 2}
            rx={Math.max(1, el.width / 2)} ry={Math.max(1, el.height / 2)}
            fill={el.fill} stroke={selStroke}
            strokeWidth={selStrokeWidth} opacity={el.opacity}
            {...sharedHandlers}
          />
        );
      case 'line':
        return (
          <g key={el.id} {...sharedHandlers}>
            {/* Invisible hit area for line */}
            <line x1={el.x} y1={el.y} x2={el.x2} y2={el.y2}
              stroke="transparent" strokeWidth={Math.max(10, selStrokeWidth)}
            />
            <line x1={el.x} y1={el.y} x2={el.x2} y2={el.y2}
              stroke={selStroke} strokeWidth={selStrokeWidth}
              opacity={el.opacity} pointerEvents="none"
            />
          </g>
        );
      case 'freehand':
        return (
          <path key={el.id}
            d={el.pathData} fill="none"
            stroke={selStroke} strokeWidth={selStrokeWidth}
            strokeLinecap="round" strokeLinejoin="round"
            opacity={el.opacity}
            {...sharedHandlers}
          />
        );
      case 'text': {
        const lines = el.content.split('\n');
        return (
          <g key={el.id} {...sharedHandlers}>
            {lines.map((line, i) => (
              <text key={i}
                x={el.x}
                y={el.y + el.fontSize + (i * (el.fontSize * 1.3))}
                fill={isSelected ? '#c9a84c' : el.fill}
                fontSize={el.fontSize}
                fontFamily={el.fontFamily}
                fontWeight={el.fontWeight}
                opacity={el.opacity}
              >
                {line || ' '}
              </text>
            ))}
          </g>
        );
      }
      default:
        return null;
    }
  }

  return (
    <div ref={containerRef} style={{ position: 'relative', display: 'inline-block' }}>
      <svg
        ref={svgRef}
        width={width}
        height={height}
        style={{
          backgroundColor: '#ffffff',
          cursor: getCursor(),
          display: 'block',
          touchAction: 'none',
          userSelect: 'none',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        onClick={() => { if (!editingText && !pointerMode) selectElement(null); }}
      >
        {elements.map(renderElement)}

        {/* Selection border */}
        {selectedId && (() => {
          const el = elements.find(e => e.id === selectedId);
          if (!el) return null;
          if (el.type === 'freehand') return null;
          if (el.type === 'line') return null;
          if (el.type === 'text') {
            return (
              <rect
                x={el.x - 4} y={el.y - 4}
                width={el.width + 8} height={el.height + 8}
                fill="none" stroke="#c9a84c"
                strokeWidth={1} strokeDasharray="5 3"
                pointerEvents="none"
              />
            );
          }
          return (
            <rect
              x={el.x - 4} y={el.y - 4}
              width={el.width + 8} height={el.height + 8}
              fill="none" stroke="#c9a84c"
              strokeWidth={1} strokeDasharray="5 3"
              pointerEvents="none"
            />
          );
        })()}
      </svg>

      {/* Inline text editor */}
      {editingText && (
        <div style={{
          position: 'absolute',
          left: editingText.x,
          top: editingText.y,
          zIndex: 200,
          boxShadow: '0 0 0 2px #c9a84c',
        }}>
          <textarea
            autoFocus
            value={editingText.value}
            onChange={(e) => setEditingText({ ...editingText, value: e.target.value })}
            onBlur={commitTextEdit}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') { setEditingText(null); }
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                commitTextEdit();
              }
            }}
            style={{
              display: 'block',
              fontSize: editingText.fontSize,
              fontFamily: 'sans-serif',
              background: 'rgba(255,255,255,0.97)',
              border: 'none',
              color: '#000',
              padding: '4px 6px',
              minWidth: '150px',
              minHeight: `${editingText.fontSize + 16}px`,
              resize: 'both',
              outline: 'none',
              lineHeight: 1.3,
            }}
          />
          <div style={{
            backgroundColor: '#141414',
            border: '1px solid #2e2e2e',
            borderTop: 'none',
            padding: '4px 6px',
            fontSize: '0.7rem',
            color: '#606060',
          }}>
            Enter to confirm · Shift+Enter for new line · Esc to cancel
          </div>
        </div>
      )}
    </div>
  );
}