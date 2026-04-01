import type { RateLimitHeaders } from '../api/types.js';
import type { RateLimitConfig } from '../types/config.js';
import { BackoffManager } from './backoff.js';
import { SafetyLayer } from './safety.js';
import { sleep } from '../utils/sleep.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('rate-limiter');

interface BucketState {
  remaining: number;
  resetAt: number;
}

/**
 * Combined rate limiter: Discord header tracking + safety layer + backoff.
 */
export class RateLimiter {
  private buckets = new Map<string, BucketState>();
  private backoff: BackoffManager;
  private safety: SafetyLayer;
  private globalResetAt = 0;

  constructor(config: RateLimitConfig) {
    this.backoff = new BackoffManager();
    this.safety = new SafetyLayer(config);
  }

  /**
   * Update bucket state from API response headers.
   */
  updateFromHeaders(headers: RateLimitHeaders): void {
    if (headers.bucket && headers.remaining !== null && headers.reset !== null) {
      this.buckets.set(headers.bucket, {
        remaining: headers.remaining,
        resetAt: headers.reset * 1000, // Convert to ms
      });
    }
  }

  /**
   * Handle a 429 rate limit response.
   * Returns the total wait time in ms.
   */
  async handleRateLimit(headers: RateLimitHeaders, signal?: AbortSignal): Promise<number> {
    const retryAfter = headers.retryAfter ?? 5;
    const totalWait = this.backoff.recordRateLimit(retryAfter);

    log.warn(
      { retryAfter, totalWait: Math.round(totalWait), level: this.backoff.currentLevel },
      'Handling rate limit',
    );
    await sleep(totalWait, signal);

    return totalWait;
  }

  /**
   * Wait until it's safe to make the next deletion request.
   * Checks Discord bucket state, global limits, and safety layer.
   */
  async acquireSlot(channelId: string, bucket?: string, signal?: AbortSignal): Promise<void> {
    // Check global rate limit
    const now = Date.now();
    if (this.globalResetAt > now) {
      await sleep(this.globalResetAt - now, signal);
    }

    // Check bucket
    if (bucket) {
      const state = this.buckets.get(bucket);
      if (state && state.remaining <= 0 && state.resetAt > Date.now()) {
        const waitMs = state.resetAt - Date.now() + 100; // 100ms buffer
        log.debug({ bucket, waitMs }, 'Bucket exhausted, waiting for reset');
        await sleep(waitMs, signal);
      }
    }

    // Safety layer (human-like delays, burst control, per-minute cap)
    await this.safety.acquireSlot(channelId, signal);
  }

  get backoffLevel(): number {
    return this.backoff.currentLevel;
  }

  reset(): void {
    this.buckets.clear();
    this.backoff.reset();
    this.safety.reset();
    this.globalResetAt = 0;
  }
}
