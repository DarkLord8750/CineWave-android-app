import React, {useSyncExternalStore} from 'react';
import {ActivityIndicator, findNodeHandle, Image, StyleSheet, Text, View, type LayoutChangeEvent} from 'react-native';
import {useSeekThumbnail} from '../../lib/hooks/useSeekThumbnail';
import {getSeekThumbnailTimestampMs, resolveThumbnailMimeType} from '../../lib/player/seekThumbnail';
import type {PlayerControlStyle} from '../../lib/player/controlStyle';
import {liveTimeLabel, type PlaybackTimeline} from '../../lib/player/liveTimeline';
import TVFocusPressable from './TVFocusPressable';

const EMPTY_HEADERS: Record<string, string> = {};
const TV_PREVIEW_WIDTH = 192;
const TV_PREVIEW_HEIGHT = 108;

// One clock per player instance. A hidden timeline has no subscribers, and
// on remount React reads the latest sample before displaying the controls.
export function createPlaybackClock() {
  let time = 0;
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => time,
    set(next: number) {
      if (next === time) return;
      time = next;
      listeners.forEach(notify => notify());
    },
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {listeners.delete(notify);};
    },
  };
}

const formatTVTimelineTime = (time: number): string => {
  if (!Number.isFinite(time) || time < 0) return '00:00';
  const seconds = Math.floor(time);
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  const minuteText = minutes.toString().padStart(2, '0');
  const secondText = remainder.toString().padStart(2, '0');
  return hours > 0
    ? `${hours}:${minuteText}:${secondText}`
    : `${minuteText}:${secondText}`;
};

const noopSubscribe = () => () => {};

type Props = {
  clock: ReturnType<typeof createPlaybackClock>;
  window: PlaybackTimeline;
  scrubPosition: number | null;
  showTimeRemaining: boolean;
  appearance: PlayerControlStyle;
  primary: string;
  handle: number | null;
  onHandle: (handle: number | null) => void;
  onTopInset?: (distanceFromBottom: number) => void;
  nextUp: number | null;
  nextDown: number | null;
  focusProps: React.ComponentProps<typeof TVFocusPressable>;
  onPress: () => void;
  visible?: boolean;
  previewSource?: {
    uri: string | null;
    headers?: Record<string, string>;
    type?: string;
    hasDrm?: boolean;
  };
};

