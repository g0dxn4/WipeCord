export const API_BASE = 'https://discord.com/api/v9';

export const endpoints = {
  me: () => `${API_BASE}/users/@me`,
  guilds: () => `${API_BASE}/users/@me/guilds`,
  guildChannels: (guildId: string) => `${API_BASE}/guilds/${guildId}/channels`,
  dmChannels: () => `${API_BASE}/users/@me/channels`,
  channelMessages: (channelId: string) => `${API_BASE}/channels/${channelId}/messages`,
  searchChannel: (channelId: string) => `${API_BASE}/channels/${channelId}/messages/search`,
  searchGuild: (guildId: string) => `${API_BASE}/guilds/${guildId}/messages/search`,
  deleteMessage: (channelId: string, messageId: string) =>
    `${API_BASE}/channels/${channelId}/messages/${messageId}`,
} as const;
