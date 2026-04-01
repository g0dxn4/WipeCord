import { createLogger } from '../utils/logger.js';

const log = createLogger('backoff');

const BACKOFF_RESET_MS = 5 * 60 * 1000; // Reset backoff after 5 minutes of no 429s

export class BackoffManager {
  private level = 0;
  private lastRateLimitAt = 0;
  private readonly maxLevel = 5;
  private readonly baseDelays = [1000, 5000, 10000, 20000, 40000, 40000];

  /**
   * Record a 429 rate limit event and return the recommended additional wait.
   */
  recordRateLimit(retryAfter: number): number {
    const now = Date.now();

    // Reset if it's been a while since last rate limit
    if (now - this.lastRateLimitAt > BACKOFF_RESET_MS) {
      this.level = 0;
    }

    this.lastRateLimitAt = now;
    const additionalDelay = this.baseDelays[this.level] ?? 40000;

    if (this.level < this.maxLevel) {
      this.level++;
    }

    // Add jitter: delay * (0.5 + random())
    const jitteredDelay = additionalDelay * (0.5 + Math.random());
    const totalWait = retryAfter * 1000 + jitteredDelay;

    log.warn(
      {
        level: this.level,
        retryAfter,
        additionalDelay: Math.round(jitteredDelay),
        totalWait: Math.round(totalWait),
      },
      'Backoff escalation',
    );

    return totalWait;
  }

  get currentLevel(): number {
    return this.level;
  }

  reset(): void {
    this.level = 0;
    this.lastRateLimitAt = 0;
  }
}
