import type { RateLimitConfig } from '../types/config.js';
import { sleep, jitter } from '../utils/sleep.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('safety');

/**
 * Safety layer that enforces human-like delays between operations.
 * Sits on top of the token bucket to prevent bot-like patterns.
 */
export class SafetyLayer {
  private config: RateLimitConfig;
  private burstCount = 0;
  private lastDeleteAt = 0;
  private lastChannelId: string | null = null;
  private minuteTimestamps: number[] = [];

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  /**
   * Wait until it's safe to perform the next deletion.
   * Call this before every DELETE request.
   */
  async acquireSlot(channelId: string, signal?: AbortSignal): Promise<void> {
    const now = Date.now();

    // Enforce per-minute cap
    this.pruneMinuteTimestamps(now);
    if (this.minuteTimestamps.length >= this.config.maxDeletesPerMinute) {
      const oldestInWindow = this.minuteTimestamps[0]!;
      const waitUntil = oldestInWindow + 60000;
      const waitMs = waitUntil - now;
      if (waitMs > 0) {
        log.debug({ waitMs, perMinute: this.minuteTimestamps.length }, 'Per-minute cap reached');
        await sleep(waitMs, signal);
      }
    }

    // Channel cooldown
    if (this.lastChannelId !== null && channelId !== this.lastChannelId) {
      log.debug({ from: this.lastChannelId, to: channelId }, 'Channel switch cooldown');
      await sleep(this.config.channelCooldown, signal);
      this.burstCount = 0;
    }
    this.lastChannelId = channelId;

    // Burst limit
    if (this.burstCount >= this.config.burstLimit) {
      log.debug({ burstCount: this.burstCount }, 'Burst limit reached');
      await sleep(this.config.burstPause, signal);
      this.burstCount = 0;
    }

    // Base delay + jitter from last delete
    const elapsed = now - this.lastDeleteAt;
    const requiredDelay =
      this.config.baseDelay + jitter(this.config.jitterMin, this.config.jitterMax);
    if (elapsed < requiredDelay && this.lastDeleteAt > 0) {
      await sleep(requiredDelay - elapsed, signal);
    }

    this.lastDeleteAt = Date.now();
    this.burstCount++;
    this.minuteTimestamps.push(Date.now());
  }

  private pruneMinuteTimestamps(now: number): void {
    const cutoff = now - 60000;
    while (this.minuteTimestamps.length > 0 && this.minuteTimestamps[0]! < cutoff) {
      this.minuteTimestamps.shift();
    }
  }

  reset(): void {
    this.burstCount = 0;
    this.lastDeleteAt = 0;
    this.lastChannelId = null;
    this.minuteTimestamps = [];
  }
}
