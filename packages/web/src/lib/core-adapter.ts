/**
 * Core adapter — bridges the web UI to the core engine.
 *
 * In Electron: uses IPC via window.wipecord (exposed by preload script).
 * In standalone web: limited to export-file parsing only (CORS blocks Discord API).
 *
 * For the MVP, we directly import core since the web UI will primarily
 * be used within Electron. Standalone web mode will be export-only.
 */

import type {
  WiperConfig,
  MessageInfo,
  ScanResult,
  WipeResult,
  DeleteProgressEvent,
  TokenValidationResult,
  WiperState,
} from '@wipecord/core';

// Check if running inside Electron
export const isElectron = typeof window !== 'undefined' && 'wipecord' in window;

// Electron IPC bridge type (matches preload script)
export interface WipecordBridge {
  validateToken: (token: string) => Promise<TokenValidationResult>;
  scan: (
    config: Partial<WiperConfig> & { token: string },
    exportPath?: string,
  ) => Promise<ScanResult>;
  preview: () => { messages: MessageInfo[]; total: number; channels: number };
  execute: () => Promise<WipeResult>;
  pause: () => void;
  resume: () => void;
  abort: () => void;
  getState: () => WiperState;
  onProgress: (callback: (event: DeleteProgressEvent) => void) => () => void;
  onRateLimit: (
    callback: (event: { retryAfter: number; backoffLevel: number }) => void,
  ) => () => void;
  onComplete: (callback: (result: WipeResult) => void) => () => void;
}

declare global {
  interface Window {
    wipecord?: WipecordBridge;
  }
}

export function getAdapter(): WipecordBridge | null {
  if (isElectron && window.wipecord) {
    return window.wipecord;
  }
  // Standalone web mode — no direct Discord API access
  // Export parsing could be done via Web Worker in the future
  return null;
}
