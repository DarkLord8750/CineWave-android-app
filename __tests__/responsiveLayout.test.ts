import {
  getGridMetrics,
  getResponsiveCardScale,
  getResponsiveLayout,
  getTargetGridCardWidth,
  getWindowSizeClass,
  NAV_RAIL_MOBILE_WIDTH,
  NAV_RAIL_TV_WIDTH,
} from '../src/lib/layout/responsive';

describe('responsive layout utility', () => {
  test('classifies small phone dimensions as compact without rail', () => {
    const layout = getResponsiveLayout(320, 568, false);
    expect(layout.sizeClass).toBe('compact');
    expect(layout.isSmallPhone).toBe(true);
    expect(layout.isTablet).toBe(false);
    expect(layout.isRail).toBe(false);
    expect(layout.railWidth).toBe(0);
    expect(layout.contentWidth).toBe(320);
    expect(layout.horizontalPadding).toBe(14);
    expect(layout.cardScale).toBe(0.9);
  });

  test('classifies standard phone dimensions cleanly', () => {
    const layout = getResponsiveLayout(390, 844, false);
    expect(layout.sizeClass).toBe('compact');
    expect(layout.isSmallPhone).toBe(false);
    expect(layout.isTablet).toBe(false);
    expect(layout.isRail).toBe(false);
    expect(layout.horizontalPadding).toBe(18);
    expect(layout.heroHeight).toBe(422);
    expect(layout.backdropHeight).toBe(340);
    expect(layout.cardScale).toBe(1);
  });

  test('keeps phone landscape without rail and adapts height', () => {
    const layout = getResponsiveLayout(844, 390, false);
    expect(layout.sizeClass).toBe('expanded');
    expect(layout.isLandscape).toBe(true);
    expect(layout.isCompactHeight).toBe(true);
    expect(layout.isTablet).toBe(false);
    expect(layout.isRail).toBe(false);
    expect(layout.heroHeight).toBeLessThanOrEqual(340);
    expect(layout.backdropHeight).toBeLessThanOrEqual(300);
  });

  test('enables navigation rail and subtracts rail width on portrait tablet', () => {
    const layout = getResponsiveLayout(768, 1024, false);
    expect(layout.sizeClass).toBe('medium');
    expect(layout.isTablet).toBe(true);
    expect(layout.isRail).toBe(true);
    expect(layout.railWidth).toBe(NAV_RAIL_MOBILE_WIDTH);
    expect(layout.contentWidth).toBe(768 - NAV_RAIL_MOBILE_WIDTH);
    expect(layout.horizontalPadding).toBe(24);
    expect(layout.heroHeight).toBeGreaterThanOrEqual(410);
    expect(layout.cardScale).toBe(1.15);
  });

  test('scales up cleanly on expanded tablet landscape', () => {
    const layout = getResponsiveLayout(1366, 1024, false);
    expect(layout.sizeClass).toBe('expanded');
    expect(layout.isTablet).toBe(true);
    expect(layout.isRail).toBe(true);
    expect(layout.railWidth).toBe(NAV_RAIL_MOBILE_WIDTH);
    expect(layout.contentWidth).toBe(1366 - NAV_RAIL_MOBILE_WIDTH);
    expect(layout.horizontalPadding).toBe(28);
    expect(layout.cardScale).toBe(1.24);
  });

  test('preserves TV rail width and keeps hero/backdrop proportionate on 540dp and 1080dp TV', () => {
    const xhdpiTv = getResponsiveLayout(960, 540, true);
    expect(xhdpiTv.isTV).toBe(true);
    expect(xhdpiTv.isRail).toBe(true);
    expect(xhdpiTv.railWidth).toBe(NAV_RAIL_TV_WIDTH);
    expect(xhdpiTv.contentWidth).toBe(960 - NAV_RAIL_TV_WIDTH);
    expect(xhdpiTv.heroHeight).toBeGreaterThanOrEqual(270);
    expect(xhdpiTv.heroHeight).toBeLessThanOrEqual(300);
    expect(xhdpiTv.backdropHeight).toBeGreaterThanOrEqual(238);
    expect(xhdpiTv.backdropHeight).toBeLessThanOrEqual(260);

    const fullHdTv = getResponsiveLayout(1920, 1080, true);
    expect(fullHdTv.isTV).toBe(true);
    expect(fullHdTv.railWidth).toBe(NAV_RAIL_TV_WIDTH);
    expect(fullHdTv.contentWidth).toBe(1920 - NAV_RAIL_TV_WIDTH);
    expect(fullHdTv.horizontalPadding).toBeGreaterThanOrEqual(32);
    expect(fullHdTv.heroHeight).toBe(480);
    expect(fullHdTv.backdropHeight).toBe(420);
    expect(fullHdTv.cardScale).toBe(1.2);
  });

  test('computes grid columns cleanly across phone and tablet widths', () => {
    const smallPhone = getGridMetrics({
      availableWidth: 320 - 28,
      targetCardWidth: getTargetGridCardWidth(320 - 28, false, 'poster'),
      gap: 10,
      minColumns: 2,
    });
    expect(smallPhone.columns).toBe(2);
    expect(smallPhone.cardWidth).toBeGreaterThan(130);

    const standardPhone = getGridMetrics({
      availableWidth: 390 - 36,
      targetCardWidth: getTargetGridCardWidth(390 - 36, false, 'poster'),
      gap: 10,
      minColumns: 2,
    });
    expect(standardPhone.columns).toBe(3);

    const tablet = getGridMetrics({
      availableWidth: 1024 - 88 - 48,
      targetCardWidth: getTargetGridCardWidth(1024 - 88 - 48, false, 'poster'),
      gap: 12,
      minColumns: 3,
    });
    expect(tablet.columns).toBeGreaterThanOrEqual(4);
    expect(tablet.columns).toBeLessThanOrEqual(6);
    expect(tablet.cardWidth).toBeGreaterThanOrEqual(140);
  });

  test('exposes monotonic window size classes and card scales', () => {
    expect(getWindowSizeClass(320)).toBe('compact');
    expect(getWindowSizeClass(600)).toBe('medium');
    expect(getWindowSizeClass(840)).toBe('expanded');
    expect(getResponsiveCardScale(320, false)).toBe(0.9);
    expect(getResponsiveCardScale(390, false)).toBe(1);
    expect(getResponsiveCardScale(700, false)).toBe(1.15);
    expect(getResponsiveCardScale(960, false)).toBe(1.24);
  });
});
