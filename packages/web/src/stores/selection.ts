import { create } from 'zustand';
import type { MessageInfo } from '@wipecord/core';

interface SelectionState {
  // Scan results
  messages: MessageInfo[];
  totalMessages: number;
  channelCount: number;
  scanMode: 'export' | 'live' | null;
  isScanning: boolean;
  scanProgress: { found: number; channel: string } | null;

  // Filters
  selectedServers: string[];
  selectedChannels: string[];
  beforeDate: string | null;
  afterDate: string | null;
  containsText: string | null;

  // Export
  exportPath: string | null;

  // Actions
  setMessages: (messages: MessageInfo[], channels: number, mode: 'export' | 'live') => void;
  setScanning: (v: boolean) => void;
  setScanProgress: (progress: { found: number; channel: string } | null) => void;
  setSelectedServers: (servers: string[]) => void;
  setSelectedChannels: (channels: string[]) => void;
  setBeforeDate: (date: string | null) => void;
  setAfterDate: (date: string | null) => void;
  setContainsText: (text: string | null) => void;
  setExportPath: (path: string | null) => void;
  clear: () => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
  messages: [],
  totalMessages: 0,
  channelCount: 0,
  scanMode: null,
  isScanning: false,
  scanProgress: null,
  selectedServers: [],
  selectedChannels: [],
  beforeDate: null,
  afterDate: null,
  containsText: null,
  exportPath: null,

  setMessages: (messages, channelCount, scanMode) =>
    set({ messages, totalMessages: messages.length, channelCount, scanMode }),
  setScanning: (isScanning) => set({ isScanning }),
  setScanProgress: (scanProgress) => set({ scanProgress }),
  setSelectedServers: (selectedServers) => set({ selectedServers }),
  setSelectedChannels: (selectedChannels) => set({ selectedChannels }),
  setBeforeDate: (beforeDate) => set({ beforeDate }),
  setAfterDate: (afterDate) => set({ afterDate }),
  setContainsText: (containsText) => set({ containsText }),
  setExportPath: (exportPath) => set({ exportPath }),
  clear: () =>
    set({
      messages: [],
      totalMessages: 0,
      channelCount: 0,
      scanMode: null,
      isScanning: false,
      scanProgress: null,
      selectedServers: [],
      selectedChannels: [],
      beforeDate: null,
      afterDate: null,
      containsText: null,
      exportPath: null,
    }),
}));
