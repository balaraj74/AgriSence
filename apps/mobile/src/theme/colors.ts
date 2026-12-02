import { Palette } from './tokens';

const lightPalette = Palette.light;
const darkPalette = Palette.dark;

export const Colors = {
  light: {
    ...lightPalette,
    // Compatibility aliases for existing screens during phased migration
    foreground: lightPalette.ink,
    card: lightPalette.surface,
    cardForeground: lightPalette.ink,
    primaryForeground: lightPalette.onPrimary,
    secondary: lightPalette.surfaceMuted,
    secondaryForeground: lightPalette.inkSecondary,
    muted: lightPalette.surfaceMuted,
    mutedForeground: lightPalette.inkSecondary,
    accentForeground: lightPalette.onAccent,
    destructive: lightPalette.danger,
    destructiveForeground: lightPalette.onPrimary,
    input: lightPalette.border,
    error: lightPalette.danger,
  },
  dark: {
    ...darkPalette,
    foreground: darkPalette.ink,
    card: darkPalette.surface,
    cardForeground: darkPalette.ink,
    primaryForeground: darkPalette.onPrimary,
    secondary: darkPalette.surfaceMuted,
    secondaryForeground: darkPalette.inkSecondary,
    muted: darkPalette.surfaceMuted,
    mutedForeground: darkPalette.inkSecondary,
    accentForeground: darkPalette.onAccent,
    destructive: darkPalette.danger,
    destructiveForeground: darkPalette.onPrimary,
    input: darkPalette.border,
    error: darkPalette.danger,
  },
} as const;

export type ColorScheme = 'light' | 'dark';
export type ThemeColors = { [K in keyof typeof Colors.light]: string };
