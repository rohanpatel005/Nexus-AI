import { create } from 'zustand';
import type { AIProviderName, LearningMode } from '@/types';

export interface ToastItem {
  id: string;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
}

interface UIState {
  theme: 'dark' | 'light';
  sidebarOpen: boolean;
  mobileSidebarOpen: boolean;
  rightPanelOpen: boolean;
  reducedMotion: boolean;
  selectedProvider: AIProviderName;
  selectedModel: string;
  activeLearningMode: LearningMode;
  toasts: ToastItem[];
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;
  setSidebarOpen: (open: boolean) => void;
  setMobileSidebarOpen: (open: boolean) => void;
  setRightPanelOpen: (open: boolean) => void;
  setReducedMotion: (val: boolean) => void;
  setSelectedModel: (provider: AIProviderName, model: string) => void;
  setActiveLearningMode: (mode: LearningMode) => void;
  addToast: (type: ToastItem['type'], message: string) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  theme: (localStorage.getItem('nexus_theme') as 'dark' | 'light') || 'light',
  sidebarOpen: true,
  mobileSidebarOpen: false,
  rightPanelOpen: false,
  reducedMotion: false,
  selectedProvider: 'openrouter',
  selectedModel: 'nvidia/nemotron-3-ultra-550b-a55b:free',
  activeLearningMode: 'general',
  toasts: [],
  setTheme: (theme) => {
    localStorage.setItem('nexus_theme', theme);
    document.documentElement.classList.remove('dark', 'light');
    document.documentElement.classList.add(theme);
    set({ theme });
  },
  toggleTheme: () =>
    set((state) => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      localStorage.setItem('nexus_theme', next);
      document.documentElement.classList.remove('dark', 'light');
      document.documentElement.classList.add(next);
      return { theme: next };
    }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),
  setRightPanelOpen: (rightPanelOpen) => set({ rightPanelOpen }),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setSelectedModel: (selectedProvider, selectedModel) =>
    set({ selectedProvider, selectedModel }),
  setActiveLearningMode: (activeLearningMode) => set({ activeLearningMode }),
  addToast: (type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => ({ toasts: [...state.toasts, { id, type, message }] }));
    setTimeout(() => {
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4200);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}));
