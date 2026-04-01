import type { FilterOptions, MessageInfo } from '../types/index.js';
import { snowflakeToTimestamp } from '../types/discord.js';

/**
 * Apply filters to a list of messages.
 * All filters are optional; with no filters, all messages pass.
 */
export function applyFilters(messages: MessageInfo[], filters: FilterOptions): MessageInfo[] {
  let result = messages;

  if (filters.servers && filters.servers.length > 0) {
    const serverSet = new Set(filters.servers.map((s) => s.toLowerCase()));
    result = result.filter((m) => m.serverName && serverSet.has(m.serverName.toLowerCase()));
  }

  if (filters.channels && filters.channels.length > 0) {
    const channelSet = new Set(filters.channels.map((c) => c.toLowerCase()));
    result = result.filter(
      (m) => channelSet.has(m.channelName.toLowerCase()) || channelSet.has(m.channelId),
    );
  }

  if (filters.dms && filters.dms.length > 0) {
    const dmSet = new Set(filters.dms.map((d) => d.toLowerCase()));
    result = result.filter(
      (m) => !m.serverName && (dmSet.has(m.channelName.toLowerCase()) || dmSet.has(m.channelId)),
    );
  }

  if (filters.before) {
    const beforeTime = filters.before.getTime();
    result = result.filter((m) => {
      const msgTime = parseMessageTimestamp(m);
      return msgTime < beforeTime;
    });
  }

  if (filters.after) {
    const afterTime = filters.after.getTime();
    result = result.filter((m) => {
      const msgTime = parseMessageTimestamp(m);
      return msgTime > afterTime;
    });
  }

  if (filters.contains) {
    const search = filters.contains.toLowerCase();
    result = result.filter((m) => m.content.toLowerCase().includes(search));
  }

  return result;
}

function parseMessageTimestamp(m: MessageInfo): number {
  // Try ISO timestamp first, fall back to snowflake ID
  const parsed = Date.parse(m.timestamp);
  if (!isNaN(parsed)) return parsed;
  return snowflakeToTimestamp(m.id).getTime();
}
