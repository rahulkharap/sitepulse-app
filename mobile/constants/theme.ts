export type ThemeMode = 'dark' | 'light';

export interface ThemeColors {
  // Surfaces & borders
  background: string;
  surface: string;
  surfaceElevated: string;
  border: string;

  // Brand accent (Industrial / Construction Yellow)
  primary: string;
  primaryPressed: string;
  primaryTextOnAccent: string;
  primaryForeground: string;
  primarySoft: string;
  primaryBorder: string;

  // Typography
  text: string;
  textSecondary: string;
  placeholder: string;

  // Semantic statuses
  success: string;
  successSoft: string;
  successBorder: string;
  successText: string;

  warning: string;
  warningSoft: string;
  warningBorder: string;
  warningText: string;

  danger: string;
  dangerSoft: string;
  dangerBorder: string;
  dangerText: string;

  info: string;
  infoSoft: string;
  infoBorder: string;

  // Overlays & controls
  overlay: string;
  cardShadow: string;
  buttonShadow: string;
  switchTrackOff: string;
  switchThumbOff: string;
}

/**
 * Carbon & Industrial Yellow (Dark Mode)
 */
export const darkTheme: ThemeColors = {
  background: '#09090B', // Obsidian / Carbon Black
  surface: '#141417', // Matte Graphite cards
  surfaceElevated: '#1C1C21', // Inputs, inner pills, modals
  border: '#27272A', // Subtle hairline borders

  primary: '#FACC15', // Construction / Caterpillar Yellow
  primaryPressed: '#EAB308',
  primaryTextOnAccent: '#09090B', // Dark text on yellow buttons
  primaryForeground: '#FACC15', // Yellow icons/active tabs in dark mode
  primarySoft: 'rgba(250, 204, 21, 0.14)',
  primaryBorder: 'rgba(250, 204, 21, 0.42)',

  text: '#FAFAFA',
  textSecondary: '#A1A1AA',
  placeholder: '#71717A',

  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.14)',
  successBorder: 'rgba(34, 197, 94, 0.42)',
  successText: '#86EFAC',

  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  warningBorder: 'rgba(245, 158, 11, 0.42)',
  warningText: '#FCD34D',

  danger: '#F43F5E',
  dangerSoft: 'rgba(244, 63, 94, 0.14)',
  dangerBorder: 'rgba(244, 63, 94, 0.45)',
  dangerText: '#FDA4AF',

  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.14)',
  infoBorder: 'rgba(56, 189, 248, 0.42)',

  overlay: 'rgba(0, 0, 0, 0.78)',
  cardShadow: '0 4px 16px rgba(0, 0, 0, 0.4)',
  buttonShadow: '0 6px 20px rgba(250, 204, 21, 0.24)',
  switchTrackOff: '#27272A',
  switchThumbOff: '#71717A',
};

/**
 * Architectural White & Industrial Yellow (Light Mode)
 */
export const lightTheme: ThemeColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#F4F4F5',
  border: '#E4E4E7',

  primary: '#FACC15', // Construction Yellow buttons
  primaryPressed: '#EAB308',
  primaryTextOnAccent: '#09090B', // Dark text on yellow buttons
  primaryForeground: '#CA8A04', // High-contrast industrial gold for text/icons on white
  primarySoft: 'rgba(250, 204, 21, 0.22)',
  primaryBorder: 'rgba(202, 138, 4, 0.45)',

  text: '#09090B',
  textSecondary: '#71717A',
  placeholder: '#A1A1AA',

  success: '#16A34A',
  successSoft: 'rgba(22, 163, 74, 0.11)',
  successBorder: 'rgba(22, 163, 74, 0.35)',
  successText: '#15803D',

  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  warningBorder: 'rgba(217, 119, 6, 0.38)',
  warningText: '#B45309',

  danger: '#E11D48',
  dangerSoft: 'rgba(225, 29, 72, 0.1)',
  dangerBorder: 'rgba(225, 29, 72, 0.35)',
  dangerText: '#BE123C',

  info: '#0284C7',
  infoSoft: 'rgba(2, 132, 199, 0.1)',
  infoBorder: 'rgba(2, 132, 199, 0.35)',

  overlay: 'rgba(9, 9, 11, 0.55)',
  cardShadow: '0 2px 12px rgba(9, 9, 11, 0.06)',
  buttonShadow: '0 6px 18px rgba(234, 179, 8, 0.32)',
  switchTrackOff: '#D4D4D8',
  switchThumbOff: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const THEME_STORAGE_KEY = 'sitepulse_theme_mode';
