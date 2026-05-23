 import type { BehavioralSummary, LogEvent } from '@pixelvault/shared';
import { BEHAVIORAL_THRESHOLDS, HESITATION_THRESHOLD_MS } from '@pixelvault/shared';
import { v4 as uuidv4 } from 'uuid';

class BehavioralLogger {
  private events: LogEvent[] = [];
  private sessionId: string = uuidv4();
  private startTime: number = Date.now();
  private undoCount: number = 0;
  private strokeCount: number = 0;
  private isDrawing: boolean = false;

  record(e: PointerEvent, tool: string): void {
    const now = Date.now();
    const t = now - this.startTime;
    let velocity = 0;
    if (this.events.length > 0) {
      const last = this.events[this.events.length - 1];
      if (last !== undefined) {
        const dt = t - last.t;
        const dx = e.offsetX - last.x;
        const dy = e.offsetY - last.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        velocity = dt > 0 ? dist / dt : 0;
      }
    }
    this.events.push({
      t,
      x: e.offsetX,
      y: e.offsetY,
      pressure: e.pressure ?? 0,
      tool: tool as LogEvent['tool'],
      velocity,
    });
  }

  onStrokeStart(): void {
    this.isDrawing = true;
    this.strokeCount++;
  }

  onStrokeEnd(): void {
    this.isDrawing = false;
  }

  onUndo(): void {
    this.undoCount++;
  }

  computeSummary(): BehavioralSummary {
    const totalTimeMs = Date.now() - this.startTime;
    const velocities = this.events.map((e) => e.velocity).filter((v) => v > 0);

    let velocityVariance = 0;
    if (velocities.length > 1) {
      const avg = velocities.reduce((a, b) => a + b, 0) / velocities.length;
      const squaredDiffs = velocities.map((v) => Math.pow(v - avg, 2));
      const variance = squaredDiffs.reduce((a, b) => a + b, 0) / velocities.length;
      velocityVariance = Math.sqrt(variance);
    }

    const avgVelocity =
      velocities.length > 0
        ? velocities.reduce((a, b) => a + b, 0) / velocities.length
        : 0;

    let hesitationEvents = 0;
    for (let i = 1; i < this.events.length; i++) {
      const current = this.events[i];
      const previous = this.events[i - 1];
      if (current !== undefined && previous !== undefined) {
        if (current.t - previous.t > HESITATION_THRESHOLD_MS) {
          hesitationEvents++;
        }
      }
    }

    return {
      sessionId: this.sessionId,
      totalTimeMs,
      strokeCount: this.strokeCount,
      undoCount: this.undoCount,
      velocityVariance,
      avgVelocity,
      hesitationEvents,
    };
  }

  passesThresholds(): boolean {
    const summary = this.computeSummary();
    return (
      summary.totalTimeMs >= BEHAVIORAL_THRESHOLDS.MIN_DRAWING_TIME_MS &&
      summary.strokeCount >= BEHAVIORAL_THRESHOLDS.MIN_STROKE_COUNT &&
      summary.velocityVariance >= BEHAVIORAL_THRESHOLDS.MIN_VELOCITY_VARIANCE &&
      summary.undoCount >= BEHAVIORAL_THRESHOLDS.MIN_UNDO_COUNT
    );
  }

  reset(): void {
    this.events = [];
    this.sessionId = uuidv4();
    this.startTime = Date.now();
    this.undoCount = 0;
    this.strokeCount = 0;
    this.isDrawing = false;
  }
}

export const behavioralLogger = new BehavioralLogger();
