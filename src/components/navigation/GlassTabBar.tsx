import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BlurView} from 'expo-blur';
import LinearGradient from 'react-native-linear-gradient';
import {GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import {
  AccessibilityInfo,
  I18nManager,
  Keyboard,
  type LayoutChangeEvent,
  Platform,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  GLASS_BAR_HEIGHT_COMPACT,
  GLASS_BAR_HEIGHT_WITH_LABELS,
  GLASS_BAR_PADDING,
} from './FloatingTabBarInsetContext';
import {GlassTabBarItem, type GlassTabItem} from './GlassTabBarItem';
import {useGlassTabBarGesture} from './useGlassTabBarGesture';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';
import {useAmbientBackdrop} from '../../theme/ThemeBackdropContext';
import useThemeStore from '../../lib/zustand/themeStore';

export type {GlassTabItem};

interface GlassTabBarProps {
  items: GlassTabItem[];
  selectedIndex: number;
  showLabels: boolean;
  hideOnKeyboard?: boolean;
  hidden?: boolean;
  blurTarget?: View;
  onSelect: (index: number, options?: {skipHaptic?: boolean}) => boolean;
}

const SUBPAGE_TRANSITION_MS = 200;
const DARK_GLASS_GRADIENT_COLORS = [
  'rgba(22, 22, 26, 0.72)',
  'rgba(10, 10, 12, 0.84)',
];
const LIGHT_GLASS_GRADIENT_COLORS = [
  'rgba(255, 255, 255, 0.72)',
  'rgba(242, 244, 248, 0.62)',
];
const DARK_GLASS_SHEEN_COLORS = [
  'rgba(255, 255, 255, 0.08)',
  'rgba(255, 255, 255, 0.01)',
  'rgba(255, 255, 255, 0.05)',
];
const LIGHT_GLASS_SHEEN_COLORS = [
  'rgba(255, 255, 255, 0.42)',
  'rgba(255, 255, 255, 0.06)',
  'rgba(255, 255, 255, 0.24)',
];

const GlassTabBarBackdrop = React.memo(function GlassTabBarBackdropComponent({
  blurActive,
  blurTarget,
  isLight,
  blurStrength,
  gradientColors,
}: {
  blurActive: boolean;
  blurTarget?: View;
  isLight: boolean;
  blurStrength: number;
  gradientColors?: readonly [string, string];
}) {
  const blurTargetRef = useMemo(
    () => (blurTarget ? {current: blurTarget} : undefined),
    [blurTarget],
  );

  const canBlur = Platform.OS === 'ios' || Platform.OS === 'web' || Boolean(blurTarget);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {blurActive && canBlur && (
        <BlurView
          style={StyleSheet.absoluteFill}
          tint={isLight ? 'systemChromeMaterialLight' : 'systemChromeMaterialDark'}
          intensity={Math.max(1, blurStrength)}
          blurReductionFactor={3.5}
          blurMethod={blurTarget ? 'dimezisBlurView' : undefined}
          blurTarget={blurTargetRef}
        />
      )}
      <LinearGradient
        colors={
          gradientColors
            ? [...gradientColors]
            : isLight
              ? LIGHT_GLASS_GRADIENT_COLORS
              : DARK_GLASS_GRADIENT_COLORS
        }
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={isLight ? LIGHT_GLASS_SHEEN_COLORS : DARK_GLASS_SHEEN_COLORS}
        locations={[0, 0.5, 1]}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={
          isLight
            ? ['rgba(255, 255, 255, 0.90)', 'rgba(255, 255, 255, 0)']
            : ['rgba(255, 255, 255, 0.26)', 'rgba(255, 255, 255, 0)']
        }
        start={{x: 0.5, y: 0}}
        end={{x: 0.5, y: 1}}
        style={styles.topRimSheen}
      />
      <LinearGradient
        colors={
          isLight
            ? ['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0.44)']
            : ['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 0.10)']
        }
        start={{x: 0.5, y: 0}}
        end={{x: 0.5, y: 1}}
        style={styles.bottomRimSheen}
      />
      <View
        pointerEvents="none"
        style={[
          styles.causticRing,
          isLight && styles.lightCausticRing,
        ]}
      />
    </View>
  );
});

