 // All the drawing tools available on the canvas
export type ToolType =
  | 'rectangle'
  | 'circle'
  | 'line'
  | 'freehand'
  | 'text'
  | 'eraser'
  | 'fill';

// A single point on the canvas
export interface Point {
  x: number;
  y: number;
}

// A layer in the canvas — elements belong to layers
export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  order: number;
}

// Every element type shares these base properties
export interface BaseElement {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  layerId: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  linkToPageId: string | null;
}

export interface RectangleElement extends BaseElement {
  type: 'rectangle';
}

export interface CircleElement extends BaseElement {
  type: 'circle';
}

export interface LineElement extends BaseElement {
  type: 'line';
  x2: number;
  y2: number;
}

export interface FreehandElement extends BaseElement {
  type: 'freehand';
  pathData: string;
  points: Point[];
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontSize: number;
  fontFamily: string;
  fontWeight: string;
  textAlign: 'left' | 'center' | 'right';
}

// Union of all element types
export type CanvasElement =
  | RectangleElement
  | CircleElement
  | LineElement
  | FreehandElement
  | TextElement;

// The full canvas state — this is what gets saved to the database
export interface CanvasJSON {
  version: '1.0';
  width: number;
  height: number;
  layers: Layer[];
  elements: CanvasElement[];
}

// Page summary — returned by list endpoints, never includes canvasJson
export interface PageSummary {
  id: string;
  userId: string;
  projectId: string | null;
  title: string;
  canvasWidth: number;
  canvasHeight: number;
  thumbnailUrl: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// Full page — returned by GET /pages/:id, includes canvasJson
export interface Page extends PageSummary {
  canvasJson: CanvasJSON | null;
}

export interface CreatePageInput {
  title: string;
  width: number;
  height: number;
  projectId?: string;
}
