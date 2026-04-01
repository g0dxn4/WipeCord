import { EventEmitter } from 'node:events';
import { randomUUID } from 'node:crypto';
import { DiscordClient } from '../api/client.js';
import { RateLimiter } from '../rate-limit/limiter.js';
import { LiveScanner } from './scanner.js';
import { applyFilters } from './filter.js';
import { ProgressTracker } from './progress.js';
import { MessageArchiver } from './archive.js';
import { StateManager } from './state.js';
import { parseExportDirectory, parseExportZip } from '../export-parser/parser.js';
import { validateToken } from '../auth/token.js';
import type { WiperConfig, MessageInfo, WiperEventMap, WiperState } from '../types/index.js';
import type { WiperConfigInput } from '../types/config.js';
import { WiperConfigSchema } from '../types/config.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('wiper');

export interface ScanResult {
  messages: MessageInfo[];
  channels: number;
  mode: 'export' | 'live';
}

export interface WipeResult {
  deleted: number;
  failed: number;
  skipped: number;
  elapsed: number;
  archivePath?: string;
}

export class Wiper extends EventEmitter<WiperEventMap> {
  private config: WiperConfig;
  private client: DiscordClient;
  private rateLimiter: RateLimiter;
  private progress: ProgressTracker;
  private archiver: MessageArchiver;
  private stateManager: StateManager;
  private userId: string | null = null;
  private queue: MessageInfo[] = [];
  private abortController: AbortController;
  private pausePromise: Promise<void> | null = null;
  private pauseResolve: (() => void) | null = null;
  private _state: WiperState = 'idle';
  private sessionId: string;
  private lastBucket: string | null = null;

  constructor(config: WiperConfigInput) {
    super();
    this.config = WiperConfigSchema.parse(config);
    this.rateLimiter = new RateLimiter(this.config.rateLimit);
    this.client = new DiscordClient(this.config.token, (headers) => {
      this.rateLimiter.updateFromHeaders(headers);
      if (headers.bucket) this.lastBucket = headers.bucket;
    });
    this.progress = new ProgressTracker();
    this.archiver = new MessageArchiver(this.config.archive);
    this.stateManager = new StateManager(this.config.resume.directory);
    this.abortController = new AbortController();
    this.sessionId = randomUUID().slice(0, 8);
  }

  get state(): WiperState {
    return this._state;
  }

  private setState(state: WiperState): void {
    this._state = state;
  }

  /**
   * Authenticate and return user info.
   */
  async authenticate(): Promise<{ userId: string; username: string }> {
    const result = await validateToken(this.config.token);
    if (!result.valid || !result.user) {
      throw new Error(result.error ?? 'Token validation failed');
    }
    this.userId = result.user.id;
    return { userId: result.user.id, username: result.user.username };
  }

  /**
   * Scan for messages using the Discord data export.
   */
  async scanFromExport(exportPath: string): Promise<ScanResult> {
    this.setState('scanning');
    this.emit('scan:start', { mode: 'export' });

    const isZip = exportPath.endsWith('.zip');
    const parseFn = isZip ? parseExportZip : parseExportDirectory;

    const parsed = await parseFn(exportPath, {
      onChannel: (name, count) => {
        this.emit('scan:progress', { found: count, channel: name });
      },
    });

    // Convert export messages to MessageInfo
    const messages: MessageInfo[] = [];
    const channelNames = new Set<string>();

    for (const channel of parsed.channels) {
      channelNames.add(channel.name);
      for (const msg of channel.messages) {
        messages.push({
          id: msg.ID,
          channelId: channel.id,
          channelName: channel.name,
          content: msg.Contents,
          timestamp: msg.Timestamp,
        });
      }
    }

    // Apply filters
    this.queue = applyFilters(messages, this.config.filters);

    this.setState('previewing');
    this.emit('scan:complete', {
      totalMessages: this.queue.length,
      channels: channelNames.size,
    });

    return {
      messages: this.queue,
      channels: channelNames.size,
      mode: 'export',
    };
  }

  /**
   * Scan for messages using the live Discord API.
   */
  async scanLive(): Promise<ScanResult> {
    if (!this.userId) {
      await this.authenticate();
    }

    this.setState('scanning');
    this.emit('scan:start', { mode: 'live' });

    const scanner = new LiveScanner(this.client, this.userId!);
    const messages = await scanner.scan(
      this.config.filters,
      {
        onProgress: (found, channel) => {
          this.emit('scan:progress', { found, channel });
        },
      },
      this.abortController.signal,
    );

    // Apply filters (some may already be applied by search params, but this catches date/content)
    this.queue = applyFilters(messages, this.config.filters);

    const channelSet = new Set(this.queue.map((m) => m.channelId));

    this.setState('previewing');
    this.emit('scan:complete', {
      totalMessages: this.queue.length,
      channels: channelSet.size,
    });

    return {
      messages: this.queue,
      channels: channelSet.size,
      mode: 'live',
    };
  }

