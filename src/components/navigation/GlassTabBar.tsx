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
  'rgba(12, 12, 15, 0.92)',
  'rgba(6, 6, 8, 0.98)',
];
const LIGHT_GLASS_GRADIENT_COLORS = [
  'rgba(250, 250, 253, 0.94)',
  'rgba(242, 242, 246, 0.98)',
];

const GlassTabBarBackdrop = React.memo(function GlassTabBarBackdropComponent({
  blurActive,
  blurTarget,
  isLight,
  blurStrength,
}: {
  blurActive: boolean;
  blurTarget?: View;
  isLight: boolean;
  blurStrength: number;
}) {
  const blurTargetRef = useMemo(
    () => (blurTarget ? {current: blurTarget} : undefined),
    [blurTarget],
  );

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {blurActive && (Platform.OS === 'ios' || blurTarget) && (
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
          isLight ? LIGHT_GLASS_GRADIENT_COLORS : DARK_GLASS_GRADIENT_COLORS
        }
        style={StyleSheet.absoluteFill}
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
  const dockBottomPadding = Math.max(insets.bottom, 6);
  const dockMaxWidth = windowWidth >= 600 ? 640 : undefined;
  const tabWidth =
    barWidth > 0
      ? Math.max(0, barWidth - GLASS_BAR_PADDING * 2) /
        Math.max(1, items.length)
      : 0;

  return (
    <Animated.View
      pointerEvents={hidden ? 'none' : 'box-none'}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
      style={[
        styles.overlay,
        {
          paddingBottom: 0,
          paddingLeft: 0,
          paddingRight: 0,
        },
        subpageStyle,
      ]}>
      <View
        style={[
          styles.dockShell,
          isLight && styles.lightDockShell,
          {
            paddingBottom: dockBottomPadding,
            backgroundColor: reduceTransparency
              ? isLight
                ? '#F2F2F7'
                : '#09090B'
              : useBlur && (Platform.OS === 'ios' || blurTarget)
                ? 'transparent'
                : isLight
                  ? 'rgba(248, 248, 250, 0.96)'
                  : 'rgba(9, 9, 11, 0.94)',
          },
        ]}>
        <GlassTabBarBackdrop
          blurStrength={blurStrength}
          blurActive={useBlur && blurActive}
          blurTarget={blurTarget}
          isLight={isLight}
        />
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: StyleSheet.hairlineWidth,
            backgroundColor: isLight
              ? 'rgba(0, 0, 0, 0.12)'
              : 'rgba(255, 255, 255, 0.16)',
          }}
        />
        <GestureDetector gesture={gesture}>
          <View
            onLayout={onBarLayout}
            style={[
              styles.glassBar,
              {
                alignSelf: 'center',
                height: pillHeight,
                maxWidth: dockMaxWidth,
                paddingHorizontal: GLASS_BAR_PADDING,
                width: '100%',
              },
            ]}>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.glassSelection,
                isLight && styles.lightGlassSelection,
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
                            'rgba(255, 255, 255, 0.34)',
                            'rgba(210, 212, 218, 0.16)',
                            'rgba(255, 255, 255, 0.60)',
                          ]
                        : [
                            'rgba(255, 255, 255, 0.24)',
                            'rgba(255, 255, 255, 0.08)',
                            'rgba(255, 255, 255, 0.02)',
                            'rgba(255, 255, 255, 0.14)',
                          ]
                    }
                    locations={[0, 0.34, 0.7, 1]}
                    start={{x: 0.15, y: 0}}
                    end={{x: 0.85, y: 1}}
                    style={[StyleSheet.absoluteFill, {borderRadius: selectionRadius}]}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      top: 1,
                      left: 10,
                      right: 10,
                      height: 1.5,
                      borderRadius: 999,
                      backgroundColor: isLight
                        ? 'rgba(255, 255, 255, 0.95)'
                        : 'rgba(255, 255, 255, 0.56)',
                    }}
                  />
                  <View
                    style={{
                      position: 'absolute',
                      bottom: 1.5,
                      left: 14,
                      right: 14,
                      height: 1,
                      borderRadius: 999,
                      backgroundColor: isLight
                        ? 'rgba(255, 255, 255, 0.55)'
                        : 'rgba(255, 255, 255, 0.22)',
                    }}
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
    shadowColor: '#000',
    shadowOffset: {width: 0, height: -4},
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 12,
  },
  lightDockShell: {
    shadowOpacity: 0.08,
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
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.34)',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.42,
    shadowRadius: 8,
    elevation: 4,
  },
  lightGlassSelection: {
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
    borderColor: 'rgba(255, 255, 255, 0.86)',
    shadowOpacity: 0.14,
  },
  glassSelectionHighlight: {
    borderWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.45)',
  },
  lightGlassSelectionHighlight: {
    backgroundColor: 'rgba(255, 255, 255, 0.30)',
    borderColor: 'rgba(20, 20, 24, 0.10)',
  },
});
