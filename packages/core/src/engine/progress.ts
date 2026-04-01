import type { DeleteProgressEvent } from '../types/events.js';

const ROLLING_WINDOW = 20;

/**
 * Tracks deletion progress and computes ETA based on rolling average.
 */
export class ProgressTracker {
  private deleted = 0;
  private failed = 0;
  private skipped = 0;
  private total = 0;
  private startedAt = 0;
  private timings: number[] = [];
  private lastDeleteAt = 0;

  start(total: number): void {
    this.deleted = 0;
    this.failed = 0;
    this.skipped = 0;
    this.total = total;
    this.startedAt = Date.now();
    this.timings = [];
    this.lastDeleteAt = Date.now();
  }

  recordDelete(): void {
    const now = Date.now();
    if (this.lastDeleteAt > 0) {
      this.timings.push(now - this.lastDeleteAt);
      if (this.timings.length > ROLLING_WINDOW) {
        this.timings.shift();
      }
    }
    this.lastDeleteAt = now;
    this.deleted++;
  }

  recordFailure(): void {
    this.failed++;
  }

  recordSkip(): void {
    this.skipped++;
  }

  getProgress(
    currentChannel: string,
    currentMessageContent: string,
    currentMessage: { id: string; channelId: string; timestamp: string },
  ): DeleteProgressEvent {
    const elapsed = Date.now() - this.startedAt;
    const remaining = this.total - this.deleted - this.failed - this.skipped;
    const avgMs =
      this.timings.length > 0
        ? this.timings.reduce((a, b) => a + b, 0) / this.timings.length
        : 2000; // Default estimate: 2s per message
    const estimatedRemaining = remaining * avgMs;
    const rate = this.timings.length > 0 ? 60000 / avgMs : 0;

    return {
      deleted: this.deleted,
      failed: this.failed,
      skipped: this.skipped,
      total: this.total,
      percent: this.total > 0 ? Math.round((this.deleted / this.total) * 100) : 0,
      current: {
        id: currentMessage.id,
        channelId: currentMessage.channelId,
        channelName: currentChannel,
        content: currentMessageContent,
        timestamp: currentMessage.timestamp,
      },
      elapsed,
      estimatedRemaining: Math.round(estimatedRemaining),
      rate: Math.round(rate * 10) / 10,
    };
  }

  get stats() {
    return {
      deleted: this.deleted,
      failed: this.failed,
      skipped: this.skipped,
      total: this.total,
      elapsed: Date.now() - this.startedAt,
    };
  }
}
