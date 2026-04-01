import { mkdir, appendFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { homedir } from 'node:os';
import type { MessageInfo } from '../types/events.js';
import type { ArchiveConfig } from '../types/config.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('archive');

/**
 * Archives deleted messages to local JSON files.
 */
export class MessageArchiver {
  private config: ArchiveConfig;
  private archiveDir: string;
  private sessionFile: string | null = null;
  private buffer: MessageInfo[] = [];
  private flushSize = 50;

  constructor(config: ArchiveConfig) {
    this.config = config;
    this.archiveDir = config.directory.replace('~', homedir());
  }

  async init(sessionId: string): Promise<string> {
    await mkdir(this.archiveDir, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    this.sessionFile = join(this.archiveDir, `wipecord-${timestamp}-${sessionId}.json`);

    // Write opening bracket
    await writeFile(this.sessionFile, '[\n');
    log.info({ path: this.sessionFile }, 'Archive initialized');

    return this.sessionFile;
  }

  async archive(message: MessageInfo): Promise<void> {
    if (!this.config.enabled || !this.sessionFile) return;

    this.buffer.push(message);

    if (this.buffer.length >= this.flushSize) {
      await this.flush();
    }
  }

  async flush(): Promise<void> {
    if (!this.sessionFile || this.buffer.length === 0) return;

    const lines = this.buffer.map((m) => JSON.stringify(m));
    const content = lines.join(',\n') + ',\n';
    await appendFile(this.sessionFile, content);

    log.debug({ flushed: this.buffer.length }, 'Archive flushed');
    this.buffer = [];
  }

  async finalize(): Promise<string | undefined> {
    if (!this.sessionFile) return undefined;

    await this.flush();

    // Read file, remove trailing comma, close array
    const { readFile: rf } = await import('node:fs/promises');
    let content = await rf(this.sessionFile, 'utf-8');
    // Remove trailing comma and newline before closing
    content = content.replace(/,\n$/, '\n');
    if (content === '[\n') {
      content = '[]';
    } else {
      content += ']';
    }
    await writeFile(this.sessionFile, content);

    log.info({ path: this.sessionFile }, 'Archive finalized');
    return this.sessionFile;
  }
}
