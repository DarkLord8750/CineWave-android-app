import {useWindowDimensions} from 'react-native';
import {isTV as defaultIsTV} from '../tv/constants';

export type WindowSizeClass = 'compact' | 'medium' | 'expanded';

export interface ResponsiveLayout {
  width: number;
  height: number;
  sizeClass: WindowSizeClass;
  isSmallPhone: boolean;
  isTablet: boolean;
  isLandscape: boolean;
  isCompactHeight: boolean;
  isRail: boolean;
  railWidth: number;
  contentWidth: number;
  horizontalPadding: number;
  sectionSpacing: number;
  readableMaxWidth: number;
  detailMaxWidth: number;
  heroHeight: number;
  backdropHeight: number;
  cardScale: number;
  tvContentMaxWidth: number;
  tvOverscanHorizontal: number;
  isTV: boolean;
}

export interface GridMetricsOptions {
  availableWidth: number;
  targetCardWidth: number;
  gap?: number;
  minColumns?: number;
  maxColumns?: number;
}

export interface GridMetrics {
  columns: number;
  cardWidth: number;
  gap: number;
}

export const NAV_RAIL_MOBILE_WIDTH = 96;
export const NAV_RAIL_TV_WIDTH = 96;

export const getWindowSizeClass = (width: number): WindowSizeClass => {
  if (width >= 840) {
    return 'expanded';
  }
  if (width >= 600) {
    return 'medium';
  }
  return 'compact';
};

export const getResponsiveLayout = (
  width: number,
  height: number,
  isTV = defaultIsTV,
): ResponsiveLayout => {
  const safeWidth = Math.max(0, Math.round(width || 0));
  const safeHeight = Math.max(0, Math.round(height || 0));
  const minDimension = Math.min(safeWidth, safeHeight);
  const sizeClass = getWindowSizeClass(safeWidth);
  const isSmallPhone = safeWidth > 0 && safeWidth < 360;
  const isTablet = minDimension >= 600;
  const isLandscape = safeWidth > safeHeight;
  const isCompactHeight = safeHeight > 0 && safeHeight < 480;
  // Tablets use the unified bottom navbar (Apple TV / iPadOS-inspired dock); only TV uses a side rail.
  const isRail = Boolean(isTV);
  const railWidth = isRail ? NAV_RAIL_TV_WIDTH : 0;
  const contentWidth = Math.max(0, safeWidth - railWidth);

  const horizontalPadding = isTV
    ? Math.max(32, Math.min(48, Math.round(contentWidth * 0.035)))
    : sizeClass === 'expanded'
      ? 28
      : sizeClass === 'medium'
        ? 24
        : isSmallPhone
          ? 14
          : 18;

  const sectionSpacing = isTV ? 28 : isTablet ? 28 : isSmallPhone ? 24 : 28;

  const heroHeight = isTV
    ? Math.min(480, Math.max(270, Math.round(safeHeight * 0.52)))
    : isCompactHeight
      ? Math.min(340, Math.max(250, Math.round(safeHeight * 0.72)))
      : isTablet
        ? Math.min(620, Math.max(460, Math.round(safeHeight * 0.56)))
        : isSmallPhone
          ? Math.min(470, Math.max(380, Math.round(safeHeight * 0.60)))
          : Math.min(580, Math.max(460, Math.round(safeHeight * 0.62)));

  const backdropHeight = isTV
    ? Math.min(420, Math.max(240, Math.round(safeHeight * 0.44)))
    : isCompactHeight
      ? Math.min(300, Math.max(220, Math.round(safeHeight * 0.62)))
      : isTablet
        ? Math.min(500, Math.max(380, Math.round(safeHeight * 0.46)))
        : isSmallPhone
          ? 320
          : 370;

  const cardScale = isTV
    ? 1.2
    : isTablet && sizeClass === 'expanded'
      ? 1.24
      : isTablet
        ? 1.15
        : isSmallPhone
          ? 0.9
          : 1;

  return {
    width: safeWidth,
    height: safeHeight,
    sizeClass,
    isSmallPhone,
    isTablet,
    isLandscape,
    isCompactHeight,
    isRail,
    railWidth,
    contentWidth,
    horizontalPadding,
    sectionSpacing,
    readableMaxWidth: 760,
    detailMaxWidth: 1040,
    heroHeight,
    backdropHeight,
    cardScale,
    tvContentMaxWidth: 1120,
    tvOverscanHorizontal: 36,
    isTV: Boolean(isTV),
  };
};

export const getResponsiveCardScale = (
  contentWidth?: number,
  isTV = defaultIsTV,
): number => {
  if (isTV) {
    return 1.2;
  }
  if (!contentWidth || contentWidth <= 0) {
    return 1;
  }
  if (contentWidth >= 900) {
    return 1.24;
  }
  if (contentWidth >= 560) {
    return 1.15;
  }
  if (contentWidth < 360) {
    return 0.9;
  }
  return 1;
};

export const getTargetGridCardWidth = (
  availableWidth: number,
  isTV = defaultIsTV,
  variant: 'poster' | 'wide' = 'poster',
): number => {
  if (isTV) {
    return variant === 'wide' ? 240 : 164;
  }
  if (availableWidth >= 900) {
    return variant === 'wide' ? 248 : 156;
  }
  if (availableWidth >= 600) {
    return variant === 'wide' ? 228 : 142;
  }
  if (availableWidth < 360) {
    return variant === 'wide' ? 160 : 104;
  }
  return variant === 'wide' ? 186 : 114;
};

export const getGridMetrics = ({
  availableWidth,
  targetCardWidth,
  gap = 10,
  minColumns = 2,
  maxColumns = 8,
}: GridMetricsOptions): GridMetrics => {
  const safeAvailable = Math.max(0, availableWidth);
  const safeTarget = Math.max(72, targetCardWidth);
  const rawColumns = Math.floor((safeAvailable + gap) / (safeTarget + gap));
  const columns = Math.max(minColumns, Math.min(maxColumns, rawColumns || minColumns));
  const totalGap = gap * Math.max(0, columns - 1);
  const cardWidth = Math.max(64, (safeAvailable - totalGap) / columns);
  return {
    columns,
    cardWidth,
    gap,
  };
};

export const useResponsiveLayout = (isTVOverride?: boolean): ResponsiveLayout => {
  const {width, height} = useWindowDimensions();
  const isTV = isTVOverride ?? Boolean(defaultIsTV);
  return getResponsiveLayout(width, height, isTV);
};
