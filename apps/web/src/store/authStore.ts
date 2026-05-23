 import { create } from 'zustand';
import type { AuthUser } from '@pixelvault/shared';

interface AuthState {
  user: AuthUser | null;
  walletAddress: string | null;
  isConnecting: boolean;
  isLoading: boolean;
  error: string | null;

  setUser: (user: AuthUser | null) => void;
  setWalletAddress: (address: string | null) => void;
  setConnecting: (val: boolean) => void;
  setError: (error: string | null) => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  walletAddress: null,
  isConnecting: false,
  isLoading: false,
  error: null,

  setUser: (user) => set({ user }),
  setWalletAddress: (walletAddress) => set({ walletAddress }),
  setConnecting: (isConnecting) => set({ isConnecting }),
  setError: (error) => set({ error }),
  clear: () => set({
    user: null,
    walletAddress: null,
    isConnecting: false,
    error: null,
  }),
}));
