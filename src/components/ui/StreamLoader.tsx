import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import Svg, {Circle, Defs, LinearGradient, Stop} from 'react-native-svg';

export type StreamLoaderProps = {
  size?: number;
  color?: string;
  trackColor?: string;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  style?: ViewStyle;
};

/**
 * Sleek modern Apple TV / Netflix-inspired tapered arc spinner.
 * Uses a single native-driver rotation loop with a gradient tail and zero
 * pulsing halo clutter. Works identically on Android, Android TV, iOS, and Web
 * while respecting OS Reduce Motion.
 */
export default function StreamLoader({
  size = 44,
  color = '#FFFFFF',
  trackColor = 'rgba(255, 255, 255, 0.12)',
  strokeWidth,
  label,
  sublabel,
  style,
}: StreamLoaderProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    let active = true;
    AccessibilityInfo?.isReduceMotionEnabled?.()
      .then(enabled => {
        if (active) setReduceMotion(Boolean(enabled));
      })
      .catch(() => {});
    const sub = AccessibilityInfo?.addEventListener?.(
      'reduceMotionChanged',
      enabled => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      spin.setValue(0.2);
      return;
    }

    spin.setValue(0);
    const loop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 850,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, spin]);

  const resolvedStroke =
    strokeWidth ?? Math.max(2.2, Math.min(4.2, size * 0.082));
  const radius = (size - resolvedStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.68;
  const center = size / 2;
  const gradientId = useMemo(
    () => `sl-${Math.round(size)}-${color.replace(/[^a-zA-Z0-9]/g, '')}`,
    [color, size],
  );

  const rotate = useMemo(
    () =>
      spin.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
      }),
    [spin],
  );

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Loading'}
      style={[styles.wrapper, style]}>
      <Animated.View
        style={{
          width: size,
          height: size,
          transform: [{rotate}],
        }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Defs>
            <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={color} stopOpacity="1" />
              <Stop offset="65%" stopColor={color} stopOpacity="0.45" />
              <Stop offset="100%" stopColor={color} stopOpacity="0.02" />
            </LinearGradient>
          </Defs>
          {trackColor ? (
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={trackColor}
              strokeWidth={resolvedStroke}
              fill="none"
            />
          ) : null}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeWidth={resolvedStroke}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${circumference}`}
            fill="none"
          />
        </Svg>
      </Animated.View>

      {label ? (
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
      ) : null}
      {sublabel ? (
        <Text style={styles.sublabel} numberOfLines={2}>
          {sublabel}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.25,
    marginTop: 18,
    textAlign: 'center',
  },
  sublabel: {
    color: 'rgba(255, 255, 255, 0.56)',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 280,
  },
});
