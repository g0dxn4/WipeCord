import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { DiscordClient } from '../api/client.js';
import { installMockFetch } from './helpers/mock-fetch.js';
import {
  MOCK_USER,
  MOCK_GUILDS,
  MOCK_CHANNELS,
  MOCK_DM_CHANNELS,
  MOCK_SEARCH_RESULT,
  MOCK_TOKEN,
} from './fixtures/discord-data.js';

describe('DiscordClient', () => {
  let mock: ReturnType<typeof installMockFetch>;
  let client: DiscordClient;
  let rateLimitCallback: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    mock = installMockFetch();
    rateLimitCallback = vi.fn();
    client = new DiscordClient(MOCK_TOKEN, rateLimitCallback);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getMe', () => {
    it('returns user data on success', async () => {
      mock.on('/users/@me', () => ({ status: 200, body: MOCK_USER }));
      const result = await client.getMe();
      expect(result.ok).toBe(true);
      expect(result.data?.id).toBe('123456789');
      expect(result.data?.username).toBe('testuser');
    });

    it('returns error on 401', async () => {
      mock.on('/users/@me', () => ({ status: 401, body: { message: 'Unauthorized' } }));
      const result = await client.getMe();
      expect(result.ok).toBe(false);
      expect(result.status).toBe(401);
    });

    it('sends authorization header', async () => {
      mock.on('/users/@me', () => ({ status: 200, body: MOCK_USER }));
      await client.getMe();
      expect(mock.mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/users/@me'),
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: MOCK_TOKEN }),
        }),
      );
    });

    it('invokes rate limit callback with headers', async () => {
      mock.on('/users/@me', () => ({
        status: 200,
        body: MOCK_USER,
        headers: { 'x-ratelimit-remaining': '3', 'x-ratelimit-bucket': 'abc' },
      }));
      await client.getMe();
      expect(rateLimitCallback).toHaveBeenCalled();
      const headers = rateLimitCallback.mock.calls[0][0];
      expect(headers.remaining).toBe(3);
      expect(headers.bucket).toBe('abc');
    });
  });

  describe('getGuilds', () => {
    it('returns guilds array', async () => {
      mock.on('/users/@me/guilds', () => ({ status: 200, body: MOCK_GUILDS }));
      const result = await client.getGuilds();
      expect(result.ok).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]?.name).toBe('Test Server');
    });
  });

  describe('getGuildChannels', () => {
    it('returns channels for a guild', async () => {
      mock.on('/guilds/111/channels', () => ({
        status: 200,
        body: MOCK_CHANNELS.filter((c) => c.guild_id === '111'),
      }));
      const result = await client.getGuildChannels('111');
      expect(result.ok).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });

  describe('getDMChannels', () => {
    it('returns DM channels', async () => {
      mock.on('/users/@me/channels', () => ({ status: 200, body: MOCK_DM_CHANNELS }));
      const result = await client.getDMChannels();
      expect(result.ok).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data?.[0]?.type).toBe(1);
    });
  });

  describe('searchGuild', () => {
    it('returns search results with correct params', async () => {
      mock.on('/guilds/111/messages/search', () => ({ status: 200, body: MOCK_SEARCH_RESULT }));
      const result = await client.searchGuild('111', { authorId: '123456789' });
      expect(result.ok).toBe(true);
      expect(result.data?.total_results).toBe(3);
      expect(result.data?.messages).toHaveLength(3);
    });

    it('includes filter params in URL', async () => {
      mock.on('/guilds/111/messages/search', () => ({ status: 200, body: MOCK_SEARCH_RESULT }));
      await client.searchGuild('111', {
        authorId: '123',
        minId: '100',
        maxId: '999',
        content: 'hello',
        offset: 25,
      });
      const calledUrl = mock.mockFetch.mock.calls[0]?.[0] as string;
      expect(calledUrl).toContain('author_id=123');
      expect(calledUrl).toContain('min_id=100');
      expect(calledUrl).toContain('max_id=999');
      expect(calledUrl).toContain('content=hello');
      expect(calledUrl).toContain('offset=25');
    });
  });

  describe('deleteMessage', () => {
    it('returns success on 204', async () => {
      mock.onDelete(/\/channels\/1001\/messages\/5001/, () => ({ status: 204 }));
      const result = await client.deleteMessage('1001', '5001');
      expect(result.ok).toBe(true);
      expect(result.status).toBe(204);
    });

    it('handles 429 rate limit', async () => {
      mock.onDelete(/\/channels\//, () => ({
        status: 429,
        body: { retry_after: 1.5 },
        headers: { 'retry-after': '1.5' },
      }));
      const result = await client.deleteMessage('1001', '5001');
      expect(result.ok).toBe(false);
      expect(result.status).toBe(429);
      expect(result.rateLimits.retryAfter).toBe(1.5);
    });

    it('handles 404 (already deleted)', async () => {
      mock.onDelete(/\/channels\//, () => ({ status: 404, body: { message: 'Unknown Message' } }));
      const result = await client.deleteMessage('1001', '5001');
      expect(result.ok).toBe(false);
      expect(result.status).toBe(404);
    });

    it('sends DELETE method', async () => {
      mock.onDelete(/\/channels\//, () => ({ status: 204 }));
      await client.deleteMessage('1001', '5001');
      expect(mock.mockFetch).toHaveBeenCalledWith(
        expect.stringContaining('/channels/1001/messages/5001'),
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });
});
