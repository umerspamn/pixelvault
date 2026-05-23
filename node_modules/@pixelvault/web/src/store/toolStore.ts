import { create } from 'zustand';
import type { ToolType } from '@pixelvault/shared';

interface ToolState {
  activeTool: ToolType;
  fillColor: string;
  strokeColor: string;
  strokeWidth: number;
  fontSize: number;
  opacity: number;

  setTool: (tool: ToolType) => void;
  setFillColor: (color: string) => void;
  setStrokeColor: (color: string) => void;
  setStrokeWidth: (width: number) => void;
  setFontSize: (size: number) => void;
  setOpacity: (opacity: number) => void;
}

export const useToolStore = create<ToolState>((set) => ({
  activeTool: 'rectangle',
  fillColor: '#c9a84c',
  strokeColor: '#f0f0f0',
  strokeWidth: 2,
  fontSize: 16,
  opacity: 1,

  setTool: (activeTool) => set({ activeTool }),
  setFillColor: (fillColor) => set({ fillColor }),
  setStrokeColor: (strokeColor) => set({ strokeColor }),
  setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
  setFontSize: (fontSize) => set({ fontSize }),
  setOpacity: (opacity) => set({ opacity }),
}));