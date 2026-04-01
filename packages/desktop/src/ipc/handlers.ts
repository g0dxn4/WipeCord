import { ipcMain } from 'electron';
import type { BrowserWindow } from 'electron';
import { Wiper, validateToken } from '@wipecord/core';
import type { WiperConfigInput } from '@wipecord/core';
import { IPC } from './channels.js';

let currentWiper: Wiper | null = null;

export function registerIpcHandlers(mainWindow: BrowserWindow): void {
  ipcMain.handle(IPC.VALIDATE_TOKEN, async (_event, token: string) => {
    return validateToken(token);
  });

  ipcMain.handle(IPC.SCAN, async (_event, config: WiperConfigInput, exportPath?: string) => {
    currentWiper = new Wiper(config);

    currentWiper.on('scan:progress', (event) => {
      mainWindow.webContents.send(IPC.SCAN_PROGRESS, event);
    });

    currentWiper.on('delete:progress', (event) => {
      mainWindow.webContents.send(IPC.PROGRESS, event);
    });

    currentWiper.on('rate-limited', (event) => {
      mainWindow.webContents.send(IPC.RATE_LIMITED, event);
    });

    currentWiper.on('complete', (event) => {
      mainWindow.webContents.send(IPC.COMPLETE, event);
    });

    currentWiper.on('delete:error', (event) => {
      mainWindow.webContents.send(IPC.ERROR, event);
    });

    await currentWiper.authenticate();

    if (exportPath) {
      return currentWiper.scanFromExport(exportPath);
    }
    return currentWiper.scanLive();
  });

  ipcMain.handle(IPC.PREVIEW, () => {
    if (!currentWiper) throw new Error('No active session');
    return currentWiper.preview();
  });

  ipcMain.handle(IPC.EXECUTE, async () => {
    if (!currentWiper) throw new Error('No active session');
    return currentWiper.execute();
  });

  ipcMain.on(IPC.PAUSE, () => {
    currentWiper?.pause();
  });

  ipcMain.on(IPC.RESUME, () => {
    currentWiper?.unpause();
  });

  ipcMain.on(IPC.ABORT, () => {
    currentWiper?.abort();
  });

  ipcMain.handle(IPC.GET_STATE, () => {
    return currentWiper?.state ?? 'idle';
  });
}
