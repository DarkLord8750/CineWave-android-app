import React from 'react';
import {View, type StyleProp, type ViewStyle} from 'react-native';

export interface LinearGradientProps {
  colors: readonly string[];
  locations?: readonly number[];
  start?: {x: number; y: number};
  end?: {x: number; y: number};
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
}

function buildCssGradient(
  colors: readonly string[],
  locations?: readonly number[],
  start = {x: 0.5, y: 0},
  end = {x: 0.5, y: 1},
): string | undefined {
  if (!colors || colors.length === 0) return undefined;
  if (colors.length === 1) return colors[0];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const angleRad = Math.atan2(dx, -dy);
  const angleDeg = Math.round(((angleRad * 180) / Math.PI + 360) % 360);
  const stops = colors.map((color, idx) => {
    const loc =
      locations && typeof locations[idx] === 'number'
        ? Math.round(locations[idx] * 1000) / 10
        : Math.round((idx / Math.max(1, colors.length - 1)) * 1000) / 10;
    return `${color} ${loc}%`;
  });
  return `linear-gradient(${angleDeg}deg, ${stops.join(', ')})`;
}

const LinearGradient = ({
  colors,
  locations,
  start,
  end,
  style,
  children,
  pointerEvents,
}: LinearGradientProps) => {
  const backgroundImage = buildCssGradient(colors, locations, start, end);
  const webStyle = backgroundImage
    ? ({backgroundImage} as unknown as ViewStyle)
    : undefined;
  return (
    <View pointerEvents={pointerEvents} style={[webStyle, style]}>
      {children}
    </View>
  );
};

export default LinearGradient;
