import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Wiper } from '../engine/wiper.js';
import { RateLimiter } from '../rate-limit/limiter.js';
import { installMockFetch } from './helpers/mock-fetch.js';
import {
  MOCK_USER,
  MOCK_TOKEN,
  MOCK_EXPORT_INDEX,
  MOCK_EXPORT_MESSAGES,
} from './fixtures/discord-data.js';

describe('Wiper', () => {
  let mock: ReturnType<typeof installMockFetch>;
  let tempDir: string;
  let exportDir: string;
  let stateDir: string;
  let archiveDir: string;

  beforeEach(async () => {
    mock = installMockFetch();

    // Set up mock API
    mock.on('/users/@me', (_url, init) => {
      if (init?.method === 'DELETE') return { status: 404 };
      return { status: 200, body: MOCK_USER };
    });

    // Set up temp dirs
    tempDir = await mkdtemp(join(tmpdir(), 'wipecord-wiper-test-'));
    stateDir = join(tempDir, 'state');
    archiveDir = join(tempDir, 'archives');

    // Set up mock export
    exportDir = join(tempDir, 'export');
    const messagesDir = join(exportDir, 'messages');
    await mkdir(messagesDir, { recursive: true });
    await writeFile(join(messagesDir, 'index.json'), JSON.stringify(MOCK_EXPORT_INDEX));

    const ch1Dir = join(messagesDir, 'c1001');
    await mkdir(ch1Dir);
    await writeFile(join(ch1Dir, 'messages.json'), JSON.stringify(MOCK_EXPORT_MESSAGES));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(tempDir, { recursive: true, force: true });
  });

  function createWiper(overrides: Record<string, unknown> = {}) {
    const wiper = new Wiper({
      token: MOCK_TOKEN,
      rateLimit: {
        baseDelay: 1000,
        jitterMin: 0,
        jitterMax: 0,
        burstLimit: 10,
        burstPause: 1000,
        channelCooldown: 1000,
        maxDeletesPerMinute: 30,
      },
      archive: { enabled: false, directory: archiveDir },
      resume: { enabled: false, directory: stateDir },
      ...overrides,
    });
    // Swap in a fast rate limiter for tests (rate limiting tested separately)
    // @ts-expect-error accessing private field for testing
    wiper.rateLimiter = new RateLimiter({
      baseDelay: 5,
      jitterMin: 0,
      jitterMax: 0,
      burstLimit: 100,
      burstPause: 5,
      channelCooldown: 5,
      maxDeletesPerMinute: 30,
    });
    return wiper;
  }

  describe('authenticate', () => {
    it('returns user info on success', async () => {
      const wiper = createWiper();
      const user = await wiper.authenticate();
      expect(user.userId).toBe('123456789');
      expect(user.username).toBe('testuser');
    });

    it('throws on invalid token', async () => {
      mock.reset();
      mock.on('/users/@me', () => ({ status: 401, body: { message: 'Unauthorized' } }));
      const wiper = createWiper();
      await expect(wiper.authenticate()).rejects.toThrow();
    });
  });

  describe('scanFromExport', () => {
    it('parses export and returns messages', async () => {
      const wiper = createWiper();
      const result = await wiper.scanFromExport(exportDir);
      expect(result.mode).toBe('export');
      expect(result.messages.length).toBe(3);
      expect(result.channels).toBe(1);
    });

    it('emits scan events', async () => {
      const wiper = createWiper();
      const events: string[] = [];
      wiper.on('scan:start', () => events.push('start'));
      wiper.on('scan:complete', () => events.push('complete'));

      await wiper.scanFromExport(exportDir);
      expect(events).toContain('start');
      expect(events).toContain('complete');
    });

    it('applies filters during scan', async () => {
      const wiper = createWiper({
        filters: { before: new Date('2024-02-01') },
      });
      const result = await wiper.scanFromExport(exportDir);
      expect(result.messages.length).toBe(1);
      expect(result.messages[0]?.content).toBe('Hello world');
    });

    it('sets state to previewing after scan', async () => {
      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      expect(wiper.state).toBe('previewing');
    });
  });

  describe('preview', () => {
    it('returns message count and sample', async () => {
      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      const preview = wiper.preview();
      expect(preview.total).toBe(3);
      expect(preview.messages.length).toBeLessThanOrEqual(50);
      expect(preview.channels).toBe(1);
    });
  });

  describe('execute', () => {
    it('throws if no scan was done', async () => {
      const wiper = createWiper();
      await expect(wiper.execute()).rejects.toThrow('No messages to delete');
    });

    it('deletes all messages successfully', async () => {
      // Mock all delete calls as 204 success
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      const result = await wiper.execute();

      expect(result.deleted).toBe(3);
      expect(result.failed).toBe(0);
      expect(result.skipped).toBe(0);
    });

    it('skips already-deleted messages (404)', async () => {
      mock.onDelete(/\/messages\/5001/, () => ({ status: 404 }));
      mock.onDelete(/\/messages\/5002/, () => ({ status: 204 }));
      mock.onDelete(/\/messages\/5003/, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      const result = await wiper.execute();

      expect(result.deleted).toBe(2);
      expect(result.skipped).toBe(1);
    });

    it('records failures for server errors', async () => {
      mock.onDelete(/\/messages\/5001/, () => ({ status: 204 }));
      mock.onDelete(/\/messages\/5002/, () => ({ status: 500 }));
      mock.onDelete(/\/messages\/5003/, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      const result = await wiper.execute();

      expect(result.deleted).toBe(2);
      expect(result.failed).toBe(1);
    });

    it('emits progress events', async () => {
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);

      const progressEvents: number[] = [];
      wiper.on('delete:progress', (e) => progressEvents.push(e.deleted));

      await wiper.execute();
      expect(progressEvents.length).toBe(3);
      expect(progressEvents).toEqual([1, 2, 3]);
    });

    it('emits complete event', async () => {
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);

      let completeEvent: { deleted: number } | null = null;
      wiper.on('complete', (e) => {
        completeEvent = e;
      });

      await wiper.execute();
      expect(completeEvent).not.toBeNull();
      expect(completeEvent!.deleted).toBe(3);
    });

    it('stops on auth error (401)', async () => {
      mock.onDelete(/\/messages\/5001/, () => ({ status: 204 }));
      mock.onDelete(/\/messages\/5002/, () => ({ status: 401 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      await expect(wiper.execute()).rejects.toThrow('Token expired');
    });

    it('retries on rate limit (429)', async () => {
      let callCount = 0;
      mock.onDelete(/\/channels\/.*\/messages\//, () => {
        callCount++;
        if (callCount === 2) {
          return {
            status: 429,
            body: { retry_after: 0.01 },
            headers: { 'retry-after': '0.01' },
          };
        }
        return { status: 204 };
      });

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);

      let rateLimitCount = 0;
      wiper.on('rate-limited', () => rateLimitCount++);

      const result = await wiper.execute();
      expect(rateLimitCount).toBe(1);
      expect(result.deleted).toBe(3); // All should eventually succeed
    });

    it('sets state to complete after execution', async () => {
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper();
      await wiper.scanFromExport(exportDir);
      await wiper.execute();
      expect(wiper.state).toBe('complete');
    });
  });

  describe('abort', () => {
    it('stops deletion mid-way', async () => {
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper();
      // Use a slower rate limiter so abort can kick in between deletes
      // @ts-expect-error accessing private field for testing
      wiper.rateLimiter = new RateLimiter({
        baseDelay: 100,
        jitterMin: 0,
        jitterMax: 0,
        burstLimit: 100,
        burstPause: 5,
        channelCooldown: 5,
        maxDeletesPerMinute: 30,
      });

      await wiper.scanFromExport(exportDir);

      // Abort after first delete
      wiper.on('delete:progress', () => {
        wiper.abort();
      });

      const result = await wiper.execute();
      expect(result.deleted).toBeLessThanOrEqual(2); // Should stop early
    });
  });

  describe('archive', () => {
    it('creates archive file when enabled', async () => {
      mock.onDelete(/\/channels\/.*\/messages\//, () => ({ status: 204 }));

      const wiper = createWiper({
        archive: { enabled: true, directory: archiveDir },
      });
      await wiper.scanFromExport(exportDir);
      const result = await wiper.execute();

      expect(result.archivePath).toBeDefined();
      expect(result.archivePath).toContain('wipecord-');
    });
  });
});
