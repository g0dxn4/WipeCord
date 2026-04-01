import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { createLogger } from '../utils/logger.js';

const log = createLogger('export-scanner');

/**
 * Walk a Discord data export directory and yield channel directories.
 * Expected structure: messages/index.json + messages/c<id>/messages.json
 */
export async function* walkExportChannels(
  messagesDir: string,
): AsyncGenerator<{ channelDir: string; channelId: string }> {
  const entries = await readdir(messagesDir);

  for (const entry of entries) {
    if (entry === 'index.json') continue;

    const channelDir = join(messagesDir, entry);
    const channelStat = await stat(channelDir);
    if (!channelStat.isDirectory()) continue;

    // Extract channel ID from directory name (e.g., "c123456789" -> "123456789")
    const channelId = entry.startsWith('c') ? entry.slice(1) : entry;
    log.debug({ channelId, channelDir }, 'Found channel directory');

    yield { channelDir, channelId };
  }
}

/**
 * Read the channel index file (messages/index.json).
 */
export async function readChannelIndex(messagesDir: string): Promise<Record<string, string>> {
  const indexPath = join(messagesDir, 'index.json');
  const content = await readFile(indexPath, 'utf-8');
  return JSON.parse(content) as Record<string, string>;
}

/**
 * Read messages from a channel's messages.json file.
 */
export async function readChannelMessages(channelDir: string): Promise<unknown[]> {
  const messagesPath = join(channelDir, 'messages.json');

  try {
    const content = await readFile(messagesPath, 'utf-8');
    return JSON.parse(content) as unknown[];
  } catch {
    log.warn({ channelDir }, 'No messages.json found');
    return [];
  }
}
