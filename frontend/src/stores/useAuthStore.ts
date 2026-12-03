import { create } from 'zustand';
import type { User, UserPreference } from '@/types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  preferences: UserPreference | null;
  isInitialized: boolean;
  setAuth: (user: User, accessToken: string, preferences?: UserPreference) => void;
  setAccessToken: (token: string | null) => void;
  setPreferences: (prefs: UserPreference) => void;
  setInitialized: (val: boolean) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: localStorage.getItem('nexus_access_token'),
  preferences: null,
  isInitialized: false,
  setAuth: (user, accessToken, preferences) => {
    localStorage.setItem('nexus_access_token', accessToken);
    set((state) => ({
      user,
      accessToken,
      preferences: preferences ?? state.preferences,
      isInitialized: true,
    }));
  },
  setAccessToken: (token) => {
    if (token) {
      localStorage.setItem('nexus_access_token', token);
    } else {
      localStorage.removeItem('nexus_access_token');
    }
    set({ accessToken: token });
  },
  setPreferences: (preferences) => set({ preferences }),
  setInitialized: (isInitialized) => set({ isInitialized }),
  logout: () => {
    localStorage.removeItem('nexus_access_token');
    set({ user: null, accessToken: null, preferences: null, isInitialized: true });
  },
}));
