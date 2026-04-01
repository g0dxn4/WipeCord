import type { ExportMessage, ExportChannel } from '../types/export.js';
import { ExportMessageSchema } from '../types/export.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('export-mapper');

/**
 * Map raw export data to typed ExportMessage objects.
 * Invalid messages are logged and skipped.
 */
export function mapMessages(rawMessages: unknown[]): ExportMessage[] {
  const messages: ExportMessage[] = [];

  for (const raw of rawMessages) {
    const result = ExportMessageSchema.safeParse(raw);
    if (result.success) {
      messages.push(result.data);
    } else {
      log.debug({ error: result.error.message }, 'Skipping invalid message in export');
    }
  }

  return messages;
}

/**
 * Build an ExportChannel from parsed data.
 */
export function buildExportChannel(
  channelId: string,
  channelName: string,
  rawMessages: unknown[],
): ExportChannel {
  return {
    id: channelId,
    name: channelName,
    messages: mapMessages(rawMessages),
  };
}
