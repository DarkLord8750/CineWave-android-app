import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {createContext, useContext, useEffect, useState} from 'react';
import {
  AccessibilityInfo,
  Platform,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';

const FallbackInsetsContext = createContext({top: 0, right: 0, bottom: 0, left: 0});
import {isTV} from '../../lib/tv';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

const useFallbackTVFocusBorderColor = (): string => '#FFFFFF';

let useOptionalTVFocusBorderColor: () => string = useFallbackTVFocusBorderColor;
try {
  const loadedFocusHook = require('../../lib/tv/useTVFocusBorderColor')
    .useTVFocusBorderColor as (() => string) | undefined;
  if (typeof loadedFocusHook === 'function') {
    useOptionalTVFocusBorderColor = loadedFocusHook;
  }
} catch {
  useOptionalTVFocusBorderColor = useFallbackTVFocusBorderColor;
}

type ThemeBlurState = {blurEnabled?: boolean; blurStrength?: number};
type ThemeStoreHook = <T>(
  selector: (state: ThemeBlurState | undefined) => T,
) => T;

const useFallbackThemeStore: ThemeStoreHook = selector => selector(undefined);

let useOptionalThemeStore: ThemeStoreHook = useFallbackThemeStore;
try {
  const loadedThemeStore = require('../../lib/zustand/themeStore').default as
    | ThemeStoreHook
    | undefined;
  if (typeof loadedThemeStore === 'function') {
    useOptionalThemeStore = loadedThemeStore;
  }
} catch {
  useOptionalThemeStore = useFallbackThemeStore;
}
import {TVFocusable} from '../tv';
import AppText from './Text';

type BlurViewComponent = React.ComponentType<{
  blurMethod?: string;
  intensity?: number;
  style?: StyleProp<ViewStyle>;
  tint?: 'dark' | 'light' | 'default';
}>;

type LinearGradientComponent = React.ComponentType<{
  colors: string[];
  end?: {x: number; y: number};
  start?: {x: number; y: number};
  style?: StyleProp<ViewStyle>;
}>;

let OptionalBlurView: BlurViewComponent | null = null;
try {
  const blurModule = require('expo-blur');
  OptionalBlurView = blurModule?.BlurView ?? blurModule?.default ?? null;
} catch {
  OptionalBlurView = null;
}

let OptionalLinearGradient: LinearGradientComponent | null = null;
try {
  const gradientModule = require('react-native-linear-gradient');
  OptionalLinearGradient = gradientModule?.default ?? gradientModule ?? null;
} catch {
  OptionalLinearGradient = null;
}

export const LIQUID_GLASS_BAR_BODY_HEIGHT = 56;

export function getLiquidGlassHeaderHeight(topInset: number): number {
  return (isTV ? 16 : topInset + 8) + LIQUID_GLASS_BAR_BODY_HEIGHT + 8;
}

export interface LiquidGlassTopBarProps {
  title: string;
  subtitle?: string;
  badge?: string | number;
  onBack?: () => void;
  backLabel?: string;
  backRef?: React.Ref<View>;
  onBackLayout?: () => void;
  nextFocusDown?: number | null;
  hasTVPreferredFocus?: boolean;
  rightAccessory?: React.ReactNode;
  maxWidth?: number;
  floating?: boolean;
  scrolled?: boolean;
  testID?: string;
}

const DARK_TOP_GLASS = [
  'rgba(24, 24, 28, 0.88)',
  'rgba(12, 12, 14, 0.84)',
];
const LIGHT_TOP_GLASS = [
  'rgba(255, 255, 255, 0.90)',
  'rgba(245, 245, 247, 0.84)',
];

const LiquidGlassTopBar = ({
  title,
  subtitle,
  badge,
  onBack,
  backLabel = 'Go back',
  backRef,
  onBackLayout,
  nextFocusDown,
  hasTVPreferredFocus,
  rightAccessory,
  maxWidth,
  floating = true,
  scrolled = true,
  testID,
}: LiquidGlassTopBarProps) => {
  const colors = useM3Colors();
  const insets =
    useContext(SafeAreaInsetsContext ?? FallbackInsetsContext) ?? {
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    };
  const focusBorderColor = useOptionalTVFocusBorderColor();
  const blurEnabled = useOptionalThemeStore(
    state => state?.blurEnabled ?? true,
  );
  const blurStrength = useOptionalThemeStore(
    state => state?.blurStrength ?? 72,
  );
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    let active = true;
    AccessibilityInfo?.isReduceTransparencyEnabled?.()
      .then(enabled => {
        if (active) setReduceTransparency(Boolean(enabled));
      })
      .catch(() => {});
    const sub = AccessibilityInfo?.addEventListener?.(
      'reduceTransparencyChanged',
      enabled => setReduceTransparency(Boolean(enabled)),
    );
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  const isLight = isLightHex(colors?.background ?? '#000000');
  const useBlur =
    !isTV &&
    Boolean(OptionalBlurView) &&
    blurEnabled &&
    blurStrength > 0 &&
    !reduceTransparency;

  const topPad = isTV ? 16 : (insets?.top ?? 0) + 8;
  const horizontalPad = isTV ? 28 : 16;

  const surfaceColor = useBlur
    ? isLight
      ? 'rgba(250, 250, 252, 0.78)'
      : 'rgba(20, 20, 22, 0.78)'
    : (colors?.surfaceContainerHigh ?? '#1C1C1E');

  const borderColor = isLight
    ? 'rgba(0, 0, 0, 0.10)'
    : 'rgba(255, 255, 255, 0.14)';

  const backButtonBg = isLight
    ? 'rgba(0, 0, 0, 0.06)'
    : 'rgba(255, 255, 255, 0.10)';
  const onSurfaceColor = colors?.onSurface ?? '#F5F5F7';
  const onSurfaceVariantColor = colors?.onSurfaceVariant ?? '#98989F';
  const secondaryContainerColor = colors?.secondaryContainer ?? '#242428';
  const onSecondaryContainerColor = colors?.onSecondaryContainer ?? '#F5F5F7';
  const badgeBorderColor = colors?.outlineVariant ?? borderColor;

  const renderBackButton = () => {
    if (!onBack) return null;

    if (isTV) {
      return (
        <TVFocusable
          ref={backRef}
          onLayout={onBackLayout}
          nextFocusDown={nextFocusDown}
          hasTVPreferredFocus={hasTVPreferredFocus ?? isTV}
          accessibilityLabel={backLabel}
          accessibilityRole="button"
          onPress={onBack}
          borderRadius={22}
          focusBorderColor={focusBorderColor}
          style={{
            width: 44,
            height: 44,
            borderRadius: 22,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: backButtonBg,
            borderWidth: 1,
            borderColor,
          }}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={onSurfaceColor}
          />
        </TVFocusable>
      );
    }

    return (
      <Pressable
        ref={backRef as React.Ref<View>}
        onLayout={onBackLayout}
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        hitSlop={4}
        onPress={onBack}>
        {({pressed}) => (
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              borderCurve: 'continuous',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: pressed ? secondaryContainerColor : backButtonBg,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor,
              transform: [{scale: pressed ? 0.94 : 1}],
            }}>
            <MaterialCommunityIcons
              name={Platform.OS === 'ios' ? 'chevron-left' : 'arrow-left'}
              size={Platform.OS === 'ios' ? 26 : 21}
              color={onSurfaceColor}
            />
          </View>
        )}
      </Pressable>
    );
  };

  return (
    <View
      testID={testID}
      pointerEvents="box-none"
      style={[
        floating
          ? {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              zIndex: 30,
            }
          : null,
        {
          paddingTop: topPad,
          paddingBottom: 8,
          paddingHorizontal: horizontalPad,
        },
      ]}>
      <View
        style={{
          width: '100%',
          maxWidth,
          alignSelf: maxWidth ? 'center' : undefined,
          minHeight: LIQUID_GLASS_BAR_BODY_HEIGHT,
          borderRadius: 24,
          overflow: 'hidden',
          backgroundColor: surfaceColor,
          borderWidth: scrolled ? 1 : StyleSheet.hairlineWidth,
          borderColor,
          shadowColor: '#000000',
          shadowOpacity: isLight ? 0.08 : 0.34,
          shadowRadius: 16,
          shadowOffset: {width: 0, height: 8},
          elevation: floating ? 6 : 2,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 10,
          paddingVertical: 6,
          gap: 10,
        }}>
        {useBlur && OptionalBlurView ? (
          <OptionalBlurView
            tint={isLight ? 'light' : 'dark'}
            intensity={Math.max(24, Math.min(90, blurStrength))}
            blurMethod={
              Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined
            }
            style={StyleSheet.absoluteFill}
          />
        ) : null}
        {OptionalLinearGradient ? (
          <OptionalLinearGradient
            colors={isLight ? LIGHT_TOP_GLASS : DARK_TOP_GLASS}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 1}}
            style={[StyleSheet.absoluteFill, {opacity: useBlur ? 0.65 : 0.92}]}
          />
        ) : null}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 16,
            right: 16,
            height: StyleSheet.hairlineWidth,
            backgroundColor: isLight
              ? 'rgba(255, 255, 255, 0.7)'
              : 'rgba(255, 255, 255, 0.24)',
          }}
        />

        {renderBackButton()}

        <View style={{flex: 1, minWidth: 0, paddingHorizontal: onBack ? 2 : 6}}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <AppText
              role="titleLargeEmphasized"
              numberOfLines={1}
              style={{
                color: onSurfaceColor,
                flexShrink: 1,
                fontSize: isTV ? 22 : 19,
                lineHeight: isTV ? 28 : 24,
                letterSpacing: -0.35,
              }}>
              {title}
            </AppText>
            {badge !== undefined && badge !== '' ? (
              <View
                style={{
                  backgroundColor: secondaryContainerColor,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 2,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: badgeBorderColor,
                }}>
                <AppText
                  role="labelSmall"
                  style={{color: onSecondaryContainerColor, fontWeight: '700'}}>
                  {String(badge)}
                </AppText>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <AppText
              role="bodySmall"
              numberOfLines={1}
              style={{
                color: onSurfaceVariantColor,
                marginTop: 1,
                fontSize: 12,
                lineHeight: 15,
              }}>
              {subtitle}
            </AppText>
          ) : null}
        </View>

        {rightAccessory ? (
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
            {rightAccessory}
          </View>
        ) : null}
      </View>
    </View>
  );
};

export default LiquidGlassTopBar;
