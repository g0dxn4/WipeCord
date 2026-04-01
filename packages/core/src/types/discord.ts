import { z } from 'zod';

// Discord User
export const DiscordUserSchema = z.object({
  id: z.string(),
  username: z.string(),
  discriminator: z.string(),
  global_name: z.string().nullable(),
  avatar: z.string().nullable(),
});
export type DiscordUser = z.infer<typeof DiscordUserSchema>;

// Discord Guild (Server)
export const DiscordGuildSchema = z.object({
  id: z.string(),
  name: z.string(),
  icon: z.string().nullable(),
  owner: z.boolean().optional(),
});
export type DiscordGuild = z.infer<typeof DiscordGuildSchema>;

// Channel types
export const ChannelType = {
  GUILD_TEXT: 0,
  DM: 1,
  GUILD_VOICE: 2,
  GROUP_DM: 3,
  GUILD_CATEGORY: 4,
  GUILD_ANNOUNCEMENT: 5,
  GUILD_FORUM: 15,
} as const;

// Discord Channel
export const DiscordChannelSchema = z.object({
  id: z.string(),
  type: z.number(),
  name: z.string().optional(),
  guild_id: z.string().optional(),
  recipients: z.array(DiscordUserSchema).optional(),
  position: z.number().optional(),
});
export type DiscordChannel = z.infer<typeof DiscordChannelSchema>;

// Discord Message
export const DiscordMessageSchema = z.object({
  id: z.string(),
  content: z.string(),
  timestamp: z.string(),
  author: DiscordUserSchema,
  channel_id: z.string(),
  type: z.number().optional(),
  attachments: z.array(z.object({ url: z.string() }).passthrough()).optional(),
});
export type DiscordMessage = z.infer<typeof DiscordMessageSchema>;

// Search API response
export const SearchResultSchema = z.object({
  total_results: z.number(),
  messages: z.array(z.array(DiscordMessageSchema)),
});
export type SearchResult = z.infer<typeof SearchResultSchema>;

// Snowflake ID to timestamp
export function snowflakeToTimestamp(snowflake: string): Date {
  const id = BigInt(snowflake);
  const timestamp = Number(id >> 22n) + 1420070400000;
  return new Date(timestamp);
}

// Timestamp to snowflake ID (for search filters)
export function timestampToSnowflake(date: Date): string {
  const ms = BigInt(date.getTime()) - 1420070400000n;
  return (ms << 22n).toString();
}
