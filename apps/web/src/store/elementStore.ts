 import { create } from 'zustand';
import type { CanvasElement, CanvasJSON, Layer } from '@pixelvault/shared';
import { v4 as uuidv4 } from 'uuid';

interface ElementState {
  elements: CanvasElement[];
  layers: Layer[];
  selectedId: string | null;
  isDirty: boolean;
  canvasWidth: number;
  canvasHeight: number;

  addElement: (el: CanvasElement) => void;
  updateElement: (id: string, patch: Partial<CanvasElement>) => void;
  deleteElement: (id: string) => void;
  selectElement: (id: string | null) => void;
  setDirty: (val: boolean) => void;
  serialise: () => CanvasJSON;
  loadFromJSON: (json: CanvasJSON) => void;
  reset: () => void;
}

const defaultLayer: Layer = {
  id: uuidv4(),
  name: 'Layer 1',
  visible: true,
  locked: false,
  order: 0,
};

export const useElementStore = create<ElementState>((set, get) => ({
  elements: [],
  layers: [defaultLayer],
  selectedId: null,
  isDirty: false,
  canvasWidth: 1280,
  canvasHeight: 720,

  addElement: (el) =>
    set((state) => ({
      elements: [...state.elements, el],
      isDirty: true,
    })),

  updateElement: (id, patch) =>
    set((state) => ({
      elements: state.elements.map((el) =>
        el.id === id ? ({ ...el, ...patch } as CanvasElement) : el
      ),
      isDirty: true,
    })),

  deleteElement: (id) =>
    set((state) => ({
      elements: state.elements.filter((el) => el.id !== id),
      isDirty: true,
    })),

  selectElement: (selectedId) => set({ selectedId }),

  setDirty: (isDirty) => set({ isDirty }),

  serialise: (): CanvasJSON => {
    const state = get();
    return {
      version: '1.0',
      width: state.canvasWidth,
      height: state.canvasHeight,
      layers: state.layers,
      elements: state.elements,
    };
  },

  loadFromJSON: (json: CanvasJSON) =>
    set({
      elements: json.elements,
      layers: json.layers,
      canvasWidth: json.width,
      canvasHeight: json.height,
      isDirty: false,
    }),

  reset: () =>
    set({
      elements: [],
      layers: [defaultLayer],
      selectedId: null,
      isDirty: false,
    }),
}));
