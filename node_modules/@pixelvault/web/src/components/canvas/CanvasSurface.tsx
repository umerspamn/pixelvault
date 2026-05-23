 import { useRef, useEffect, useCallback } from 'react';
import { useElementStore } from '../../store/elementStore.js';
import { useToolStore } from '../../store/toolStore.js';
import { useHistoryStore } from '../../store/historyStore.js';
import { behavioralLogger } from '../../utils/behavioralLogger.js';
import type { CanvasElement, Point } from '@pixelvault/shared';
import { v4 as uuidv4 } from 'uuid';

interface Props {
  width: number;
  height: number;
}

export function CanvasSurface({ width, height }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const isDrawing = useRef(false);
  const startPoint = useRef<Point>({ x: 0, y: 0 });
  const currentId = useRef<string>('');
  const freehandPoints = useRef<Point[]>([]);

  const { elements, addElement, updateElement, selectedId,
          selectElement, serialise, layers } = useElementStore();
  const { activeTool, fillColor, strokeColor, strokeWidth,
          fontSize, opacity } = useToolStore();
  const { push } = useHistoryStore();

  const defaultLayerId = layers[0]?.id ?? '';

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        useHistoryStore.getState().undo();
        behavioralLogger.onUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
        e.preventDefault();
        useHistoryStore.getState().redo();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  function getSVGPoint(e: PointerEvent): Point {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }

  // Catmull-Rom smoothing for freehand paths
  function pointsToPath(points: Point[]): string {
    if (points.length < 2) return '';
    if (points.length === 2) {
      const p0 = points[0]!;
      const p1 = points[1]!;
      return `M ${p0.x} ${p0.y} L ${p1.x} ${p1.y}`;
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

  const onPointerDown = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'eraser' || activeTool === 'fill') return;

    const point = getSVGPoint(e.nativeEvent);
    isDrawing.current = true;
    startPoint.current = point;
    currentId.current = uuidv4();
    freehandPoints.current = [point];

    behavioralLogger.record(e.nativeEvent, activeTool);
    behavioralLogger.onStrokeStart();

    // Push history snapshot before making changes
    push(serialise());

    // Create initial element
    const base = {
      id: currentId.current,
      x: point.x,
      y: point.y,
      width: 0,
      height: 0,
      zIndex: elements.length,
      layerId: defaultLayerId,
      fill: fillColor,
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
      addElement({
        ...base,
        type: 'freehand',
        pathData: '',
        points: [point],
      });
    } else if (activeTool === 'text') {
      addElement({
        ...base,
        type: 'text',
        width: 200,
        height: 40,
        content: 'Text',
        fontSize,
        fontFamily: 'DM Sans, sans-serif',
        fontWeight: '400',
        textAlign: 'left',
      });
      isDrawing.current = false;
    }

    svgRef.current?.setPointerCapture(e.pointerId);
  }, [activeTool, fillColor, strokeColor, strokeWidth,
      opacity, fontSize, elements.length, defaultLayerId,
      addElement, push, serialise]);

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
      const r = Math.sqrt(
        Math.pow(point.x - start.x, 2) + Math.pow(point.y - start.y, 2)
      );
      updateElement(id, {
        x: start.x - r,
        y: start.y - r,
        width: r * 2,
        height: r * 2,
      });
    } else if (activeTool === 'line') {
      updateElement(id, { x2: point.x, y2: point.y });
    } else if (activeTool === 'freehand') {
      freehandPoints.current.push(point);
      const pathData = pointsToPath(freehandPoints.current);
      updateElement(id, {
        pathData,
        points: [...freehandPoints.current],
        width: point.x,
        height: point.y,
      });
    }
  }, [activeTool, updateElement]);

  const onPointerUp = useCallback(() => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    freehandPoints.current = [];
    behavioralLogger.onStrokeEnd();
  }, []);

  // Render each element as SVG
  function renderElement(el: CanvasElement) {
    const key = el.id;
    const isSelected = el.id === selectedId;
    const selectionStyle = isSelected
      ? { outline: '2px solid #c9a84c' }
      : {};

    switch (el.type) {
      case 'rectangle':
        return (
          <rect
            key={key}
            x={el.x} y={el.y}
            width={el.width} height={el.height}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            opacity={el.opacity}
            onClick={() => selectElement(el.id)}
            style={{ cursor: 'pointer', ...selectionStyle }}
          />
        );

      case 'circle':
        return (
          <ellipse
            key={key}
            cx={el.x + el.width / 2}
            cy={el.y + el.height / 2}
            rx={el.width / 2}
            ry={el.height / 2}
            fill={el.fill}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            opacity={el.opacity}
            onClick={() => selectElement(el.id)}
            style={{ cursor: 'pointer' }}
          />
        );

      case 'line':
        return (
          <line
            key={key}
            x1={el.x} y1={el.y}
            x2={el.x2} y2={el.y2}
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            opacity={el.opacity}
            onClick={() => selectElement(el.id)}
            style={{ cursor: 'pointer' }}
          />
        );

      case 'freehand':
        return (
          <path
            key={key}
            d={el.pathData}
            fill="none"
            stroke={el.stroke}
            strokeWidth={el.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={el.opacity}
            onClick={() => selectElement(el.id)}
            style={{ cursor: 'pointer' }}
          />
        );

      case 'text':
        return (
          <text
            key={key}
            x={el.x} y={el.y + el.fontSize}
            fill={el.fill}
            fontSize={el.fontSize}
            fontFamily={el.fontFamily}
            fontWeight={el.fontWeight}
            opacity={el.opacity}
            onClick={() => selectElement(el.id)}
            style={{ cursor: 'pointer' }}
          >
            {el.content}
          </text>
        );

      default:
        return null;
    }
  }

  return (
    <svg
      ref={svgRef}
      width={width}
      height={height}
      style={{
        backgroundColor: '#ffffff',
        cursor: activeTool === 'freehand' ? 'crosshair' : 'crosshair',
        display: 'block',
        touchAction: 'none',
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
    >
      {elements.map(renderElement)}
    </svg>
  );
}