export function TVPlayerTimeline({
  clock, window, scrubPosition, showTimeRemaining, appearance, primary,
  handle, onHandle, onTopInset, nextUp, nextDown, focusProps, onPress, visible = true,
  previewSource,
}: Props) {
  const ref = React.useRef<View>(null);
  const [trackWidth, setTrackWidth] = React.useState(0);
  const handleTrackLayout = React.useCallback((event: LayoutChangeEvent) => {
    const next = event.nativeEvent.layout.width;
    if (next > 0) setTrackWidth(prev => (prev === next ? prev : next));
  }, []);
  const getDisplayTime = React.useCallback(
    () => (window.isLive ? clock.getSnapshot() : Math.floor(Math.max(0, clock.getSnapshot()))),
    [clock, window.isLive],
  );
  const time = useSyncExternalStore(
    visible && scrubPosition === null ? clock.subscribe : noopSubscribe,
    getDisplayTime,
  );
  const position = scrubPosition ?? time;
  const {duration, isLive, canSeek} = window;
  const previewUri = previewSource?.uri ?? null;
  const previewHeaders = previewSource?.headers ?? EMPTY_HEADERS;
  const previewMimeType = resolveThumbnailMimeType(previewSource?.type);
  const previewEnabled = Boolean(
    visible && scrubPosition !== null && !isLive && !previewSource?.hasDrm && previewUri && duration > 0,
  );
  const previewTimestampMs = getSeekThumbnailTimestampMs(position, duration);
  const {uri: thumbnailUri, loading: thumbnailLoading} = useSeekThumbnail(
    previewUri,
    previewHeaders,
    previewTimestampMs,
    previewEnabled,
    previewMimeType,
  );
  const elapsed = formatTVTimelineTime(position);
  const remaining = formatTVTimelineTime(Math.max(0, duration - position));
  const total = formatTVTimelineTime(duration);
  const end = duration <= 0 ? '--:--' : showTimeRemaining ? '-' + remaining : total;
  const percent = duration > 0 ? Math.min(100, Math.max(0, 100 * position / duration)) : 0;
  const previewLeft = trackWidth > 0
    ? Math.max(
        12,
        Math.min(
          Math.max(12, trackWidth + 12 - TV_PREVIEW_WIDTH),
          12 + (trackWidth * percent) / 100 - TV_PREVIEW_WIDTH / 2,
        ),
      )
    : 12;
  const height = 5 * appearance.scale * appearance.seekbarScale;
  const bottom = 62 * appearance.scale;
  const accessibilityTime = duration <= 0 ? 'unknown duration'
    : showTimeRemaining ? '-' + remaining + ' remaining' : total + ' total';
  const containerStyle = React.useMemo(
    () => [
      {
        position: 'absolute' as const,
        left: '10%' as const,
        right: '10%' as const,
        bottom,
        paddingHorizontal: 18,
        paddingVertical: 14,
        borderRadius: 18,
        borderWidth: 2,
        borderColor: 'transparent',
        backgroundColor: 'rgba(14,14,18,0.78)',
        opacity: appearance.controlOpacity,
        zIndex: 65,
      },
      !visible && {display: 'none' as const},
    ],
    [bottom, appearance.controlOpacity, visible],
  );
  const trackStyle = React.useMemo(
    () => ({
      height,
      borderRadius: height / 2,
      backgroundColor: 'rgba(255,255,255,0.35)',
      overflow: 'hidden' as const,
    }),
    [height],
  );
  const fillStyle = React.useMemo(
    () =>
      trackWidth > 0
        ? {
            height,
            width: trackWidth,
            borderRadius: height / 2,
            backgroundColor: primary,
            transform: [{translateX: -trackWidth * (1 - percent / 100)}],
          }
        : {
            height,
            width: `${percent}%` as const,
            borderRadius: height / 2,
            backgroundColor: primary,
          },
    [height, percent, primary, trackWidth],
  );
  const textStyle = React.useMemo(
    () => ({
      color: 'white',
      fontSize: 14 * appearance.scale,
      fontVariant: ['tabular-nums' as const],
      marginTop: 6,
      textAlign: 'center' as const,
    }),
    [appearance.scale],
  );
  return (
    <TVFocusPressable
      {...focusProps}
      ref={ref}
      focusable={visible ? focusProps.focusable : false}
      isTVSelectable={visible ? focusProps.isTVSelectable : false}
      pointerEvents={visible ? 'auto' : 'none'}
      focusWidth={2}
      onLayout={event => {
        onHandle(findNodeHandle(ref.current));
        const measured = event.nativeEvent.layout.height;
        if (visible && measured > 0) onTopInset?.(bottom + measured);
      }}
      nextFocusLeft={handle ?? undefined}
      nextFocusRight={handle ?? undefined}
      nextFocusUp={nextUp ?? undefined}
      nextFocusDown={nextDown ?? undefined}
      accessibilityRole="adjustable"
      accessibilityLabel={isLive
        ? canSeek ? 'Live DVR timeline. Left and right preview, select seeks or returns to live.' : 'LIVE. Seeking unavailable.'
        : 'Video timeline. Left and right preview, select seeks, back cancels.'}
      accessibilityValue={{text: isLive ? liveTimeLabel(position, window) : elapsed + ' of ' + accessibilityTime}}
      onPress={onPress}
      style={containerStyle}>
      {visible && scrubPosition !== null && !isLive && !previewSource?.hasDrm && previewUri && duration > 0 ? (
        <View style={[tvPreviewStyles.container, {left: previewLeft}]} pointerEvents="none">
          {thumbnailUri ? (
            <Image
              source={{uri: thumbnailUri}}
              style={tvPreviewStyles.image}
              resizeMode="cover"
              fadeDuration={0}
            />
          ) : (
            <View style={tvPreviewStyles.placeholder} />
          )}
          {thumbnailLoading ? (
            <View style={tvPreviewStyles.loading}>
              <ActivityIndicator size="small" color="#fff" />
            </View>
          ) : null}
          <View style={tvPreviewStyles.timestampContainer}>
            <Text style={tvPreviewStyles.timestamp}>{elapsed}</Text>
          </View>
        </View>
      ) : null}
      <View onLayout={handleTrackLayout} style={trackStyle}>
        <View style={fillStyle} />
      </View>
      {!isLive && (
        <Text style={textStyle}>
          {elapsed} / {end}
          {scrubPosition !== null ? '  •  Select to seek · Back to cancel' : ''}
        </Text>
      )}
    </TVFocusPressable>
  );
}

const tvPreviewStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: '100%',
    marginBottom: 14,
    width: TV_PREVIEW_WIDTH,
    height: TV_PREVIEW_HEIGHT,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    backgroundColor: 'rgba(14,14,18,0.96)',
    overflow: 'hidden',
    elevation: 20,
    zIndex: 70,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(24,24,30,0.96)',
  },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  timestampContainer: {
    position: 'absolute',
    right: 8,
    bottom: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(12,12,16,0.82)',
  },
  timestamp: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
