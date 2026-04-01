export interface MessageInfo {
  id: string;
  channelId: string;
  channelName: string;
  serverName?: string;
  content: string;
  timestamp: string;
}

export interface ScanStartEvent {
  mode: 'export' | 'live';
}

export interface ScanProgressEvent {
  found: number;
  channel: string;
}

export interface ScanCompleteEvent {
  totalMessages: number;
  channels: number;
}

export interface DeleteStartEvent {
  total: number;
}

export interface DeleteProgressEvent {
  deleted: number;
  failed: number;
  skipped: number;
  total: number;
  percent: number;
  current: MessageInfo;
  elapsed: number;
  estimatedRemaining: number;
  rate: number;
}

export interface DeleteErrorEvent {
  messageId: string;
  channelId: string;
  error: string;
  status?: number;
}

export interface RateLimitedEvent {
  retryAfter: number;
  backoffLevel: number;
}

export interface CompleteEvent {
  deleted: number;
  failed: number;
  skipped: number;
  elapsed: number;
  archivePath?: string;
}

export interface WiperEventMap {
  'scan:start': [ScanStartEvent];
  'scan:progress': [ScanProgressEvent];
  'scan:complete': [ScanCompleteEvent];
  'delete:start': [DeleteStartEvent];
  'delete:progress': [DeleteProgressEvent];
  'delete:error': [DeleteErrorEvent];
  'rate-limited': [RateLimitedEvent];
  paused: [];
  resumed: [];
  complete: [CompleteEvent];
}

export type WiperState =
  | 'idle'
  | 'scanning'
  | 'previewing'
  | 'wiping'
  | 'paused'
  | 'complete'
  | 'error';
