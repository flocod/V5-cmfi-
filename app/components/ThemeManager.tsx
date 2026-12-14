"use client";

import { useEffect, ReactNode } from "react";
import { useThemeStore, resolveTheme } from "@/app/store/useThemeStore";

interface ThemeManagerProps {
  children: ReactNode;
}

/**
 * Applique le thème (clair/sombre/système) sur <html>.
 * En mode « système », suit en direct le changement de thème de l'appareil
 * (media query prefers-color-scheme) et met à jour la couleur de l'UI native.
 */
export function ThemeManager({ children }: ThemeManagerProps) {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = window.document.documentElement;

    const apply = () => {
      const resolved = resolveTheme(theme);
      root.classList.remove("light", "dark");
      root.classList.add(resolved);
      root.style.colorScheme = resolved;
    };

    apply();

    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [theme]);

  return <>{children}</>;
}
