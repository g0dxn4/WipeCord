import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { ParsedExport, ExportChannel } from '../types/export.js';
import { ExportIndexSchema } from '../types/export.js';
import { walkExportChannels, readChannelIndex, readChannelMessages } from './scanner.js';
import { buildExportChannel } from './mapper.js';
import { createLogger } from '../utils/logger.js';

const execFileAsync = promisify(execFile);
const log = createLogger('export-parser');

export interface ParseOptions {
  /** Callback for progress as channels are parsed */
  onChannel?: (channelName: string, messageCount: number) => void;
}

/**
 * Parse a Discord data export from an extracted directory.
 */
export async function parseExportDirectory(
  exportDir: string,
  options: ParseOptions = {},
): Promise<ParsedExport> {
  const messagesDir = join(exportDir, 'messages');

  if (!existsSync(messagesDir)) {
    throw new Error(`Invalid export directory: no "messages" folder found in ${exportDir}`);
  }

  // Read channel index
  const rawIndex = await readChannelIndex(messagesDir);
  const index = ExportIndexSchema.parse(rawIndex);

  const channels: ExportChannel[] = [];
  let totalMessages = 0;

  for await (const { channelDir, channelId } of walkExportChannels(messagesDir)) {
    // Look up channel name from index (key format: "c123456789")
    const indexKey = `c${channelId}`;
    const channelName = index[indexKey] ?? index[channelId] ?? `Unknown (${channelId})`;

    const rawMessages = await readChannelMessages(channelDir);
    const channel = buildExportChannel(channelId, channelName, rawMessages);

    if (channel.messages.length > 0) {
      channels.push(channel);
      totalMessages += channel.messages.length;
      options.onChannel?.(channelName, channel.messages.length);
      log.info({ channelId, channelName, messages: channel.messages.length }, 'Parsed channel');
    }
  }

  log.info({ channels: channels.length, totalMessages }, 'Export parsing complete');
  return { channels, totalMessages };
}

/**
 * Parse a Discord data export ZIP file.
 * Extracts to a temp directory, parses, then cleans up.
 */
export async function parseExportZip(
  zipPath: string,
  options: ParseOptions = {},
): Promise<ParsedExport> {
  if (!existsSync(zipPath)) {
    throw new Error(`Export file not found: ${zipPath}`);
  }

  const tempDir = await mkdtemp(join(tmpdir(), 'wipecord-export-'));
  log.info({ zipPath, tempDir }, 'Extracting export ZIP');

  try {
    // Use system unzip (available on all platforms)
    await execFileAsync('unzip', ['-q', '-o', zipPath, '-d', tempDir]);

    // The export may be at tempDir/ or tempDir/package/
    const packageDir = join(tempDir, 'package');
    const exportDir = existsSync(join(packageDir, 'messages')) ? packageDir : tempDir;

    return await parseExportDirectory(exportDir, options);
  } finally {
    await rm(tempDir, { recursive: true, force: true }).catch(() => {
      log.warn({ tempDir }, 'Failed to clean up temp directory');
    });
  }
}
