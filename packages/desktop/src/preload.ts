import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from './ipc/channels.js';

contextBridge.exposeInMainWorld('wipecord', {
  validateToken: (token: string) => ipcRenderer.invoke(IPC.VALIDATE_TOKEN, token),

  scan: (config: unknown, exportPath?: string) => ipcRenderer.invoke(IPC.SCAN, config, exportPath),

  preview: () => ipcRenderer.invoke(IPC.PREVIEW),

  execute: () => ipcRenderer.invoke(IPC.EXECUTE),

  pause: () => ipcRenderer.send(IPC.PAUSE),

  resume: () => ipcRenderer.send(IPC.RESUME),

  abort: () => ipcRenderer.send(IPC.ABORT),

  getState: () => ipcRenderer.invoke(IPC.GET_STATE),

  onProgress: (callback: (event: unknown) => void) => {
    const handler = (_event: unknown, data: unknown) => callback(data);
    ipcRenderer.on(IPC.PROGRESS, handler);
    return () => ipcRenderer.removeListener(IPC.PROGRESS, handler);
  },

  onRateLimit: (callback: (event: unknown) => void) => {
    const handler = (_event: unknown, data: unknown) => callback(data);
    ipcRenderer.on(IPC.RATE_LIMITED, handler);
    return () => ipcRenderer.removeListener(IPC.RATE_LIMITED, handler);
  },

  onComplete: (callback: (result: unknown) => void) => {
    const handler = (_event: unknown, data: unknown) => callback(data);
    ipcRenderer.on(IPC.COMPLETE, handler);
    return () => ipcRenderer.removeListener(IPC.COMPLETE, handler);
  },
});
