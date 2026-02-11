"use client";

import { useEffect, ReactNode } from "react";
import { useThemeStore } from "@/app/store/useThemeStore";

interface ThemeManagerProps {
  children: ReactNode;
}

export function ThemeManager({ children }: ThemeManagerProps) {
  const theme = useThemeStore((state) => state.theme);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove("light", "dark");
    root.classList.add(theme);
  }, [theme]);

  return <>{children}</>;
}
