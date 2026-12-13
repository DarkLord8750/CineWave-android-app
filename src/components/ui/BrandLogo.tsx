import React from 'react';
import {Image, type ImageStyle, type StyleProp} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

const DESKTOP_DARK_LOGO = require('../../../assets/brand/cinewave-desktop-dark.png');
const DESKTOP_LIGHT_LOGO = require('../../../assets/brand/cinewave-desktop-light.png');
const SYMBOL_DARK_LOGO = require('../../../assets/brand/cinewave-symbol-dark.png');
const SYMBOL_LIGHT_LOGO = require('../../../assets/brand/cinewave-symbol-light.png');

const RATIOS = {
  desktopDark: 1634 / 320,
  desktopLight: 1661 / 342,
  symbolDark: 724 / 557,
  symbolLight: 450 / 354,
} as const;

export interface BrandLogoProps {
  variant?: 'horizontal' | 'symbol';
  /** Auto picks dark/light asset from the active theme background unless overridden. */
  tone?: 'auto' | 'dark' | 'light';
  /** Target height in dp/pt; width scales automatically to preserve exact aspect ratio. */
  height?: number;
  /** Convenience alias for square-ish symbol sizing (sets height). */
  size?: number;
  style?: StyleProp<ImageStyle>;
  testID?: string;
}

/**
 * Renders the approved monochrome CineWave brand mark with automatic dark/light
 * contrast selection and exact aspect-ratio preservation.
 */
const BrandLogo = ({
  variant = 'horizontal',
  tone = 'auto',
  height,
  size,
  style,
  testID,
}: BrandLogoProps) => {
  const colors = useM3Colors();
  const useLightSurfaceLogo =
    tone === 'light' ||
    (tone === 'auto' && isLightHex(colors?.background ?? '#000000'));

  const targetHeight = height ?? size ?? (variant === 'horizontal' ? 28 : 28);
  const source =
    variant === 'horizontal'
      ? useLightSurfaceLogo
        ? DESKTOP_LIGHT_LOGO
        : DESKTOP_DARK_LOGO
      : useLightSurfaceLogo
        ? SYMBOL_LIGHT_LOGO
        : SYMBOL_DARK_LOGO;

  const ratio =
    variant === 'horizontal'
      ? useLightSurfaceLogo
        ? RATIOS.desktopLight
        : RATIOS.desktopDark
      : useLightSurfaceLogo
        ? RATIOS.symbolLight
        : RATIOS.symbolDark;

  return (
    <Image
      testID={testID}
      source={source}
      resizeMode="contain"
      accessibilityLabel="CineWave"
      style={[
        {
          height: targetHeight,
          width: Math.round(targetHeight * ratio),
        },
        style,
      ]}
    />
  );
};

export default BrandLogo;
