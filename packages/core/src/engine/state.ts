import { mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { existsSync } from 'node:fs';
import type { FilterOptions } from '../types/config.js';
import type { MessageInfo } from '../types/events.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('state');

export interface WipeState {
  sessionId: string;
  startedAt: string;
  filters: FilterOptions;
  queue: MessageInfo[];
  completed: string[]; // message IDs
  failed: string[]; // message IDs
  position: number;
}

/**
 * Manages save/resume state for wipe sessions.
 */
export class StateManager {
  private stateDir: string;

  constructor(directory: string) {
    this.stateDir = directory.replace('~', homedir());
  }

  async save(state: WipeState): Promise<void> {
    await mkdir(this.stateDir, { recursive: true });
    const filePath = join(this.stateDir, `${state.sessionId}.json`);
    await writeFile(filePath, JSON.stringify(state, null, 2));
    log.debug({ sessionId: state.sessionId, position: state.position }, 'State saved');
  }

  async load(sessionId: string): Promise<WipeState | null> {
    const filePath = join(this.stateDir, `${sessionId}.json`);
    if (!existsSync(filePath)) return null;

    try {
      const content = await readFile(filePath, 'utf-8');
      return JSON.parse(content) as WipeState;
    } catch (error) {
      log.warn({ sessionId, error }, 'Failed to load state');
      return null;
    }
  }

  /**
   * Find the most recent incomplete session.
   */
  async findIncomplete(): Promise<WipeState | null> {
    if (!existsSync(this.stateDir)) return null;

    const files = await readdir(this.stateDir);
    const jsonFiles = files
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse();

    for (const file of jsonFiles) {
      const filePath = join(this.stateDir, file);
      try {
        const content = await readFile(filePath, 'utf-8');
        const state = JSON.parse(content) as WipeState;
        if (state.position < state.queue.length) {
          log.info(
            { sessionId: state.sessionId, position: state.position, total: state.queue.length },
            'Found incomplete session',
          );
          return state;
        }
      } catch {
        continue;
      }
    }

    return null;
  }

  async delete(sessionId: string): Promise<void> {
    const filePath = join(this.stateDir, `${sessionId}.json`);
    await rm(filePath, { force: true });
    log.info({ sessionId }, 'State deleted');
  }

  async cleanup(): Promise<void> {
    if (!existsSync(this.stateDir)) return;
    await rm(this.stateDir, { recursive: true, force: true });
    log.info('State directory cleaned up');
  }
}
