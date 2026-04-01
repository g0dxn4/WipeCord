import { DiscordClient } from '../api/client.js';
import type { DiscordUser } from '../types/discord.js';
import { createLogger } from '../utils/logger.js';

const log = createLogger('auth');

export interface TokenValidationResult {
  valid: boolean;
  user: DiscordUser | null;
  error?: string;
}

/**
 * Validate a Discord user token by calling GET /users/@me.
 */
export async function validateToken(token: string): Promise<TokenValidationResult> {
  if (!token || token.trim().length === 0) {
    return { valid: false, user: null, error: 'Token is empty' };
  }

  const client = new DiscordClient(token);

  try {
    const response = await client.getMe();

    if (response.ok && response.data) {
      log.info({ userId: response.data.id, username: response.data.username }, 'Token validated');
      return { valid: true, user: response.data };
    }

    if (response.status === 401) {
      return { valid: false, user: null, error: 'Invalid or expired token' };
    }

    if (response.status === 403) {
      return { valid: false, user: null, error: 'Token is forbidden (possibly locked account)' };
    }

    return { valid: false, user: null, error: `Unexpected status: ${response.status}` };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error({ error: message }, 'Token validation failed');
    return { valid: false, user: null, error: `Network error: ${message}` };
  }
}
