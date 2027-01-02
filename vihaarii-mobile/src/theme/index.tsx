import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { darkColors, lightColors, type ResolvedTheme, type ThemeColors, type ThemeMode } from './colors';
import { radius } from './radius';
import { shadows } from './shadows';
import { minTouchTarget, spacing } from './spacing';
import { typography } from './typography';

export interface Theme {
  mode: ResolvedTheme;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  typography: typeof typography;
  shadows: typeof shadows;
  minTouchTarget: number;
}

const ThemeContext = createContext<Theme>({
  mode: 'light',
  isDark: false,
  colors: lightColors,
  spacing,
  radius,
  typography,
  shadows,
  minTouchTarget,
});

export function ThemeProvider({
  mode,
  children,
}: {
  mode: ThemeMode;
  children: React.ReactNode;
}) {
  const systemScheme = useColorScheme();
  const resolved: ResolvedTheme =
    mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;

  const value = useMemo<Theme>(
    () => ({
      mode: resolved,
      isDark: resolved === 'dark',
      colors: resolved === 'dark' ? darkColors : lightColors,
      spacing,
      radius,
      typography,
      shadows,
      minTouchTarget,
    }),
    [resolved]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export { darkColors, lightColors, radius, shadows, spacing, typography, minTouchTarget };
export type { ResolvedTheme, ThemeColors, ThemeMode };
