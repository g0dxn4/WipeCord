export const IPC = {
  VALIDATE_TOKEN: 'wipecord:validate-token',
  SCAN: 'wipecord:scan',
  PREVIEW: 'wipecord:preview',
  EXECUTE: 'wipecord:execute',
  PAUSE: 'wipecord:pause',
  RESUME: 'wipecord:resume',
  ABORT: 'wipecord:abort',
  GET_STATE: 'wipecord:get-state',

  // Events from main -> renderer
  PROGRESS: 'wipecord:progress',
  RATE_LIMITED: 'wipecord:rate-limited',
  COMPLETE: 'wipecord:complete',
  SCAN_PROGRESS: 'wipecord:scan-progress',
  ERROR: 'wipecord:error',
} as const;
