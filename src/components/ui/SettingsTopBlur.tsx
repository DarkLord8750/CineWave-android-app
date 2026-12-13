import React, {createContext, useCallback, useContext, useState} from 'react';
import {
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import {isTV} from '../../lib/tv';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

type ThemeStoreHook = <T>(
  selector: (state: {blurEnabled?: boolean; blurStrength?: number} | undefined) => T,
) => T;

let optionalThemeStore: ThemeStoreHook | null = null;
try {
  optionalThemeStore = require('../../lib/zustand/themeStore').default ?? null;
} catch {
  optionalThemeStore = null;
}

const FallbackInsetsContext = createContext({top: 0, right: 0, bottom: 0, left: 0});
export interface SettingsTopBlurState {
  topInset: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  blurElement: React.ReactNode;
}

type BlurViewComponent = React.ComponentType<{
  blurMethod?: string;
  intensity?: number;
  style?: any;
  tint?: 'dark' | 'light' | 'default';
}>;

let OptionalBlurView: BlurViewComponent | null = null;
try {
  const blurModule = require('expo-blur');
  OptionalBlurView = blurModule?.BlurView ?? blurModule?.default ?? null;
} catch {
  OptionalBlurView = null;
}

export function useSettingsTopBlur(
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void,
): SettingsTopBlurState {
  const insets = useContext(SafeAreaInsetsContext ?? FallbackInsetsContext);
  const colors = useM3Colors();
  const blurEnabled = optionalThemeStore
    ? optionalThemeStore(state => state?.blurEnabled ?? true)
    : true;
  const blurStrength = optionalThemeStore
    ? optionalThemeStore(state => state?.blurStrength ?? 72)
    : 72;
  const [scrolled, setScrolled] = useState(false);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent?.contentOffset?.y ?? 0;
      const nextScrolled = offsetY > 6;
      setScrolled(prev => (prev === nextScrolled ? prev : nextScrolled));
      onScroll?.(event);
    },
    [onScroll],
  );

  const safeTop = isTV ? 0 : (insets?.top ?? 0);
  if (safeTop <= 0 || !scrolled || isTV) {
    return {
      topInset: 0,
      onScroll: handleScroll,
      blurElement: null,
    };
  }

  const isLight = isLightHex(colors?.background ?? '#05070D');
  const blurElement = (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: safeTop + 14,
        overflow: 'hidden',
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: isLight
          ? 'rgba(15, 23, 42, 0.12)'
          : 'rgba(255, 255, 255, 0.14)',
      }}>
      {OptionalBlurView && blurEnabled && blurStrength > 0 ? (
        <OptionalBlurView
          tint={isLight ? 'light' : 'dark'}
          intensity={Math.max(24, Math.min(82, blurStrength))}
          blurMethod="dimezisBlurViewSdk31Plus"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isLight
              ? 'rgba(246, 248, 252, 0.72)'
              : 'rgba(7, 11, 20, 0.68)',
          },
        ]}
      />
    </View>
  );

  return {
    topInset: 0,
    onScroll: handleScroll,
    blurElement,
  };
}
