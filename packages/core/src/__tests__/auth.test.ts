import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { validateToken } from '../auth/token.js';
import { installMockFetch } from './helpers/mock-fetch.js';
import { MOCK_USER, MOCK_TOKEN } from './fixtures/discord-data.js';

describe('validateToken', () => {
  let mock: ReturnType<typeof installMockFetch>;

  beforeEach(() => {
    mock = installMockFetch();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns valid for a good token', async () => {
    mock.on('/users/@me', () => ({ status: 200, body: MOCK_USER }));
    const result = await validateToken(MOCK_TOKEN);
    expect(result.valid).toBe(true);
    expect(result.user?.username).toBe('testuser');
    expect(result.user?.id).toBe('123456789');
  });

  it('returns invalid for 401', async () => {
    mock.on('/users/@me', () => ({ status: 401, body: { message: 'Unauthorized' } }));
    const result = await validateToken(MOCK_TOKEN);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Invalid or expired');
  });

  it('returns invalid for 403', async () => {
    mock.on('/users/@me', () => ({ status: 403, body: { message: 'Forbidden' } }));
    const result = await validateToken(MOCK_TOKEN);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('forbidden');
  });

  it('returns invalid for empty token', async () => {
    const result = await validateToken('');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('empty');
    expect(mock.mockFetch).not.toHaveBeenCalled();
  });

  it('returns invalid for whitespace-only token', async () => {
    const result = await validateToken('   ');
    expect(result.valid).toBe(false);
    expect(result.error).toContain('empty');
  });

  it('handles network errors gracefully', async () => {
    mock.mockFetch.mockRejectedValue(new Error('Network unreachable'));
    const result = await validateToken(MOCK_TOKEN);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('Network error');
  });

  it('handles unexpected status codes', async () => {
    mock.on('/users/@me', () => ({ status: 500, body: { message: 'Internal Server Error' } }));
    const result = await validateToken(MOCK_TOKEN);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('500');
  });
});
