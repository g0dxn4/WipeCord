import { create } from 'zustand';

interface AuthState {
  token: string | null;
  userId: string | null;
  username: string | null;
  isValidating: boolean;
  error: string | null;
  setToken: (token: string) => void;
  setUser: (userId: string, username: string) => void;
  setValidating: (v: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  userId: null,
  username: null,
  isValidating: false,
  error: null,
  setToken: (token) => set({ token, error: null }),
  setUser: (userId, username) => set({ userId, username }),
  setValidating: (isValidating) => set({ isValidating }),
  setError: (error) => set({ error, isValidating: false }),
  clear: () => set({ token: null, userId: null, username: null, error: null }),
}));
