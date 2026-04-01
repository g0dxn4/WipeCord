import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Page =
  | 'onboarding'
  | 'dashboard'
  | 'servers'
  | 'dms'
  | 'history'
  | 'settings'
  | 'wipe'
  | 'complete';

interface AppState {
  currentPage: Page;
  hasCompletedOnboarding: boolean;
  setPage: (page: Page) => void;
  completeOnboarding: () => void;
  reset: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      currentPage: 'onboarding',
      hasCompletedOnboarding: false,

      setPage: (currentPage) => set({ currentPage }),

      completeOnboarding: () => set({ hasCompletedOnboarding: true, currentPage: 'dashboard' }),

      reset: () => set({ currentPage: 'onboarding', hasCompletedOnboarding: false }),
    }),
    {
      name: 'wipecord-app',
      partialize: (state) => ({
        hasCompletedOnboarding: state.hasCompletedOnboarding,
      }),
    },
  ),
);
