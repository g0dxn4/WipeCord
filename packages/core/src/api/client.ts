import type { DiscordUser, DiscordGuild, DiscordChannel, SearchResult } from '../types/discord.js';
import {
  DiscordUserSchema,
  DiscordGuildSchema,
  DiscordChannelSchema,
  SearchResultSchema,
} from '../types/discord.js';
import { endpoints } from './endpoints.js';
import type { ApiResponse, RateLimitHeaders } from './types.js';
import { parseRateLimitHeaders } from './types.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('api-client');

export interface SearchParams {
  authorId: string;
  minId?: string;
  maxId?: string;
  content?: string;
  offset?: number;
}

export class DiscordClient {
  private token: string;
  private onRateLimit?: (headers: RateLimitHeaders) => void;

  constructor(token: string, onRateLimit?: (headers: RateLimitHeaders) => void) {
    this.token = token;
    this.onRateLimit = onRateLimit;
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: this.token,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    const rateLimits = parseRateLimitHeaders(response.headers);
    this.onRateLimit?.(rateLimits);

    if (response.status === 429) {
      log.warn({ retryAfter: rateLimits.retryAfter, url }, 'Rate limited');
      return { ok: false, status: 429, data: null, rateLimits };
    }

    if (!response.ok) {
      log.warn({ status: response.status, url }, 'API error');
      return { ok: false, status: response.status, data: null, rateLimits };
    }

    // DELETE returns 204 No Content
    if (response.status === 204) {
      return { ok: true, status: 204, data: null, rateLimits };
    }

    const data = (await response.json()) as T;
    return { ok: true, status: response.status, data, rateLimits };
  }

  async getMe(): Promise<ApiResponse<DiscordUser>> {
    const response = await this.request<DiscordUser>(endpoints.me());
    if (response.ok && response.data) {
      response.data = DiscordUserSchema.parse(response.data);
    }
    return response;
  }

  async getGuilds(): Promise<ApiResponse<DiscordGuild[]>> {
    const response = await this.request<DiscordGuild[]>(endpoints.guilds());
    if (response.ok && response.data) {
      response.data = response.data.map((g) => DiscordGuildSchema.parse(g));
    }
    return response;
  }

  async getGuildChannels(guildId: string): Promise<ApiResponse<DiscordChannel[]>> {
    const response = await this.request<DiscordChannel[]>(endpoints.guildChannels(guildId));
    if (response.ok && response.data) {
      response.data = response.data.map((c) => DiscordChannelSchema.parse(c));
    }
    return response;
  }

  async getDMChannels(): Promise<ApiResponse<DiscordChannel[]>> {
    const response = await this.request<DiscordChannel[]>(endpoints.dmChannels());
    if (response.ok && response.data) {
      response.data = response.data.map((c) => DiscordChannelSchema.parse(c));
    }
    return response;
  }

  async searchChannel(channelId: string, params: SearchParams): Promise<ApiResponse<SearchResult>> {
    const query = new URLSearchParams();
    query.set('author_id', params.authorId);
    if (params.minId) query.set('min_id', params.minId);
    if (params.maxId) query.set('max_id', params.maxId);
    if (params.content) query.set('content', params.content);
    if (params.offset !== undefined) query.set('offset', params.offset.toString());

    const url = `${endpoints.searchChannel(channelId)}?${query.toString()}`;
    const response = await this.request<SearchResult>(url);
    if (response.ok && response.data) {
      response.data = SearchResultSchema.parse(response.data);
    }
    return response;
  }

  async searchGuild(guildId: string, params: SearchParams): Promise<ApiResponse<SearchResult>> {
    const query = new URLSearchParams();
    query.set('author_id', params.authorId);
    if (params.minId) query.set('min_id', params.minId);
    if (params.maxId) query.set('max_id', params.maxId);
    if (params.content) query.set('content', params.content);
    if (params.offset !== undefined) query.set('offset', params.offset.toString());

    const url = `${endpoints.searchGuild(guildId)}?${query.toString()}`;
    const response = await this.request<SearchResult>(url);
    if (response.ok && response.data) {
      response.data = SearchResultSchema.parse(response.data);
    }
    return response;
  }

  async deleteMessage(channelId: string, messageId: string): Promise<ApiResponse<null>> {
    return this.request<null>(endpoints.deleteMessage(channelId, messageId), {
      method: 'DELETE',
    });
  }
}
