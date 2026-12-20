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
import Svg, {Circle} from 'react-native-svg';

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
 * Minimal Apple TV / CineWave monochrome circular arc loader.
 * Runs purely on the native driver via transform rotation with zero heavy
 * layout churn and respects the OS Reduce Motion accessibility setting.
 */
export default function StreamLoader({
  size = 44,
  color = '#FFFFFF',
  trackColor = 'rgba(255, 255, 255, 0.16)',
  strokeWidth,
  label,
  sublabel,
  style,
}: StreamLoaderProps) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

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
      spin.setValue(0.15);
      pulse.setValue(0.5);
      return;
    }

    spin.setValue(0);
    pulse.setValue(0);

    const spinLoop = Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 920,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0,
          duration: 1100,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );

    spinLoop.start();
    pulseLoop.start();

    return () => {
      spinLoop.stop();
      pulseLoop.stop();
    };
  }, [pulse, reduceMotion, spin]);

  const resolvedStroke = strokeWidth ?? Math.max(2.5, Math.round(size * 0.068));
  const radius = (size - resolvedStroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const primaryArc = circumference * 0.28;
  const center = size / 2;

  const rotate = useMemo(
    () =>
      spin.interpolate({
        inputRange: [0, 1],
        outputRange: ['0deg', '360deg'],
      }),
    [spin],
  );

  const haloScale = useMemo(
    () =>
      pulse.interpolate({
        inputRange: [0, 1],
        outputRange: [0.96, 1.12],
      }),
    [pulse],
  );

  const haloOpacity = useMemo(
    () =>
      pulse.interpolate({
        inputRange: [0, 1],
        outputRange: [0.16, 0.34],
      }),
    [pulse],
  );

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label || 'Loading'}
      style={[styles.wrapper, style]}>
      <View style={{width: size, height: size, alignItems: 'center', justifyContent: 'center'}}>
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.halo,
            {
              borderRadius: size / 2,
              borderColor: color,
              opacity: haloOpacity,
              transform: [{scale: haloScale}],
            },
          ]}
        />
        <Animated.View
          style={{
            width: size,
            height: size,
            transform: [{rotate}],
          }}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={trackColor}
              strokeWidth={resolvedStroke}
              fill="none"
            />
            <Circle
              cx={center}
              cy={center}
              r={radius}
              stroke={color}
              strokeWidth={resolvedStroke}
              strokeLinecap="round"
              strokeDasharray={`${primaryArc} ${circumference}`}
              fill="none"
            />
          </Svg>
        </Animated.View>
      </View>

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
  halo: {
    borderWidth: 1,
  },
  label: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
    marginTop: 18,
    textAlign: 'center',
  },
  sublabel: {
    color: 'rgba(255, 255, 255, 0.56)',
    fontSize: 13,
    fontWeight: '400',
    letterSpacing: 0.1,
    marginTop: 5,
    textAlign: 'center',
    maxWidth: 280,
  },
});
