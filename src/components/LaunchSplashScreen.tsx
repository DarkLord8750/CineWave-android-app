import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AccessibilityInfo,
  Animated,
  Image,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LottieView from 'lottie-react-native';
import {isTV} from '../lib/tv';
import {hideBootSplash} from '../lib/utils/bootSplash';

const LAUNCH_ANIMATION = require('../../assets/brand/cinewave-launch.json');
const STATIC_SYMBOL_DARK = require('../../assets/brand/cinewave-anim-symbol.png');

const ANIMATION_FALLBACK_CAP_MS = 3800;
const STARTUP_HARD_CAP_MS = 4800;
const REDUCED_MOTION_HOLD_MS = 350;
const FAILURE_FALLBACK_HOLD_MS = 450;
const FADE_OUT_DURATION_MS = 260;

// Guard at module level so warm launches, background/foreground switches, and
// navigation re-mounts never replay the cold-launch animation.
let launchSplashCompleted = false;

export const resetLaunchSplashForTests = (): void => {
  launchSplashCompleted = false;
};

export interface LaunchSplashScreenProps {
  /** True once NavigationContainer.onReady and initial shell mount complete. */
  isAppReady: boolean;
  onComplete?: () => void;
}

const LaunchSplashScreen = ({
  isAppReady,
  onComplete,
}: LaunchSplashScreenProps) => {
  const [visible, setVisible] = useState(() => !launchSplashCompleted);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [reduceMotionChecked, setReduceMotionChecked] = useState(false);
  const [animationFailed, setAnimationFailed] = useState(false);
  const [animationDone, setAnimationDone] = useState(false);
  const [readyTimeoutReached, setReadyTimeoutReached] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  const opacity = useRef(new Animated.Value(1)).current;
  const bootHiddenRef = useRef(false);
  const dismissedRef = useRef(false);
  const {width} = useWindowDimensions();

  const dismissBootSplashOnce = useCallback(() => {
    if (bootHiddenRef.current) return;
    bootHiddenRef.current = true;
    hideBootSplash({fade: false}).catch(() => {});
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    AccessibilityInfo?.isReduceMotionEnabled?.()
      .then(enabled => {
        if (active) {
          setReduceMotion(Boolean(enabled));
          setReduceMotionChecked(true);
        }
      })
      .catch(() => {
        if (active) setReduceMotionChecked(true);
      });
    const sub = AccessibilityInfo?.addEventListener?.(
      'reduceMotionChanged',
      enabled => setReduceMotion(Boolean(enabled)),
    );
    return () => {
      active = false;
      sub?.remove?.();
    };
  }, [visible]);

  // Safety caps ensure neither a missed Lottie callback nor slow initialization
  // can trap the user on the launch screen indefinitely.
  useEffect(() => {
    if (!visible) return;
    const animCap = setTimeout(() => {
      dismissBootSplashOnce();
      setAnimationDone(true);
    }, ANIMATION_FALLBACK_CAP_MS);
    const readyCap = setTimeout(() => {
      dismissBootSplashOnce();
      setAnimationDone(true);
      setReadyTimeoutReached(true);
    }, STARTUP_HARD_CAP_MS);
    return () => {
      clearTimeout(animCap);
      clearTimeout(readyCap);
    };
  }, [dismissBootSplashOnce, visible]);

  // Static fallback timers for reduced-motion mode or animation load errors.
  useEffect(() => {
    if (!visible || !reduceMotionChecked) return;
    if (!reduceMotion && !animationFailed) return;
    dismissBootSplashOnce();
    const delay = animationFailed
      ? FAILURE_FALLBACK_HOLD_MS
      : REDUCED_MOTION_HOLD_MS;
    const timer = setTimeout(() => {
      setAnimationDone(true);
    }, delay);
    return () => clearTimeout(timer);
  }, [
    animationFailed,
    dismissBootSplashOnce,
    reduceMotion,
    reduceMotionChecked,
    visible,
  ]);

  useEffect(() => {
    if (!visible || dismissedRef.current) return;
    if (!animationDone || (!isAppReady && !readyTimeoutReached)) return;

    dismissedRef.current = true;
    setFadingOut(true);
    dismissBootSplashOnce();

    if (reduceMotion) {
      launchSplashCompleted = true;
      setVisible(false);
      onComplete?.();
      return;
    }

    Animated.timing(opacity, {
      toValue: 0,
      duration: FADE_OUT_DURATION_MS,
      useNativeDriver: true,
    }).start(() => {
      launchSplashCompleted = true;
      setVisible(false);
      onComplete?.();
    });
  }, [
    animationDone,
    dismissBootSplashOnce,
    isAppReady,
    onComplete,
    opacity,
    readyTimeoutReached,
    reduceMotion,
    visible,
  ]);

  // Fallback timer so hideBootSplash still runs if onAnimationLoaded never fires.
  useEffect(() => {
    if (!visible || !reduceMotionChecked) return;
    const readyFallback = setTimeout(dismissBootSplashOnce, 200);
    return () => clearTimeout(readyFallback);
  }, [dismissBootSplashOnce, reduceMotionChecked, visible]);

  if (!visible) {
    return null;
  }

  const showStaticFallback = reduceMotion || animationFailed;
  const maxStageWidth = isTV ? 760 : 520;
  const stageWidth = Math.min(maxStageWidth, Math.max(260, Math.round(width * 0.88)));

  return (
    <Animated.View
      testID="cinewave-launch-splash"
      pointerEvents={fadingOut ? 'none' : 'auto'}
      style={[styles.overlay, {opacity}]}>
      {!reduceMotionChecked ? null : showStaticFallback ? (
        <View style={styles.center} onLayout={dismissBootSplashOnce}>
          <Image
            testID="launch-splash-static-symbol"
            source={STATIC_SYMBOL_DARK}
            resizeMode="contain"
            style={styles.staticSymbol}
            accessibilityLabel="CineWave"
          />
        </View>
      ) : (
        <LottieView
          testID="launch-splash-lottie"
          source={LAUNCH_ANIMATION}
          autoPlay
          loop={false}
          enableSafeModeAndroid
          cacheComposition
          renderMode="AUTOMATIC"
          resizeMode="contain"
          onLayout={dismissBootSplashOnce}
          onAnimationLoaded={dismissBootSplashOnce}
          onAnimationFinish={() => setAnimationDone(true)}
          onAnimationFailure={() => setAnimationFailed(true)}
          style={{
            width: stageWidth,
            aspectRatio: 1280 / 720,
          }}
        />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 9999,
    elevation: 9999,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  staticSymbol: {
    width: 120,
    height: 92,
  },
});

export default LaunchSplashScreen;
