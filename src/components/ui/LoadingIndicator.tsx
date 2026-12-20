import React from 'react';
import {View, type ViewStyle} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';
import StreamLoader from './StreamLoader';

interface LoadingIndicatorProps {
  contained?: boolean;
  size?: number;
  color?: string;
  style?: ViewStyle;
}

/**
 * Unified modern monochrome arc spinner used across all CineWave screens,
 * sheets, and dialogs (replacing the legacy Jetpack Compose wavy blob).
 */
const LoadingIndicator = ({
  contained = false,
  size: indicatorSize = 38,
  color,
  style,
}: LoadingIndicatorProps) => {
  const colors = useM3Colors();
  const indicatorColor = color || colors.primary || '#FFFFFF';

  if (contained) {
    const outer = indicatorSize + 20;
    return (
      <View
        collapsable={false}
        style={[
          {
            alignItems: 'center',
            alignSelf: 'center',
            backgroundColor: 'rgba(20, 20, 24, 0.72)',
            borderColor: 'rgba(255, 255, 255, 0.14)',
            borderRadius: outer / 2,
            borderWidth: 1,
            height: outer,
            justifyContent: 'center',
            width: outer,
          },
          style,
        ]}>
        <StreamLoader
          size={Math.max(18, Math.round(indicatorSize * 0.78))}
          color={indicatorColor}
          trackColor="rgba(255, 255, 255, 0.14)"
        />
      </View>
    );
  }

  return (
    <View
      collapsable={false}
      style={[
        {
          alignItems: 'center',
          alignSelf: 'center',
          height: indicatorSize,
          justifyContent: 'center',
          width: indicatorSize,
        },
        style,
      ]}>
      <StreamLoader
        size={indicatorSize}
        color={indicatorColor}
        trackColor="rgba(255, 255, 255, 0.14)"
      />
    </View>
  );
};

export default LoadingIndicator;
