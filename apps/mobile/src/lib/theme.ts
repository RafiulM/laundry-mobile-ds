import { DarkTheme, DefaultTheme, type Theme } from "expo-router";

// Navigation chrome (headers, screen backgrounds) cannot read CSS variables,
// so these mirror the tokens in src/global.css. Keep them in sync.
export const THEME = {
  light: {
    background: "hsl(165 20% 96.1%)",
    foreground: "hsl(192 41% 12%)",
    card: "hsl(0 0% 100%)",
    primary: "hsl(176 78.4% 27.3%)",
    destructive: "hsl(349 62.3% 46.9%)",
    border: "hsl(160 20% 88.2%)",
    mutedForeground: "hsl(192 16.7% 40%)",
  },
  dark: {
    background: "hsl(188 45% 6%)",
    foreground: "hsl(170 20% 95%)",
    card: "hsl(188 35% 9%)",
    primary: "hsl(174 60% 45%)",
    destructive: "hsl(350 70% 60%)",
    border: "hsl(188 24% 20%)",
    mutedForeground: "hsl(185 15% 64%)",
  },
};

export const NAV_THEME: Record<"light" | "dark", Theme> = {
  light: {
    ...DefaultTheme,
    colors: {
      background: THEME.light.background,
      border: THEME.light.border,
      card: THEME.light.card,
      notification: THEME.light.destructive,
      primary: THEME.light.primary,
      text: THEME.light.foreground,
    },
  },
  dark: {
    ...DarkTheme,
    colors: {
      background: THEME.dark.background,
      border: THEME.dark.border,
      card: THEME.dark.card,
      notification: THEME.dark.destructive,
      primary: THEME.dark.primary,
      text: THEME.dark.foreground,
    },
  },
};
