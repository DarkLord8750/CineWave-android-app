import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {AccessibilityInfo, Animated, Image} from 'react-native';
import LaunchSplashScreen, {
  resetLaunchSplashForTests,
} from '../src/components/LaunchSplashScreen';
import {hideBootSplash} from '../src/lib/utils/bootSplash';

jest.mock('../src/lib/tv', () => ({isTV: false}));
jest.mock('../src/lib/utils/bootSplash', () => ({
  hideBootSplash: jest.fn(async () => {}),
}));

describe('LaunchSplashScreen', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    resetLaunchSplashForTests();
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(false);
    jest
      .spyOn(AccessibilityInfo, 'addEventListener')
      .mockReturnValue({remove: jest.fn()} as any);
    jest.spyOn(Animated, 'timing').mockImplementation(
      (value: any, config: any) =>
        ({
          start: (cb?: (res: {finished: boolean}) => void) => {
            value?.setValue?.(config?.toValue ?? 0);
            cb?.({finished: true});
          },
          stop: jest.fn(),
          reset: jest.fn(),
        }) as any,
    );
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('plays Lottie once, hides BootSplash on ready, and waits for both animation and isAppReady', async () => {
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(<LaunchSplashScreen isAppReady={false} />);
      await Promise.resolve();
    });

    const lottie = tree.root.findByProps({testID: 'launch-splash-lottie'});
    expect(lottie.props.loop).toBe(false);
    expect(lottie.props.autoPlay).toBe(true);

    await act(async () => {
      lottie.props.onAnimationLoaded();
    });
    expect(hideBootSplash).toHaveBeenCalledTimes(1);
    expect(hideBootSplash).toHaveBeenCalledWith({fade: false});

    // Animation finishes before app is ready -> stays visible.
    await act(async () => {
      lottie.props.onAnimationFinish(false);
    });
    expect(
      tree.root.findAllByProps({testID: 'cinewave-launch-splash'}).length,
    ).toBeGreaterThanOrEqual(1);

    // App becomes ready -> fades out and unmounts.
    await act(async () => {
      tree.update(<LaunchSplashScreen isAppReady={true} />);
    });
    expect(
      tree.root.findAllByProps({testID: 'cinewave-launch-splash'}),
    ).toHaveLength(0);

    // Subsequent remount (warm launch / navigation) never replays the animation.
    let secondTree!: renderer.ReactTestRenderer;
    await act(async () => {
      secondTree = renderer.create(<LaunchSplashScreen isAppReady={true} />);
    });
    expect(secondTree.toJSON()).toBeNull();
    act(() => secondTree.unmount());
    act(() => tree.unmount());
  }, 15000);

  it('uses static CineWave symbol fallback when reduced motion is enabled', async () => {
    jest
      .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockResolvedValue(true);

    const onComplete = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <LaunchSplashScreen isAppReady={true} onComplete={onComplete} />,
      );
      await Promise.resolve();
    });

    expect(tree.root.findAllByType(Image)).toHaveLength(1);
    expect(
      tree.root.findAllByProps({testID: 'launch-splash-lottie'}),
    ).toHaveLength(0);
    expect(hideBootSplash).toHaveBeenCalledWith({fade: false});

    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });

  it('falls back to static symbol on animation failure and never blocks startup', async () => {
    const onComplete = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    await act(async () => {
      tree = renderer.create(
        <LaunchSplashScreen isAppReady={false} onComplete={onComplete} />,
      );
      await Promise.resolve();
    });

    const lottie = tree.root.findByProps({testID: 'launch-splash-lottie'});
    await act(async () => {
      lottie.props.onAnimationFailure('decode error');
    });

    expect(tree.root.findAllByType(Image)).toHaveLength(1);

    // Hard startup timeout unlocks UI even if isAppReady stayed false.
    await act(async () => {
      jest.advanceTimersByTime(5500);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
    act(() => tree.unmount());
  });
});
