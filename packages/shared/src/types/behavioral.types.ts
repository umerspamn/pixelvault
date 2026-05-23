import type { ToolType } from './page.types.js';

// A single pointer event recorded silently while the user draws
export interface LogEvent {
  t: number;        // milliseconds since session started
  x: number;        // canvas x position
  y: number;        // canvas y position
  pressure: number; // pen pressure 0-1, defaults to 0 if not supported
  tool: ToolType;
  velocity: number; // speed in px/ms calculated from previous event
}

// Computed summary sent to the server when user clicks Publish
export interface BehavioralSummary {
  sessionId: string;
  totalTimeMs: number;
  strokeCount: number;
  undoCount: number;
  velocityVariance: number;  // humans score above 0.15
  avgVelocity: number;
  hesitationEvents: number;  // pauses longer than 500ms
}

// What gets stored in the behavioral_logs database table
export interface BehavioralLog extends BehavioralSummary {
  id: string;
  pageId: string;
  userId: string;
  humanBadgeEligible: boolean;
  aiFlag: boolean;
  createdAt: string;
  // event_blob is NEVER returned via any API — admin only
}