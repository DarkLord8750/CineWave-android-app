import type {MaterialColors} from './colors';
import {isLightHex, mixHex} from './seeds';

/** Palette the Info page derives from a poster accent; shared with the remote player. */
export const buildDetailPalette = (
  colors: MaterialColors,
  imageAccent: string,
): MaterialColors => {
  const isLight = isLightHex(colors.background);

  if (isLight) {
    const richAccent = mixHex(imageAccent, '#111111', 0.42);
    const tintedLight = (base: string, amount: number) =>
      mixHex(base, imageAccent, amount);
    return {
      ...colors,
      primary: richAccent,
      onPrimary: '#FFFFFF',
      primaryContainer: mixHex(imageAccent, '#FFFFFF', 0.78),
      onPrimaryContainer: '#171717',
      secondary: mixHex(imageAccent, '#222222', 0.48),
      onSecondary: '#FFFFFF',
      secondaryContainer: mixHex(imageAccent, '#FFFFFF', 0.82),
      onSecondaryContainer: '#171717',
      tertiary: mixHex(imageAccent, '#222222', 0.45),
      onTertiary: '#FFFFFF',
      tertiaryContainer: mixHex(imageAccent, '#FFFFFF', 0.84),
      onTertiaryContainer: '#171717',
      surfaceTint: richAccent,
      background: mixHex(imageAccent, '#FFFFFF', 0.94),
      onBackground: '#171717',
      surface: tintedLight('#F7F7F9', 0.05),
      onSurface: '#171717',
      onSurfaceVariant: '#524E4D',
      inverseSurface: '#2B2928',
      inverseOnSurface: '#F5F0EF',
      surfaceDim: tintedLight('#E8E8EC', 0.06),
      surfaceContainerLowest: '#FFFFFF',
      surfaceContainerLow: tintedLight('#F3F3F6', 0.06),
      surfaceContainer: tintedLight('#ECECF0', 0.08),
      surfaceContainerHigh: tintedLight('#E4E4E9', 0.1),
      surfaceContainerHighest: tintedLight('#DCDCE2', 0.12),
      surfaceBright: '#FFFFFF',
      surfaceVariant: tintedLight('#E6E6EB', 0.1),
      outline: mixHex(imageAccent, '#666666', 0.55),
      outlineVariant: tintedLight('#C8C6CC', 0.16),
    };
  }

  const isMonochromeAccent =
    imageAccent.toUpperCase() === '#FFFFFF' ||
    colors.primary.toUpperCase() === '#FFFFFF';
  const primary = isMonochromeAccent
    ? '#FFFFFF'
    : mixHex(imageAccent, '#FFFFFF', 0.84);
  const darkContent = '#111113' as const;
  const tintedSurface = (base: `#${string}`, amount: number): `#${string}` =>
    isMonochromeAccent ? base : mixHex(base, imageAccent, Math.min(0.05, amount * 0.35));
  return {
    ...colors,
    primary,
    onPrimary: darkContent,
    primaryContainer: primary,
    onPrimaryContainer: darkContent,
    secondary: '#D4D4D8',
    onSecondary: darkContent,
    secondaryContainer: '#26262A',
    onSecondaryContainer: '#F5F5F7',
    tertiary: '#A1A1AA',
    onTertiary: darkContent,
    tertiaryContainer: '#1E1E22',
    onTertiaryContainer: '#E4E4E7',
    surfaceTint: primary,
    background: '#000000',
    onBackground: '#F5F5F7',
    surface: tintedSurface('#111113', 0.03),
    onSurface: '#F5F5F7',
    onSurfaceVariant: '#98989F',
    inverseSurface: '#F5F5F7',
    inverseOnSurface: '#141416',
    surfaceDim: '#000000',
    surfaceContainerLowest: '#000000',
    surfaceContainerLow: tintedSurface('#111113', 0.03),
    surfaceContainer: tintedSurface('#18181B', 0.04),
    surfaceContainerHigh: tintedSurface('#222226', 0.05),
    surfaceContainerHighest: tintedSurface('#2C2C30', 0.06),
    surfaceBright: '#3A3A3E',
    surfaceVariant: '#26262A',
    outline: '#636366',
    outlineVariant: '#2C2C2E',
  };
};
