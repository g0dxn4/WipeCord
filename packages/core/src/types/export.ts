import { z } from 'zod';

// Discord data export message format (from messages.json files)
export const ExportMessageSchema = z.object({
  ID: z.string(),
  Timestamp: z.string(),
  Contents: z.string(),
  Attachments: z.string(),
});
export type ExportMessage = z.infer<typeof ExportMessageSchema>;

// Discord data export channel index (from messages/index.json)
// Maps channel IDs like "c123456789" to channel names
export const ExportIndexSchema = z.record(z.string(), z.string());
export type ExportIndex = z.infer<typeof ExportIndexSchema>;

// Parsed channel from export
export interface ExportChannel {
  id: string;
  name: string;
  messages: ExportMessage[];
}

// Parsed export data
export interface ParsedExport {
  channels: ExportChannel[];
  totalMessages: number;
}
