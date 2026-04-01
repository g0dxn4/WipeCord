import { z } from 'zod';

export const FilterOptionsSchema = z.object({
  servers: z.array(z.string()).optional(),
  channels: z.array(z.string()).optional(),
  dms: z.array(z.string()).optional(),
  before: z.coerce.date().optional(),
  after: z.coerce.date().optional(),
  contains: z.string().optional(),
});
export type FilterOptions = z.infer<typeof FilterOptionsSchema>;

export const RateLimitConfigSchema = z.object({
  baseDelay: z.number().min(1000).max(10000).default(1000),
  jitterMin: z.number().min(0).max(5000).default(200),
  jitterMax: z.number().min(0).max(5000).default(800),
  burstLimit: z.number().min(1).max(10).default(5),
  burstPause: z.number().min(1000).max(30000).default(3000),
  channelCooldown: z.number().min(1000).max(10000).default(2000),
  maxDeletesPerMinute: z.number().min(1).max(30).default(30),
});
export type RateLimitConfig = z.infer<typeof RateLimitConfigSchema>;

export const ArchiveConfigSchema = z.object({
  enabled: z.boolean().default(true),
  directory: z.string().default('~/.wipecord/archives'),
  format: z.enum(['json']).default('json'),
});
export type ArchiveConfig = z.infer<typeof ArchiveConfigSchema>;

export const ResumeConfigSchema = z.object({
  enabled: z.boolean().default(true),
  directory: z.string().default('~/.wipecord/state'),
});
export type ResumeConfig = z.infer<typeof ResumeConfigSchema>;

export const WiperConfigSchema = z.object({
  token: z.string().min(1),
  filters: FilterOptionsSchema.default({}),
  rateLimit: RateLimitConfigSchema.default({}),
  archive: ArchiveConfigSchema.default({}),
  resume: ResumeConfigSchema.default({}),
});
export type WiperConfig = z.infer<typeof WiperConfigSchema>;
export type WiperConfigInput = z.input<typeof WiperConfigSchema>;
