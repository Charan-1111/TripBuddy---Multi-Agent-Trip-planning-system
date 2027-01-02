export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export interface ThemeColors {
  primary: string;
  primaryPressed: string;
  primarySoft: string;
  primaryText: string;
  accent: string;
  accentSoft: string;
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceMuted: string;
  surfaceElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  danger: string;
  dangerSoft: string;
  warning: string;
  warningSoft: string;
  success: string;
  successSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  skeleton: string;
  tabBar: string;
  tabBarBorder: string;
}

// Aligned with Vihaarii Web brand tokens (vihaarii-web/src/app/globals.css)
// with high-contrast adjustments for mobile daylight readability.
export const lightColors: ThemeColors = {
  primary: '#0D3B2E',
  primaryPressed: '#062F25',
  primarySoft: '#DCEFE4',
  primaryText: '#FFFFFF',
  accent: '#AD3F24',
  accentSoft: '#FCEBE6',
  background: '#EEF9F1',
  backgroundAlt: '#E5F4E9',
  surface: '#FFFFFF',
  surfaceMuted: '#E8F5EC',
  surfaceElevated: '#FFFFFF',
  text: '#12231B',
  textSecondary: '#2E433A',
  textMuted: '#52635B',
  border: '#D5E5DA',
  borderStrong: '#ADC6B6',
  danger: '#B42318',
  dangerSoft: '#FEECEB',
  warning: '#92400E',
  warningSoft: '#FEF3C7',
  success: '#176B52',
  successSoft: '#DDF3EA',
  info: '#1D4E89',
  infoSoft: '#E6F0FA',
  overlay: 'rgba(10, 28, 21, 0.48)',
  skeleton: '#D6E6DC',
  tabBar: '#FFFFFF',
  tabBarBorder: '#D5E5DA',
};

export const darkColors: ThemeColors = {
  primary: '#3EB489',
  primaryPressed: '#2F9A74',
  primarySoft: '#16382C',
  primaryText: '#071F17',
  accent: '#E06D4F',
  accentSoft: '#3D1E16',
  background: '#0B1612',
  backgroundAlt: '#0F1E19',
  surface: '#14241E',
  surfaceMuted: '#1B3028',
  surfaceElevated: '#1D332B',
  text: '#EDF6F1',
  textSecondary: '#C8DDD3',
  textMuted: '#96B0A4',
  border: '#243D33',
  borderStrong: '#345749',
  danger: '#F97066',
  dangerSoft: '#3A1918',
  warning: '#FBBF24',
  warningSoft: '#382B0C',
  success: '#4ADE80',
  successSoft: '#143322',
  info: '#7CC4FA',
  infoSoft: '#122A3D',
  overlay: 'rgba(0, 0, 0, 0.65)',
  skeleton: '#1E352C',
  tabBar: '#0F1E19',
  tabBarBorder: '#243D33',
};