export const GlassTabBar = React.memo(function GlassTabBarComponent({
  items,
  selectedIndex,
  showLabels,
  hideOnKeyboard = false,
  hidden = false,
  blurTarget,
  onSelect,
}: GlassTabBarProps) {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const blurSetting = useThemeStore(state => state.blurEnabled);
  const blurStrength = useThemeStore(state => state.blurStrength);
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo?.isReduceTransparencyEnabled?.()
      .then(enabled => {
        if (mounted) {
          setReduceTransparency(Boolean(enabled));
        }
      })
      .catch(() => {});
    const sub = AccessibilityInfo?.addEventListener?.(
      'reduceTransparencyChanged',
      enabled => {
        setReduceTransparency(Boolean(enabled));
      },
    );
    return () => {
      mounted = false;
      sub?.remove?.();
    };
  }, []);

  // Blur is opt-in, disabled in light mode, and bypassed when OS Reduce Transparency is enabled.
  const useBlur =
    blurSetting && !isLight && blurStrength > 0 && !reduceTransparency;

  const ambientBackdrop = useAmbientBackdrop();
  const backdropGradientColors = useMemo<readonly [string, string] | undefined>(
    () =>
      ambientBackdrop
        ? [ambientBackdrop.glassSurface, ambientBackdrop.glassSurfaceBottom]
        : undefined,
    [ambientBackdrop],
  );

  const insets = useSafeAreaInsets();
  const {width: windowWidth} = useWindowDimensions();
  const reducedMotion = Boolean(useReducedMotion());
  const rtl = I18nManager.isRTL;
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const [blurActive, setBlurActive] = useState(!hidden);
  const hiddenRef = useRef(hidden);

  useEffect(() => {
    hiddenRef.current = hidden;
  }, [hidden]);

  useEffect(() => {
    if (!hideOnKeyboard) {
      setKeyboardVisible(false);
      return;
    }
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [hideOnKeyboard]);

  const hideProgress = useSharedValue(hidden ? 1 : 0);
  const windowWidthShared = useSharedValue(windowWidth);

  useEffect(() => {
    windowWidthShared.set(windowWidth);
  }, [windowWidth, windowWidthShared]);

  const handleHideFinished = useCallback(() => {
    if (hiddenRef.current) {
      setBlurActive(false);
    }
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      hideProgress.set(hidden ? 1 : 0);
      setBlurActive(!hidden);
      return;
    }
    if (!hidden) {
      setBlurActive(true);
    }
    hideProgress.set(
      withTiming(
        hidden ? 1 : 0,
        {
          duration: SUBPAGE_TRANSITION_MS,
          easing: Easing.inOut(Easing.cubic),
        },
        finished => {
          'worklet';
          if (finished && hidden) {
            runOnJS(handleHideFinished)();
          }
        },
      ),
    );
  }, [handleHideFinished, hidden, hideProgress, reducedMotion]);

  const subpageStyle = useAnimatedStyle(() => {
    const progress = hideProgress.get();
    const direction = rtl ? 1 : -1;
    const offset = progress * windowWidthShared.get() * direction;
    return {
      opacity: 1 - progress,
      transform: [{translateX: offset === 0 ? 0 : offset}],
    };
  });

  const {barWidth, position, gesture, lens, pressHighlight, handleBarLayout} =
    useGlassTabBarGesture({
      itemCount: items.length,
      selectedIndex,
      reducedMotion,
      rtl,
      hidden,
      onSelect,
    });

  const onBarLayout = useCallback(
    (event: LayoutChangeEvent) => {
      handleBarLayout(event.nativeEvent.layout.width);
    },
    [handleBarLayout],
  );

  if (hideOnKeyboard && keyboardVisible) {
    return null;
  }

  const pillHeight = showLabels
    ? GLASS_BAR_HEIGHT_WITH_LABELS
    : GLASS_BAR_HEIGHT_COMPACT;
  const selectionRadius = 999;
  const compactText = items.length >= 5 || windowWidth < 360;
  const sideMargin = windowWidth < 360 ? 14 : 20;
  const dockBottomPadding = Math.max(insets.bottom, 12);
  const dockMaxWidth = windowWidth >= 600 ? 430 : 388;
  const tabWidth =
    barWidth > 0
      ? Math.max(0, barWidth - GLASS_BAR_PADDING * 2) /
        Math.max(1, items.length)
      : 0;

  const webGlassBackdrop =
    Platform.OS === 'web' && useBlur
      ? ({
          backdropFilter: `blur(${Math.max(14, Math.round(blurStrength * 0.24))}px) saturate(210%) brightness(1.08)`,
          WebkitBackdropFilter: `blur(${Math.max(14, Math.round(blurStrength * 0.24))}px) saturate(210%) brightness(1.08)`,
        } as object)
      : undefined;

  const glassBackground = reduceTransparency
    ? isLight
      ? '#F2F2F7'
      : '#111114'
    : useBlur && (Platform.OS === 'ios' || Platform.OS === 'web' || blurTarget)
      ? 'transparent'
      : isLight
        ? 'rgba(248, 250, 255, 0.72)'
        : 'rgba(18, 22, 28, 0.52)';

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[
        styles.overlay,
        {
          paddingBottom: dockBottomPadding,
          paddingLeft: sideMargin,
          paddingRight: sideMargin,
        },
        subpageStyle,
      ]}>
      <View
        style={[
          styles.dockShell,
          isLight && styles.lightDockShell,
          ambientBackdrop && {borderColor: ambientBackdrop.glassBorder},
          webGlassBackdrop,
          {
            alignSelf: 'center',
            borderRadius: 999,
            maxWidth: dockMaxWidth,
            width: '100%',
            backgroundColor: glassBackground,
          },
        ]}>
        <GlassTabBarBackdrop
          blurStrength={blurStrength}
          blurActive={useBlur && blurActive}
          blurTarget={blurTarget}
          isLight={isLight}
          gradientColors={backdropGradientColors}
        />
        <GestureDetector gesture={gesture}>
          <View
            onLayout={onBarLayout}
            style={[
              styles.glassBar,
              {
                alignSelf: 'center',
                height: pillHeight,
                paddingHorizontal: GLASS_BAR_PADDING,
                width: '100%',
              },
            ]}>

            <Animated.View
              pointerEvents="none"
              style={[
                styles.glassSelection,
                isLight && styles.lightGlassSelection,
                ambientBackdrop && {
                  backgroundColor: ambientBackdrop.glassSelection,
                  borderColor: ambientBackdrop.glassSelectionBorder,
                },
                {width: tabWidth, borderRadius: selectionRadius},
                lens,
              ]}>
              {!reduceTransparency && (
                <>
                  <LinearGradient
                    colors={
                      isLight
                        ? [
                            'rgba(255, 255, 255, 0.88)',
                            'rgba(255, 255, 255, 0.44)',
                            'rgba(220, 224, 232, 0.24)',
                            'rgba(255, 255, 255, 0.62)',
                          ]
                        : [
                            'rgba(255, 255, 255, 0.16)',
                            'rgba(255, 255, 255, 0.08)',
                            'rgba(255, 255, 255, 0.04)',
                            'rgba(255, 255, 255, 0.10)',
                          ]
                    }
                    locations={[0, 0.34, 0.68, 1]}
                    start={{x: 0.2, y: 0}}
                    end={{x: 0.8, y: 1}}
                    style={[StyleSheet.absoluteFill, {borderRadius: selectionRadius}]}
                  />
                  <LinearGradient
                    colors={
                      isLight
                        ? ['rgba(255, 255, 255, 0.92)', 'rgba(255, 255, 255, 0)']
                        : ['rgba(255, 255, 255, 0.30)', 'rgba(255, 255, 255, 0)']
                    }
                    start={{x: 0.5, y: 0}}
                    end={{x: 0.5, y: 1}}
                    style={styles.selectionTopGlow}
                  />
                  <View
                    pointerEvents="none"
                    style={[
                      styles.selectionCausticRing,
                      isLight && styles.lightCausticRing,
                    ]}
                  />
                </>
              )}
              <Animated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  styles.glassSelectionHighlight,
                  isLight && styles.lightGlassSelectionHighlight,
                  {borderRadius: selectionRadius},
                  pressHighlight,
                ]}
              />
            </Animated.View>
            {items.map((item, index) => (
              <GlassTabBarItem
                key={item.key}
                item={item}
                index={index}
                isFocused={index === selectedIndex}
                showLabels={showLabels}
                compactText={compactText}
                position={position}
                onSelect={onSelect}
              />
            ))}
          </View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'transparent',
    zIndex: 20,
  },
  dockShell: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderTopColor: 'rgba(255, 255, 255, 0.26)',
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.45,
    shadowRadius: 24,
    elevation: 18,
  },
  lightDockShell: {
    borderColor: 'rgba(255, 255, 255, 0.68)',
    borderTopColor: 'rgba(255, 255, 255, 0.92)',
    borderBottomColor: 'rgba(20, 20, 24, 0.14)',
    shadowOpacity: 0.14,
  },
  causticRing: {
    position: 'absolute',
    top: 1,
    right: 1,
    bottom: 1,
    left: 1,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  lightCausticRing: {
    borderColor: 'rgba(255, 255, 255, 0.36)',
  },
  selectionCausticRing: {
    position: 'absolute',
    top: 1,
    right: 1,
    bottom: 1,
    left: 1,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  topRimSheen: {
    position: 'absolute',
    top: 0,
    left: 22,
    right: 22,
    height: 1,
  },
  bottomRimSheen: {
    position: 'absolute',
    bottom: 0,
    left: 26,
    right: 26,
    height: StyleSheet.hairlineWidth,
  },
  selectionTopGlow: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
  },
  glassBar: {
    alignItems: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  glassSelection: {
    position: 'absolute',
    top: 5,
    bottom: 5,
    start: GLASS_BAR_PADDING,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderTopColor: 'rgba(255, 255, 255, 0.34)',
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  lightGlassSelection: {
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    borderColor: 'rgba(255, 255, 255, 0.85)',
    borderTopColor: 'rgba(255, 255, 255, 1)',
    borderBottomColor: 'rgba(20, 20, 24, 0.10)',
    shadowOpacity: 0.12,
  },
  glassSelectionHighlight: {
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(255, 255, 255, 0.32)',
  },
  lightGlassSelectionHighlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.30)',
    borderColor: 'rgba(20, 20, 24, 0.10)',
  },
});
