import React, {useCallback, useContext, useState} from 'react';
import {
  StyleSheet,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  View,
} from 'react-native';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {isLightHex} from '../../theme/seeds';

export interface SettingsTopBlurState {
  topInset: number;
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void;
  blurElement: React.ReactNode;
}

export function useSettingsTopBlur(
  onScroll?: (event: NativeSyntheticEvent<NativeScrollEvent>) => void,
): SettingsTopBlurState {
  const insets = useContext(SafeAreaInsetsContext);
  const colors = useM3Colors();
  const [scrolled, setScrolled] = useState(false);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetY = event.nativeEvent?.contentOffset?.y ?? 0;
      const next = offsetY > 6;
      setScrolled(prev => (prev === next ? prev : next));
      onScroll?.(event);
    },
    [onScroll],
  );

  const safeTop = insets?.top ?? 0;
  if (!scrolled) {
    return {topInset: safeTop, onScroll: handleScroll, blurElement: null};
  }

  const isLight = isLightHex(colors?.background ?? '#000000');
  const blurElement = (
    <View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: safeTop + 16,
          backgroundColor: isLight
            ? 'rgba(245, 245, 247, 0.76)'
            : 'rgba(10, 10, 12, 0.76)',
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: isLight
            ? 'rgba(0, 0, 0, 0.12)'
            : 'rgba(255, 255, 255, 0.12)',
        },
        {backdropFilter: 'blur(18px)'} as any,
      ]}
    />
  );

  return {
    topInset: safeTop,
    onScroll: handleScroll,
    blurElement,
  };
}
