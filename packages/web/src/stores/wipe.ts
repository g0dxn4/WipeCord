import { create } from 'zustand';
import type { DeleteProgressEvent, WipeResult } from '@wipecord/core';

type WipePhase = 'idle' | 'wiping' | 'paused' | 'complete' | 'error';

interface WipeState {
  phase: WipePhase;
  progress: DeleteProgressEvent | null;
  result: WipeResult | null;
  error: string | null;
  rateLimited: { retryAfter: number; backoffLevel: number } | null;
  activityLog: { timestamp: number; message: string }[];

  setPhase: (phase: WipePhase) => void;
  setProgress: (progress: DeleteProgressEvent) => void;
  setResult: (result: WipeResult) => void;
  setError: (error: string) => void;
  setRateLimited: (info: { retryAfter: number; backoffLevel: number } | null) => void;
  addLog: (message: string) => void;
  clear: () => void;
}

export const useWipeStore = create<WipeState>((set) => ({
  phase: 'idle',
  progress: null,
  result: null,
  error: null,
  rateLimited: null,
  activityLog: [],

  setPhase: (phase) => set({ phase }),
  setProgress: (progress) => set({ progress, rateLimited: null }),
  setResult: (result) => set({ result, phase: 'complete' }),
  setError: (error) => set({ error, phase: 'error' }),
  setRateLimited: (rateLimited) => set({ rateLimited }),
  addLog: (message) =>
    set((state) => ({
      activityLog: [...state.activityLog.slice(-99), { timestamp: Date.now(), message }],
    })),
  clear: () =>
    set({
      phase: 'idle',
      progress: null,
      result: null,
      error: null,
      rateLimited: null,
      activityLog: [],
    }),
}));
