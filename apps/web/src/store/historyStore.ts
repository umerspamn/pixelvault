import { create } from 'zustand';
import type { CanvasJSON } from '@pixelvault/shared';
import { MAX_HISTORY_STEPS } from '@pixelvault/shared';
import { useElementStore } from './elementStore.js';

interface HistoryState {
  past: CanvasJSON[];
  future: CanvasJSON[];

  push: (snapshot: CanvasJSON) => void;
  undo: () => void;
  redo: () => void;
  clear: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],

  push: (snapshot) =>
    set((state) => ({
      // Add current state to past, clear future, trim to max steps
      past: [...state.past, snapshot].slice(-MAX_HISTORY_STEPS),
      future: [],
    })),

  undo: () => {
    const { past, future } = get();
    if (past.length === 0) return;

    const previous = past[past.length - 1];
    const newPast = past.slice(0, -1);

    // Save current state to future before loading previous
    const current = useElementStore.getState().serialise();

    set({
      past: newPast,
      future: [current, ...future],
    });

    useElementStore.getState().loadFromJSON(previous);
  },

  redo: () => {
    const { past, future } = get();
    if (future.length === 0) return;

    const next = future[0];
    const newFuture = future.slice(1);

    const current = useElementStore.getState().serialise();

    set({
      past: [...past, current],
      future: newFuture,
    });

    useElementStore.getState().loadFromJSON(next);
  },

  clear: () => set({ past: [], future: [] }),

  canUndo: () => get().past.length > 0,
  canRedo: () => get().future.length > 0,
}));