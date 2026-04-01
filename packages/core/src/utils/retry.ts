import { sleep } from './sleep.js';
import { createLogger } from './logger.js';

const log = createLogger('retry');

export interface RetryOptions {
  maxRetries: number;
  baseDelay: number;
  maxDelay: number;
  signal?: AbortSignal;
}

const DEFAULT_OPTIONS: RetryOptions = {
  maxRetries: 3,
  baseDelay: 1000,
  maxDelay: 30000,
};

/**
 * Retry an async operation with exponential backoff and jitter.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  opts: Partial<RetryOptions> = {},
): Promise<T> {
  const { maxRetries, baseDelay, maxDelay, signal } = { ...DEFAULT_OPTIONS, ...opts };

  let lastError: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (signal?.aborted) {
        throw error;
      }

      if (attempt === maxRetries) {
        break;
      }

      const delay = Math.min(baseDelay * Math.pow(2, attempt), maxDelay);
      const jitteredDelay = delay * (0.5 + Math.random());

      log.warn({ attempt: attempt + 1, maxRetries, delay: jitteredDelay }, 'Retrying after error');
      await sleep(jitteredDelay, signal);
    }
  }

  throw lastError;
}
