// src/constants/theme.ts
// Design System Constants for 958 Neo Bank

export const COLORS = {
  // Backgrounds
  bgPrimary: '#0A0A0A',
  bgSecondary: '#111111',
  bgTertiary: '#141414',
  bgCard: '#1A1A1A',
  
  // Text
  textPrimary: '#FFFFFF',
  textSecondary: '#888888',
  textTertiary: '#444444',
  
  // Accent
  accent: '#E8D5A3', // Muted gold
  accentGreen: '#4ADE80',
  accentRed: '#F87171',
  accentYellow: '#FCD34D',
  
  // Borders
  border: 'rgba(255,255,255,0.08)',
  borderLight: 'rgba(255,255,255,0.12)',
  
  // Premium Green (from inspiration)
  premiumGreen: '#1A4D3A',
  
  // Overlays
  overlayDark: 'rgba(0,0,0,0.6)',
  overlayLight: 'rgba(0,0,0,0.4)',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const FONT_WEIGHTS = {
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
} as const;

export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 24,
  xxxl: 32,
  hero: 40,
} as const;
