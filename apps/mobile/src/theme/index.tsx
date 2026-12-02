import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AccessibilityInfo, useColorScheme as useSystemColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Colors, type ThemeColors, type ColorScheme } from './colors';
import { Typography, Spacing, BorderRadius, Shadows } from './typography';
import {
  ElevationTokens,
  MotionTokens,
  TypeScale,
  type AppearanceMode,
} from './tokens';

const APPEARANCE_STORAGE_KEY = '@agrisence/appearance_mode';
const LEGACY_THEME_STORAGE_KEY = '@agrisence/color_scheme';

interface ThemeContextValue {
  appearanceMode: AppearanceMode;
  colorScheme: ColorScheme;
  isDark: boolean;
  colors: ThemeColors;
  typography: typeof Typography;
  typeScale: typeof TypeScale;
  spacing: typeof Spacing;
  borderRadius: typeof BorderRadius;
  elevation: typeof ElevationTokens;
  motion: typeof MotionTokens;
  shadows: typeof Shadows;
  reducedMotion: boolean;
  setAppearanceMode: (mode: AppearanceMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useSystemColorScheme();
  const [appearanceMode, setAppearanceModeState] = useState<AppearanceMode>('system');
  const [reducedMotion, setReducedMotion] = useState(false);
  const userSelectedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      AsyncStorage.getItem(APPEARANCE_STORAGE_KEY),
      AsyncStorage.getItem(LEGACY_THEME_STORAGE_KEY),
    ])
      .then(([savedMode, legacyScheme]) => {
        if (cancelled || userSelectedRef.current) return;
        if (savedMode === 'system' || savedMode === 'light' || savedMode === 'dark') {
          setAppearanceModeState(savedMode);
        } else if (legacyScheme === 'light' || legacyScheme === 'dark') {
          setAppearanceModeState(legacyScheme);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (mounted) setReducedMotion(Boolean(enabled));
      })
      .catch(() => {});

    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      setReducedMotion(Boolean(enabled));
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  const colorScheme: ColorScheme =
    appearanceMode === 'system'
      ? systemScheme === 'dark'
        ? 'dark'
        : 'light'
      : appearanceMode;

  const setAppearanceMode = useCallback((mode: AppearanceMode) => {
    userSelectedRef.current = true;
    setAppearanceModeState(mode);
    AsyncStorage.setItem(APPEARANCE_STORAGE_KEY, mode).catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    userSelectedRef.current = true;
    setAppearanceModeState((prev) => {
      const currentResolved: ColorScheme =
        prev === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : prev;
      const next: AppearanceMode = currentResolved === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(APPEARANCE_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, [systemScheme]);

  const value: ThemeContextValue = {
    appearanceMode,
    colorScheme,
    isDark: colorScheme === 'dark',
    colors: Colors[colorScheme],
    typography: Typography,
    typeScale: TypeScale,
    spacing: Spacing,
    borderRadius: BorderRadius,
    elevation: ElevationTokens,
    motion: MotionTokens,
    shadows: {
      sm: ElevationTokens.card(colorScheme === 'dark'),
      md: ElevationTokens.card(colorScheme === 'dark'),
      lg: ElevationTokens.floating(colorScheme === 'dark'),
    },
    reducedMotion,
    setAppearanceMode,
    toggleTheme,
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}

export * from './tokens';
