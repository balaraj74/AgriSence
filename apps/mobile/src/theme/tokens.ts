import type { TextStyle, ViewStyle } from 'react-native';

export const Palette = {
  light: {
    background: '#F6F5F0',
    surface: '#FFFFFF',
    surfaceMuted: '#EFECE3',
    ink: '#122017',
    inkSecondary: '#536258',
    inkTertiary: '#86938A',
    primary: '#1F6B3B',
    primaryPressed: '#16512B',
    primarySoft: '#E1EFE6',
    onPrimary: '#FFFFFF',
    accent: '#E87718',
    accentSoft: '#FDECD8',
    onAccent: '#FFFFFF',
    success: '#2E7D4F',
    warning: '#D97706',
    danger: '#B3412F',
    info: '#2B6C8F',
    border: '#E5E2D8',
    scrim: 'rgba(18, 32, 23, 0.52)',
  },
  dark: {
    background: '#0A1F13',
    surface: '#132B1D',
    surfaceMuted: '#1B3B28',
    ink: '#F2F7F3',
    inkSecondary: '#A8C0B0',
    inkTertiary: '#6D8978',
    primary: '#76BD3B',
    primaryPressed: '#5FA32A',
    primarySoft: '#1D3E28',
    onPrimary: '#0A1F13',
    accent: '#E87718',
    accentSoft: '#3A2814',
    onAccent: '#FFFFFF',
    success: '#76BD3B',
    warning: '#E69F2C',
    danger: '#DF6957',
    info: '#62A8CE',
    border: 'rgba(255, 255, 255, 0.11)',
    scrim: 'rgba(10, 31, 19, 0.68)',
  },
} as const;

export type AppLocale = 'en' | 'hi' | 'kn';
export type AppearanceMode = 'system' | 'light' | 'dark';
export type ResolvedScheme = 'light' | 'dark';

export const FontFamilies = {
  display: 'Fraunces_600SemiBold',
  uiRegular: 'Inter_400Regular',
  uiMedium: 'Inter_500Medium',
  uiSemiBold: 'Inter_600SemiBold',
  uiBold: 'Inter_700Bold',
  devanagariRegular: 'NotoSansDevanagari_400Regular',
  devanagariSemiBold: 'NotoSansDevanagari_600SemiBold',
  kannadaRegular: 'NotoSansKannada_400Regular',
  kannadaSemiBold: 'NotoSansKannada_600SemiBold',
} as const;

export const TypeScale = {
  display: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '600' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.display,
  },
  title1: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '600' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.uiSemiBold,
  },
  title2: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.uiSemiBold,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.uiRegular,
  },
  bodyStrong: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.uiSemiBold,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600' as TextStyle['fontWeight'],
    letterSpacing: 0.2,
    fontFamily: FontFamilies.uiSemiBold,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.uiMedium,
  },
  metric: {
    fontSize: 40,
    lineHeight: 44,
    fontWeight: '600' as TextStyle['fontWeight'],
    fontFamily: FontFamilies.display,
    fontVariant: ['tabular-nums'] as TextStyle['fontVariant'],
  },
} as const;

export type TypeVariant = keyof typeof TypeScale;

/**
 * Resolves typography style for the active locale, applying +12% line-height and
 * Indic font families for Hindi (Devanagari) and Kannada while keeping Fraunces tabular numerals.
 */
export function resolveTypeStyle(variant: TypeVariant, locale: AppLocale = 'en'): TextStyle {
  const base = TypeScale[variant];
  if (locale === 'en' || variant === 'metric') {
    return base;
  }

  const isStrong = base.fontWeight === '600';
  const indicFamily =
    locale === 'hi'
      ? isStrong
        ? FontFamilies.devanagariSemiBold
        : FontFamilies.devanagariRegular
      : isStrong
      ? FontFamilies.kannadaSemiBold
      : FontFamilies.kannadaRegular;

  return {
    ...base,
    fontFamily: variant === 'display' ? FontFamilies.display : indicFamily,
    lineHeight: Math.round(base.lineHeight * 1.12),
  };
}

export const SpaceScale = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  screenPadding: 20,
} as const;

export const RadiusScale = {
  card: 20,
  tile: 14,
  input: 14,
  pill: 999,
  // Legacy size aliases
  sm: 8,
  md: 14,
  lg: 14,
  xl: 20,
  '2xl': 20,
  '3xl': 24,
  full: 999,
} as const;

export const ElevationTokens = {
  card: (isDark: boolean): ViewStyle => ({
    borderWidth: 1,
    shadowColor: '#14261C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.18 : 0.06,
    shadowRadius: 16,
    elevation: isDark ? 2 : 3,
  }),
  floating: (isDark: boolean): ViewStyle => ({
    borderWidth: 1,
    shadowColor: '#14261C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: isDark ? 0.28 : 0.1,
    shadowRadius: 24,
    elevation: 6,
  }),
} as const;

export const MotionTokens = {
  duration: {
    instant: 90,
    fast: 160,
    base: 240,
    slow: 360,
    hero: 480,
    countUp: 600,
    crossFade: 200,
    checkmarkDraw: 280,
    reduceFade: 120,
    staggerStep: 40,
    maxStaggerItems: 8,
  },
  easing: {
    standard: [0.2, 0.0, 0.0, 1.0] as const,
    decelerate: [0.05, 0.7, 0.1, 1.0] as const,
    exit: [0.3, 0.0, 0.8, 0.15] as const,
  },
  spring: {
    stiffness: 380,
    damping: 32,
    mass: 1,
  },
} as const;
