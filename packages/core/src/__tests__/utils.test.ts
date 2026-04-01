import { describe, it, expect, vi } from 'vitest';
import { sleep, jitter } from '../utils/sleep.js';
import { withRetry } from '../utils/retry.js';

describe('sleep', () => {
  it('resolves after the specified duration', async () => {
    const start = Date.now();
    await sleep(50);
    const elapsed = Date.now() - start;
    expect(elapsed).toBeGreaterThanOrEqual(40);
    expect(elapsed).toBeLessThan(200);
  });

  it('rejects immediately if signal is already aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(sleep(1000, controller.signal)).rejects.toThrow('Aborted');
  });

  it('rejects when signal is aborted during sleep', async () => {
    const controller = new AbortController();
    const promise = sleep(5000, controller.signal);
    setTimeout(() => controller.abort(), 30);
    await expect(promise).rejects.toThrow('Aborted');
  });
});

describe('jitter', () => {
  it('returns a value between min and max', () => {
    for (let i = 0; i < 100; i++) {
      const result = jitter(100, 500);
      expect(result).toBeGreaterThanOrEqual(100);
      expect(result).toBeLessThanOrEqual(500);
    }
  });

  it('returns min when min equals max', () => {
    expect(jitter(42, 42)).toBe(42);
  });

  it('returns an integer', () => {
    for (let i = 0; i < 50; i++) {
      const result = jitter(1, 1000);
      expect(Number.isInteger(result)).toBe(true);
    }
  });
});

describe('withRetry', () => {
  it('returns the result on success', async () => {
    const fn = vi.fn().mockResolvedValue('ok');
    const result = await withRetry(fn, { maxRetries: 3, baseDelay: 10, maxDelay: 100 });
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('retries on failure and succeeds', async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(new Error('fail 1'))
      .mockRejectedValueOnce(new Error('fail 2'))
      .mockResolvedValue('ok');

    const result = await withRetry(fn, { maxRetries: 3, baseDelay: 10, maxDelay: 100 });
    expect(result).toBe('ok');
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it('throws after exhausting retries', async () => {
    const fn = vi.fn().mockRejectedValue(new Error('always fails'));
    await expect(withRetry(fn, { maxRetries: 2, baseDelay: 10, maxDelay: 50 })).rejects.toThrow(
      'always fails',
    );
    expect(fn).toHaveBeenCalledTimes(3); // initial + 2 retries
  });

  it('respects abort signal', async () => {
    const controller = new AbortController();
    const fn = vi.fn().mockRejectedValue(new Error('fail'));

    setTimeout(() => controller.abort(), 20);

    await expect(
      withRetry(fn, { maxRetries: 10, baseDelay: 50, maxDelay: 200, signal: controller.signal }),
    ).rejects.toThrow();
  });
});
