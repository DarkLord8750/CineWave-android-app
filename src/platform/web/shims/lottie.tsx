import React, {useEffect} from 'react';
import {Image, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle} from 'react-native';

const SYMBOL_DARK = require('../../../../assets/brand/cinewave-symbol-dark.png');

interface WebLottieProps {
  style?: StyleProp<ViewStyle>;
  autoPlay?: boolean;
  onAnimationLoaded?: () => void;
  onAnimationFinish?: (isCancelled: boolean) => void;
  onLayout?: (event: LayoutChangeEvent) => void;
  testID?: string;
}

const WebLottieView = React.forwardRef<unknown, WebLottieProps>(
  ({style, onAnimationLoaded, onAnimationFinish, onLayout, testID}, _ref) => {
    useEffect(() => {
      onAnimationLoaded?.();
      const timer = setTimeout(() => {
        onAnimationFinish?.(false);
      }, 900);
      return () => clearTimeout(timer);
    }, [onAnimationFinish, onAnimationLoaded]);

    return (
      <View
        testID={testID}
        onLayout={onLayout}
        style={[styles.container, style]}>
        <Image
          source={SYMBOL_DARK}
          resizeMode="contain"
          style={styles.fallbackSymbol}
          accessibilityLabel="CineWave"
        />
      </View>
    );
  },
);

WebLottieView.displayName = 'WebLottieView';

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#000000',
  },
  fallbackSymbol: {
    width: 140,
    height: 108,
  },
});

export default WebLottieView;
