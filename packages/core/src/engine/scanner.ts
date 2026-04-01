import type { DiscordClient } from '../api/client.js';
import type { MessageInfo } from '../types/events.js';
import { ChannelType } from '../types/discord.js';
import { timestampToSnowflake } from '../types/discord.js';
import type { FilterOptions } from '../types/config.js';
import { createLogger } from '../utils/logger.js';
import { sleep } from '../utils/sleep.js';

const log = createLogger('scanner');

export interface ScanCallbacks {
  onProgress?: (found: number, channel: string) => void;
}

/**
 * Live scanner: discovers messages via Discord's search API.
 */
export class LiveScanner {
  private client: DiscordClient;
  private userId: string;

  constructor(client: DiscordClient, userId: string) {
    this.client = client;
    this.userId = userId;
  }

  /**
   * Scan all guilds and DMs to find the user's messages.
   */
  async scan(
    filters: FilterOptions,
    callbacks: ScanCallbacks = {},
    signal?: AbortSignal,
  ): Promise<MessageInfo[]> {
    const messages: MessageInfo[] = [];

    // Scan guilds
    if (!filters.dms || filters.dms.length === 0) {
      const guildsRes = await this.client.getGuilds();
      if (guildsRes.ok && guildsRes.data) {
        const guilds = filters.servers
          ? guildsRes.data.filter((g) =>
              filters.servers!.some((s) => s.toLowerCase() === g.name.toLowerCase() || s === g.id),
            )
          : guildsRes.data;

        for (const guild of guilds) {
          if (signal?.aborted) break;
          const guildMessages = await this.scanGuild(
            guild.id,
            guild.name,
            filters,
            callbacks,
            signal,
          );
          messages.push(...guildMessages);
        }
      }
    }

    // Scan DMs
    if (!filters.servers || filters.servers.length === 0) {
      const dmsRes = await this.client.getDMChannels();
      if (dmsRes.ok && dmsRes.data) {
        for (const dm of dmsRes.data) {
          if (signal?.aborted) break;
          if (dm.type !== ChannelType.DM && dm.type !== ChannelType.GROUP_DM) continue;

          const dmName = dm.recipients?.map((r) => r.username).join(', ') ?? `DM (${dm.id})`;

          if (filters.dms && filters.dms.length > 0) {
            const match = filters.dms.some(
              (d) => d.toLowerCase() === dmName.toLowerCase() || d === dm.id,
            );
            if (!match) continue;
          }

          const dmMessages = await this.scanChannel(
            dm.id,
            dmName,
            undefined,
            filters,
            callbacks,
            signal,
          );
          messages.push(...dmMessages);
        }
      }
    }

    return messages;
  }

  private async scanGuild(
    guildId: string,
    guildName: string,
    filters: FilterOptions,
    callbacks: ScanCallbacks,
    signal?: AbortSignal,
  ): Promise<MessageInfo[]> {
    log.info({ guildId, guildName }, 'Scanning guild');
    const messages: MessageInfo[] = [];

    // Use guild-wide search
    const guildMessages = await this.searchGuild(guildId, guildName, filters, callbacks, signal);
    messages.push(...guildMessages);

    return messages;
  }

  private async searchGuild(
    guildId: string,
    guildName: string,
    filters: FilterOptions,
    callbacks: ScanCallbacks,
    signal?: AbortSignal,
  ): Promise<MessageInfo[]> {
    const messages: MessageInfo[] = [];
    let offset = 0;

    while (!signal?.aborted) {
      await sleep(2000, signal); // Respect search endpoint rate limits

      const result = await this.client.searchGuild(guildId, {
        authorId: this.userId,
        minId: filters.after ? timestampToSnowflake(filters.after) : undefined,
        maxId: filters.before ? timestampToSnowflake(filters.before) : undefined,
        content: filters.contains,
        offset,
      });

      if (!result.ok || !result.data) break;
      if (result.data.messages.length === 0) break;

      for (const group of result.data.messages) {
        for (const msg of group) {
          if (msg.author.id !== this.userId) continue;

          messages.push({
            id: msg.id,
            channelId: msg.channel_id,
            channelName: msg.channel_id, // Will be resolved later if needed
            serverName: guildName,
            content: msg.content,
            timestamp: msg.timestamp,
          });
        }
      }

      callbacks.onProgress?.(messages.length, guildName);

      offset += 25;
      if (offset >= result.data.total_results) break;
    }

    return messages;
  }

  private async scanChannel(
    channelId: string,
    channelName: string,
    serverName: string | undefined,
    filters: FilterOptions,
    callbacks: ScanCallbacks,
    signal?: AbortSignal,
  ): Promise<MessageInfo[]> {
    const messages: MessageInfo[] = [];
    let offset = 0;

    while (!signal?.aborted) {
      await sleep(2000, signal);

      const result = await this.client.searchChannel(channelId, {
        authorId: this.userId,
        minId: filters.after ? timestampToSnowflake(filters.after) : undefined,
        maxId: filters.before ? timestampToSnowflake(filters.before) : undefined,
        content: filters.contains,
        offset,
      });

      if (!result.ok || !result.data) break;
      if (result.data.messages.length === 0) break;

      for (const group of result.data.messages) {
        for (const msg of group) {
          if (msg.author.id !== this.userId) continue;

          messages.push({
            id: msg.id,
            channelId: msg.channel_id,
            channelName,
            serverName,
            content: msg.content,
            timestamp: msg.timestamp,
          });
        }
      }

      callbacks.onProgress?.(messages.length, channelName);

      offset += 25;
      if (offset >= result.data.total_results) break;
    }

    return messages;
  }
}
