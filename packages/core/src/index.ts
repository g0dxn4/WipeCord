// Types
export type {
  DiscordUser,
  DiscordGuild,
  DiscordChannel,
  DiscordMessage,
  SearchResult,
} from './types/discord.js';
export { snowflakeToTimestamp, timestampToSnowflake, ChannelType } from './types/discord.js';
export type { ExportMessage, ExportIndex, ExportChannel, ParsedExport } from './types/export.js';
export type {
  FilterOptions,
  RateLimitConfig,
  ArchiveConfig,
  ResumeConfig,
  WiperConfig,
} from './types/config.js';
export type { WiperConfigInput } from './types/config.js';
export { WiperConfigSchema, FilterOptionsSchema, RateLimitConfigSchema } from './types/config.js';
export type {
  MessageInfo,
  WiperEventMap,
  WiperState,
  ScanStartEvent,
  ScanProgressEvent,
  ScanCompleteEvent,
  DeleteStartEvent,
  DeleteProgressEvent,
  DeleteErrorEvent,
  RateLimitedEvent,
  CompleteEvent,
} from './types/events.js';

// API
export { DiscordClient } from './api/client.js';
export type { ApiResponse, RateLimitHeaders } from './api/types.js';

// Auth
export { validateToken } from './auth/token.js';
export type { TokenValidationResult } from './auth/token.js';

// Engine
export { Wiper } from './engine/wiper.js';
export type { ScanResult, WipeResult } from './engine/wiper.js';
export { applyFilters } from './engine/filter.js';
export { StateManager } from './engine/state.js';

// Export Parser
export { parseExportDirectory, parseExportZip } from './export-parser/parser.js';

// Rate Limiter
export { RateLimiter } from './rate-limit/limiter.js';

// Utils
export { createLogger } from './utils/logger.js';