  /**
   * Resume from a previous incomplete session.
   */
  async resume(): Promise<ScanResult | null> {
    const state = await this.stateManager.findIncomplete();
    if (!state) return null;

    this.sessionId = state.sessionId;
    this.queue = state.queue.slice(state.position);

    const channelSet = new Set(this.queue.map((m) => m.channelId));
    log.info({ sessionId: state.sessionId, remaining: this.queue.length }, 'Resuming session');

    this.setState('previewing');
    return {
      messages: this.queue,
      channels: channelSet.size,
      mode: 'live', // Mode doesn't matter for resume
    };
  }

  /**
   * Get a preview of what would be deleted (dry run).
   */
  preview(): { messages: MessageInfo[]; total: number; channels: number } {
    const channelSet = new Set(this.queue.map((m) => m.channelId));
    return {
      messages: this.queue.slice(0, 50), // First 50 as sample
      total: this.queue.length,
      channels: channelSet.size,
    };
  }

  /**
   * Execute the deletion. Call scan() or scanFromExport() first.
   */
  async execute(): Promise<WipeResult> {
    if (this.queue.length === 0) {
      throw new Error('No messages to delete. Run scan() first.');
    }

    if (!this.userId) {
      await this.authenticate();
    }

    this.setState('wiping');
    this.progress.start(this.queue.length);

    // Initialize archive
    let archivePath: string | undefined;
    if (this.config.archive.enabled) {
      archivePath = await this.archiver.init(this.sessionId);
    }

    // Save initial state
    const fullQueue = [...this.queue];
    const completedIds: string[] = [];
    const failedIds: string[] = [];

    this.emit('delete:start', { total: this.queue.length });

    const signal = this.abortController.signal;

    for (let i = 0; i < this.queue.length; i++) {
      if (signal.aborted) break;

      // Handle pause
      if (this.pausePromise) {
        this.setState('paused');
        this.emit('paused');
        await this.pausePromise;
        this.setState('wiping');
        this.emit('resumed');
      }

      const message = this.queue[i]!;

      try {
        // Wait for rate limiter
        await this.rateLimiter.acquireSlot(message.channelId, this.lastBucket ?? undefined, signal);

        // Archive before deleting
        if (this.config.archive.enabled) {
          await this.archiver.archive(message);
        }

        // Delete
        const response = await this.client.deleteMessage(message.channelId, message.id);

        if (response.ok || response.status === 204) {
          this.progress.recordDelete();
          completedIds.push(message.id);
        } else if (response.status === 404) {
          // Already deleted
          this.progress.recordSkip();
        } else if (response.status === 429) {
          // Rate limited — backoff and retry this message
          const waitMs = await this.rateLimiter.handleRateLimit(response.rateLimits, signal);
          this.emit('rate-limited', {
            retryAfter: waitMs / 1000,
            backoffLevel: this.rateLimiter.backoffLevel,
          });
          i--; // Retry this message
          continue;
        } else if (response.status === 401 || response.status === 403) {
          // Auth error — stop
          throw new Error(
            response.status === 401
              ? 'Token expired or invalid'
              : `No permission to delete message in channel ${message.channelId}`,
          );
        } else {
          this.progress.recordFailure();
          failedIds.push(message.id);
          this.emit('delete:error', {
            messageId: message.id,
            channelId: message.channelId,
            error: `HTTP ${response.status}`,
            status: response.status,
          });
        }

        // Emit progress
        this.emit(
          'delete:progress',
          this.progress.getProgress(message.channelName, message.content, message),
        );

        // Checkpoint state periodically
        if (this.config.resume.enabled && (i + 1) % 10 === 0) {
          await this.stateManager.save({
            sessionId: this.sessionId,
            startedAt: new Date().toISOString(),
            filters: this.config.filters,
            queue: fullQueue,
            completed: completedIds,
            failed: failedIds,
            position: i + 1,
          });
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          break;
        }
        throw error;
      }
    }

    // Finalize archive
    if (this.config.archive.enabled) {
      archivePath = await this.archiver.finalize();
    }

    // Clean up state on success
    if (!signal.aborted) {
      await this.stateManager.delete(this.sessionId).catch(() => {});
    } else {
      // Save final state for resume
      await this.stateManager.save({
        sessionId: this.sessionId,
        startedAt: new Date().toISOString(),
        filters: this.config.filters,
        queue: fullQueue,
        completed: completedIds,
        failed: failedIds,
        position: fullQueue.length,
      });
    }

    const stats = this.progress.stats;
    const result: WipeResult = {
      deleted: stats.deleted,
      failed: stats.failed,
      skipped: stats.skipped,
      elapsed: stats.elapsed,
      archivePath,
    };

    this.setState('complete');
    this.emit('complete', result);

    return result;
  }

  pause(): void {
    if (this._state !== 'wiping') return;
    this.pausePromise = new Promise<void>((resolve) => {
      this.pauseResolve = resolve;
    });
  }

  unpause(): void {
    if (this.pauseResolve) {
      this.pauseResolve();
      this.pausePromise = null;
      this.pauseResolve = null;
    }
  }

  abort(): void {
    this.abortController.abort();
    this.unpause(); // Release pause if paused
  }
}
