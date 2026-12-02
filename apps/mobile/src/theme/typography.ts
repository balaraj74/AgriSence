import {
  FontFamilies,
  TypeScale,
  SpaceScale,
  RadiusScale,
  ElevationTokens,
} from './tokens';

export const Typography = {
  fontFamily: {
    display: FontFamilies.display,
    sans: FontFamilies.uiRegular,
    sansMedium: FontFamilies.uiMedium,
    sansSemiBold: FontFamilies.uiSemiBold,
    sansBold: FontFamilies.uiBold,
    devanagari: FontFamilies.devanagariRegular,
    devanagariSemiBold: FontFamilies.devanagariSemiBold,
    kannada: FontFamilies.kannadaRegular,
    kannadaSemiBold: FontFamilies.kannadaSemiBold,
  },
  scale: TypeScale,
  fontSize: {
    xs: 12,
    sm: 13,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 26,
    '3xl': 34,
  },
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.68,
  },
  letterSpacing: {
    tight: -0.4,
    normal: 0,
    wide: 0.2,
  },
} as const;

export const Spacing = SpaceScale;
export const BorderRadius = RadiusScale;

export const Shadows = {
  sm: ElevationTokens.card(false),
  md: ElevationTokens.card(false),
  lg: ElevationTokens.floating(false),
} as const;
