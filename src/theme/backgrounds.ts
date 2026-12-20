import type {HexColor} from './seeds';

export type ThemeScheme = 'dark' | 'light';

export type BackgroundPresetId =
  | 'default'
  | 'slate'
  | 'warm'
  | 'midnight'
  | 'dusk'
  | 'sage'
  | 'ember'
  | 'velvet'
  | 'ambient-fluid';

export type BaseBackgroundPresetId = Exclude<
  BackgroundPresetId,
  'ambient-fluid'
>;

export type AmbientFluidMode = 'off' | 'info' | 'all';

export type BackgroundPreset = {
  id: BackgroundPresetId;
  label: string;
  kind: 'color' | 'gradient' | 'ambient';
  dark: {
    base: HexColor;
    gradient?: readonly [HexColor, HexColor, HexColor];
  };
  light: {
    base: HexColor;
    gradient?: readonly [HexColor, HexColor, HexColor];
  };
};

export const THEME_BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'default',
    label: 'OLED Black',
    kind: 'color',
    dark: {base: '#000000'},
    light: {base: '#F5F5F7'},
  },
  {
    id: 'slate',
    label: 'Graphite',
    kind: 'color',
    dark: {base: '#0E0E11'},
    light: {base: '#EFEFF2'},
  },
  {
    id: 'warm',
    label: 'Titanium',
    kind: 'color',
    dark: {base: '#141416'},
    light: {base: '#F3F2F0'},
  },
  {
    id: 'midnight',
    label: 'Carbon',
    kind: 'color',
    dark: {base: '#08080A'},
    light: {base: '#ECEDF0'},
  },
  {
    id: 'dusk',
    label: 'Studio Noir',
    kind: 'gradient',
    dark: {
      base: '#050507',
      gradient: ['#1D1D22', '#0B0B0D', '#000000'],
    },
    light: {
      base: '#F5F5F7',
      gradient: ['#E4E4EA', '#EFEFF3', '#F5F5F7'],
    },
  },
  {
    id: 'sage',
    label: 'Silver Mist',
    kind: 'gradient',
    dark: {
      base: '#060707',
      gradient: ['#181B1A', '#0B0D0C', '#000000'],
    },
    light: {
      base: '#F5F6F6',
      gradient: ['#E5E8E7', '#EFF1F0', '#F5F6F6'],
    },
  },
  {
    id: 'ember',
    label: 'Warm Charcoal',
    kind: 'gradient',
    dark: {
      base: '#080707',
      gradient: ['#1F1B1A', '#0F0D0C', '#000000'],
    },
    light: {
      base: '#F7F5F4',
      gradient: ['#EFEAE7', '#F4F0EE', '#F7F5F4'],
    },
  },
  {
    id: 'velvet',
    label: 'Cinema Velvet',
    kind: 'gradient',
    dark: {
      base: '#070609',
      gradient: ['#1D1424', '#100C15', '#070609'],
    },
    light: {
      base: '#F7F5F9',
      gradient: ['#EFEAF6', '#F4F1F8', '#F7F5F9'],
    },
  },
  {
    id: 'ambient-fluid',
    label: 'Ambient Fluid',
    kind: 'ambient',
    dark: {
      base: '#0B0E11',
      gradient: ['#2E2119', '#192226', '#0B0E11'],
    },
    light: {
      base: '#F4F5F7',
      gradient: ['#EFE4D8', '#E2ECEE', '#F4F5F7'],
    },
  },
];

export const isAmbientBackground = (
  value: unknown,
): value is 'ambient-fluid' => value === 'ambient-fluid';

export const isValidAmbientFluidMode = (
  value: unknown,
): value is AmbientFluidMode =>
  value === 'off' || value === 'info' || value === 'all';

export const normalizeBaseBackgroundStyle = (
  backgroundStyle: BackgroundPresetId,
): BaseBackgroundPresetId =>
  isAmbientBackground(backgroundStyle) ? 'default' : backgroundStyle;

export const resolveLegacyAmbientFluidMode = (
  backgroundStyle: unknown,
  ambientFluidInfoOnly: unknown,
): AmbientFluidMode => {
  if (ambientFluidInfoOnly === true) {
    return 'info';
  }
  if (isAmbientBackground(backgroundStyle)) {
    return 'all';
  }
  return 'off';
};

export const resolveAmbientFluidMode = (
  ambientFluidMode: AmbientFluidMode | undefined,
  backgroundStyle: BackgroundPresetId | undefined,
): AmbientFluidMode =>
  isValidAmbientFluidMode(ambientFluidMode)
    ? ambientFluidMode
    : isAmbientBackground(backgroundStyle)
      ? 'all'
      : 'off';

export const resolveAppBackgroundStyle = (
  backgroundStyle: BackgroundPresetId,
  ambientFluidMode: AmbientFluidMode,
): BackgroundPresetId =>
  ambientFluidMode === 'all'
    ? 'ambient-fluid'
    : normalizeBaseBackgroundStyle(backgroundStyle);

export const isInfoAmbientFluidEnabled = (
  ambientFluidMode: AmbientFluidMode,
): boolean => ambientFluidMode === 'info' || ambientFluidMode === 'all';

export const isValidBackgroundPresetId = (
  value: unknown,
): value is BackgroundPresetId =>
  typeof value === 'string' &&
  THEME_BACKGROUND_PRESETS.some(preset => preset.id === value);

export const resolveThemeBackground = (
  id: BackgroundPresetId,
  scheme: ThemeScheme,
): {
  preset: BackgroundPreset;
  baseColor: HexColor;
  gradientColors: readonly [HexColor, HexColor, HexColor] | null;
} => {
  const preset =
    THEME_BACKGROUND_PRESETS.find(item => item.id === id) ??
    THEME_BACKGROUND_PRESETS[0];
  const variant = scheme === 'light' ? preset.light : preset.dark;
  return {
    preset,
    baseColor: variant.base,
    gradientColors: variant.gradient ?? null,
  };
};
