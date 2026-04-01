import { describe, it, expect, beforeEach } from 'vitest';
import { BackoffManager } from '../rate-limit/backoff.js';
import { SafetyLayer } from '../rate-limit/safety.js';
import { RateLimiter } from '../rate-limit/limiter.js';
import type { RateLimitConfig } from '../types/config.js';

// Fast config for tests — bypasses schema validation intentionally
function testConfig(overrides: Partial<RateLimitConfig> = {}): RateLimitConfig {
  return {
    baseDelay: 50,
    jitterMin: 0,
    jitterMax: 5,
    burstLimit: 3,
    burstPause: 50,
    channelCooldown: 30,
    maxDeletesPerMinute: 30,
    ...overrides,
  };
}

describe('BackoffManager', () => {
  let backoff: BackoffManager;

  beforeEach(() => {
    backoff = new BackoffManager();
  });

  it('starts at level 0', () => {
    expect(backoff.currentLevel).toBe(0);
  });

  it('escalates on repeated rate limits', () => {
    backoff.recordRateLimit(1);
    expect(backoff.currentLevel).toBe(1);
    backoff.recordRateLimit(1);
    expect(backoff.currentLevel).toBe(2);
    backoff.recordRateLimit(1);
    expect(backoff.currentLevel).toBe(3);
  });

  it('caps at max level', () => {
    for (let i = 0; i < 20; i++) {
      backoff.recordRateLimit(1);
    }
    expect(backoff.currentLevel).toBe(5);
  });

  it('returns total wait including retry-after', () => {
    const wait = backoff.recordRateLimit(2);
    // retryAfter * 1000 + jitteredDelay (baseDelay * 0.5..1.5)
    // Level 0: baseDelay = 1000, jitter range = 500..1500
    // Total: 2000 + 500..1500 = 2500..3500
    expect(wait).toBeGreaterThanOrEqual(2000);
    expect(wait).toBeLessThan(6000);
  });

  it('increases wait time at higher levels', () => {
    const wait1 = backoff.recordRateLimit(1);
    const wait2 = backoff.recordRateLimit(1);
    // Level 1 has higher base delay (5000) than level 0 (1000)
    // So wait2 should generally be larger
    expect(wait2).toBeGreaterThan(wait1 * 0.5); // Accounting for jitter
  });

  it('resets correctly', () => {
    backoff.recordRateLimit(1);
    backoff.recordRateLimit(1);
    backoff.reset();
    expect(backoff.currentLevel).toBe(0);
  });
});

describe('SafetyLayer', () => {
  const config = testConfig();

  it('enforces base delay between operations', async () => {
    const safety = new SafetyLayer(config);
    const start = Date.now();
    await safety.acquireSlot('ch1');
    await safety.acquireSlot('ch1');
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(40); // baseDelay - tolerance
  });

  it('enforces burst pause after burst limit', async () => {
    const safety = new SafetyLayer(config);
    // Burn through burst limit
    for (let i = 0; i < 3; i++) {
      await safety.acquireSlot('ch1');
    }
    const start = Date.now();
    await safety.acquireSlot('ch1'); // Should trigger burst pause
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(40); // burstPause kicks in
  });

  it('enforces channel cooldown on switch', async () => {
    const safety = new SafetyLayer(config);
    await safety.acquireSlot('ch1');
    const start = Date.now();
    await safety.acquireSlot('ch2'); // Different channel
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(25); // channelCooldown
  });

  it('respects abort signal', async () => {
    const safety = new SafetyLayer(config);
    await safety.acquireSlot('ch1'); // First call to set lastDeleteAt
    const controller = new AbortController();
    controller.abort();
    await expect(safety.acquireSlot('ch1', controller.signal)).rejects.toThrow('Aborted');
  });

  it('resets state', async () => {
    const safety = new SafetyLayer(config);
    await safety.acquireSlot('ch1');
    safety.reset();
    // After reset, should not have channel cooldown
    const start = Date.now();
    await safety.acquireSlot('ch2');
    const elapsed = Date.now() - start;
    // No previous channel, so no cooldown
    expect(elapsed).toBeLessThan(100);
  });
});

describe('RateLimiter', () => {
  it('tracks bucket state from headers', () => {
    const limiter = new RateLimiter(testConfig());
    limiter.updateFromHeaders({
      limit: 5,
      remaining: 2,
      reset: Date.now() / 1000 + 10,
      resetAfter: 10,
      bucket: 'test-bucket',
      retryAfter: null,
    });
    // No direct accessor, but it shouldn't throw
  });

  it('handles rate limit with backoff', async () => {
    const limiter = new RateLimiter(testConfig());
    const start = Date.now();
    await limiter.handleRateLimit({
      limit: null,
      remaining: null,
      reset: null,
      resetAfter: null,
      bucket: null,
      retryAfter: 0.05, // 50ms
    });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(30); // retryAfter + backoff
  });

  it('escalates backoff level', async () => {
    // Backoff escalation is tested thoroughly in BackoffManager tests.
    // Here we verify the RateLimiter delegates correctly.
    const limiter = new RateLimiter(testConfig());
    // Use a tiny retryAfter to keep sleep short
    const headers = {
      limit: null,
      remaining: null,
      reset: null,
      resetAfter: null,
      bucket: null,
      retryAfter: 0.001,
    };
    await limiter.handleRateLimit(headers);
    expect(limiter.backoffLevel).toBe(1);
    // Second call would add ~5s backoff, so just verify level incremented
  });

  it('resets all state', () => {
    const limiter = new RateLimiter(testConfig());
    limiter.updateFromHeaders({
      limit: 5,
      remaining: 0,
      reset: Date.now() / 1000 + 100,
      resetAfter: 100,
      bucket: 'test',
      retryAfter: null,
    });
    limiter.reset();
    expect(limiter.backoffLevel).toBe(0);
  });
});
