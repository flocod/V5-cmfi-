import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'system';

interface ThemeState {
  /** Préférence utilisateur. `system` suit le mode clair/sombre de l'appareil. */
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Cycle clair -> sombre -> système -> clair (bouton du header). */
  cycleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'system', // Par défaut : détecter le mode de l'appareil
      setTheme: (theme: Theme) => set({ theme }),
      cycleTheme: () =>
        set((state) => ({
          theme: state.theme === 'light' ? 'dark' : state.theme === 'dark' ? 'system' : 'light',
        })),
    }),
    {
      name: 'theme-storage', // conservé pour retrouver les préférences existantes
      storage: createJSONStorage(() => localStorage),
    }
  )
);

/** Retourne le thème effectif ('light' | 'dark') d'après la préférence et l'appareil. */
export function resolveTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'system') {
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
  return theme;
}
