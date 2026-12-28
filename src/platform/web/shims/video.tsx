import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import {StyleSheet, View, type StyleProp, type ViewStyle} from 'react-native';

interface WebVideoElement {
  src: string;
  currentTime: number;
  duration: number;
  muted: boolean;
  volume: number;
  playbackRate: number;
  loop: boolean;
  videoWidth: number;
  videoHeight: number;
  buffered: {length: number; end: (index: number) => number};
  play: () => Promise<void>;
  pause: () => void;
  requestFullscreen?: () => Promise<void>;
}

const getDoc = (): {
  fullscreenElement?: unknown;
  exitFullscreen?: () => Promise<void>;
} | undefined => (globalThis as {document?: any}).document;

interface DesktopBridge {
  isDesktop?: boolean;
  setStreamHeaders?: (url: string, headers: Record<string, string>) => Promise<void>;
  clearStreamHeaders?: () => Promise<void>;
}

const getDesktopBridge = (): DesktopBridge | undefined =>
  (globalThis as {cinewaveDesktop?: DesktopBridge}).cinewaveDesktop;

interface HlsConstructor {
  isSupported?: () => boolean;
  Events?: {
    MANIFEST_PARSED?: string;
    ERROR?: string;
  };
  new (config?: Record<string, unknown>): {
    loadSource: (src: string) => void;
    attachMedia: (el: WebVideoElement) => void;
    on: (event: string, cb: (evt: unknown, data: any) => void) => void;
    startLoad: () => void;
    recoverMediaError: () => void;
    destroy: () => void;
  };
}

const getHls = (): HlsConstructor | undefined =>
  (globalThis as {Hls?: HlsConstructor}).Hls;

const isHlsSource = (uri: string, type?: string): boolean => {
  if (type && type.toLowerCase() === 'm3u8') return true;
  return /\.m3u8($|[?#])/i.test(uri);
};

export const ResizeMode = {
  CONTAIN: 'contain',
  COVER: 'cover',
  STRETCH: 'stretch',
  NONE: 'none',
} as const;

export const ViewType = {
  SURFACE: 0,
  TEXTURE: 1,
  TEXTURE_SECURE: 2,
} as const;

export const TextTrackType = {
  SRT: 'application/x-subrip',
  TTML: 'application/ttml+xml',
  VTT: 'text/vtt',
} as const;

export const FilterType = {
  NONE: 'None',
} as const;

export const DRMType = {
  WIDEVINE: 'widevine',
  PLAYREADY: 'playready',
  CLEARKEY: 'clearkey',
  FAIRPLAY: 'fairplay',
} as const;

export const BufferingStrategyType = {
  DEFAULT: 'Default',
  DISABLE_BUFFERING: 'DisableBuffering',
  DEPENDING_ON_MEMORY: 'DependingOnMemory',
} as const;

export const SelectedTrackType = {
  SYSTEM: 'system',
  DISABLED: 'disabled',
  TITLE: 'title',
  LANGUAGE: 'language',
  INDEX: 'index',
} as const;

export const SelectedVideoTrackType = {
  AUTO: 'auto',
  DISABLED: 'disabled',
  RESOLUTION: 'resolution',
  INDEX: 'index',
} as const;

export type VideoRef = {
  seek: (time: number, tolerance?: number) => void;
  pause: () => void;
  resume: () => void;
  setVolume: (volume: number) => void;
  setFullScreen: (fullscreen: boolean) => void;
  presentFullscreenPlayer: () => void;
  dismissFullscreenPlayer: () => void;
  setSource: (source?: any) => void;
  save: () => Promise<{uri: string}>;
  getCurrentPosition: () => Promise<number>;
};

export type ReactVideoProps = Record<string, any>;
export type OnLoadData = {
  duration: number;
  currentTime: number;
  naturalSize?: {width: number; height: number; orientation?: string};
  audioTracks?: any[];
  textTracks?: any[];
  videoTracks?: any[];
};
export type OnLoadStartData = {isNetwork?: boolean; type?: string; uri?: string};
export type OnProgressData = {
  currentTime: number;
  playableDuration: number;
  seekableDuration: number;
};
export type OnSeekData = {currentTime: number; seekTime: number};
export type OnVideoErrorData = {error?: {errorString?: string; errorCode?: number}};
export type Drm = Record<string, unknown>;

const MAP_OBJECT_FIT: Record<string, 'contain' | 'cover' | 'fill' | 'none'> = {
  contain: 'contain',
  cover: 'cover',
  stretch: 'fill',
  none: 'none',
};

const Video = forwardRef<VideoRef, ReactVideoProps>((props, ref) => {
  const videoRef = useRef<WebVideoElement | null>(null);
  const {
    source,
    style,
    paused = false,
    muted = false,
    volume = 1,
    rate = 1,
    repeat = false,
    controls = false,
    resizeMode = 'contain',
    poster,
    onLoadStart,
    onLoad,
    onProgress,
    onEnd,
    onError,
    onBuffer,
    onSeek,
    onReadyForDisplay,
  } = props;

  const uri =
    typeof source === 'object'
      ? source?.uri
      : typeof source === 'string'
        ? source
        : '';
  const sourceType =
    typeof source === 'object' && typeof source?.type === 'string'
      ? source.type
      : undefined;
  const sourceHeaders =
    typeof source === 'object' && source?.headers && typeof source.headers === 'object'
      ? (source.headers as Record<string, string>)
      : undefined;
  const headersKey = sourceHeaders ? JSON.stringify(sourceHeaders) : '';
  const hlsRef = useRef<ReturnType<any> | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;
  const startPositionSec =
    typeof source === 'object' && typeof source?.startPosition === 'number'
      ? source.startPosition / 1000
      : 0;
  const textTracks: Array<{uri?: string; title?: string; language?: string}> =
    typeof source === 'object' && Array.isArray(source?.textTracks)
      ? source.textTracks
      : [];

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !uri) return;
    let active = true;
    const bridge = getDesktopBridge();

    const attach = async () => {
      if (bridge?.setStreamHeaders) {
        if (headersKey) {
          await bridge.setStreamHeaders(uri, JSON.parse(headersKey)).catch(() => undefined);
        } else {
          await bridge.clearStreamHeaders?.().catch(() => undefined);
        }
      }
      if (!active || !videoRef.current) return;

      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {}
        hlsRef.current = null;
      }

      const HlsCtor = getHls();
      if (isHlsSource(uri, sourceType) && HlsCtor?.isSupported?.()) {
        const hls = new HlsCtor({
          enableWorker: true,
          lowLatencyMode: false,
          backBufferLength: 90,
        });
        hlsRef.current = hls;
        hls.on(HlsCtor.Events?.MANIFEST_PARSED ?? 'hlsManifestParsed', () => {
          if (active && !pausedRef.current) {
            videoRef.current?.play().catch(() => undefined);
          }
        });
        hls.on(HlsCtor.Events?.ERROR ?? 'hlsError', (_evt: unknown, data: any) => {
          if (!data?.fatal || !active) return;
          if (data.type === 'networkError') {
            hls.startLoad();
          } else if (data.type === 'mediaError') {
            hls.recoverMediaError();
          } else {
            onErrorRef.current?.({
              error: {
                errorCode: -1,
                errorString: data?.details || 'Failed to play HLS stream.',
              },
            });
          }
        });
        hls.loadSource(uri);
        hls.attachMedia(videoRef.current);
      } else {
        videoRef.current.src = uri;
        if (!pausedRef.current) {
          videoRef.current.play().catch(() => undefined);
        }
      }
    };

    void attach();
    return () => {
      active = false;
      if (hlsRef.current) {
        try {
          hlsRef.current.destroy();
        } catch {}
        hlsRef.current = null;
      }
      bridge?.clearStreamHeaders?.().catch(() => undefined);
    };
  }, [uri, sourceType, headersKey]);

  useImperativeHandle(ref, () => ({
    seek: (time: number) => {
      if (videoRef.current && Number.isFinite(time)) {
        videoRef.current.currentTime = Math.max(0, time);
      }
    },
    pause: () => {
      videoRef.current?.pause();
    },
    resume: () => {
      videoRef.current?.play().catch(() => undefined);
    },
    setVolume: (nextVol: number) => {
      if (videoRef.current) {
        videoRef.current.volume = Math.max(0, Math.min(1, nextVol));
      }
    },
    setFullScreen: (fullscreen: boolean) => {
      const el = videoRef.current;
      const doc = getDoc();
      if (!el) return;
      if (fullscreen) {
        el.requestFullscreen?.().catch(() => undefined);
      } else if (doc?.fullscreenElement) {
        doc.exitFullscreen?.().catch(() => undefined);
      }
    },
    presentFullscreenPlayer: () => {
      videoRef.current?.requestFullscreen?.().catch(() => undefined);
    },
    dismissFullscreenPlayer: () => {
      const doc = getDoc();
      if (doc?.fullscreenElement) {
        doc.exitFullscreen?.().catch(() => undefined);
      }
    },
    setSource: (nextSource?: {uri?: string}) => {
      if (videoRef.current && nextSource?.uri) {
        videoRef.current.src = nextSource.uri;
      }
    },
    save: async () => ({uri: uri || ''}),
    getCurrentPosition: async () => videoRef.current?.currentTime ?? 0,
  }));

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = Boolean(muted);
    el.volume = Math.max(0, Math.min(1, Number(volume) || 0));
    el.playbackRate = Math.max(0.25, Math.min(4, Number(rate) || 1));
    el.loop = Boolean(repeat);
  }, [muted, volume, rate, repeat]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !uri) return;
    if (paused) {
      el.pause();
    } else {
      el.play().catch(() => undefined);
    }
  }, [paused, uri]);

  useEffect(() => {
    const el = videoRef.current;
    if (el && uri && startPositionSec > 0) {
      try {
        el.currentTime = startPositionSec;
      } catch {
        // Seek applies once metadata finishes loading.
      }
    }
  }, [uri, startPositionSec]);

  return (
    <View style={[styles.container, style as StyleProp<ViewStyle>]}>
      {React.createElement(
        'video',
        {
          ref: videoRef,
          poster: typeof poster === 'string' ? poster : undefined,
          controls: Boolean(controls),
          playsInline: true,
          autoPlay: !paused,
          loop: Boolean(repeat),
          muted: Boolean(muted),
          preload: 'metadata',
          style: {
            width: '100%',
            height: '100%',
            objectFit: MAP_OBJECT_FIT[String(resizeMode)] ?? 'contain',
            backgroundColor: '#000000',
            display: 'block',
          },
          onLoadStart: () => {
            onLoadStart?.({isNetwork: true, uri});
          },
          onLoadedMetadata: (e: any) => {
            const el = e?.currentTarget as WebVideoElement | undefined;
            if (!el) return;
            if (startPositionSec > 0 && el.currentTime < 0.5) {
              el.currentTime = startPositionSec;
            }
            onLoad?.({
              duration: Number.isFinite(el.duration) ? el.duration : 0,
              currentTime: el.currentTime || 0,
              naturalSize: {
                width: el.videoWidth || 1280,
                height: el.videoHeight || 720,
                orientation:
                  (el.videoWidth || 1280) >= (el.videoHeight || 720)
                    ? 'landscape'
                    : 'portrait',
              },
              audioTracks: [],
              textTracks: [],
            });
            onReadyForDisplay?.();
          },
          onTimeUpdate: (e: any) => {
            const el = e?.currentTarget as WebVideoElement | undefined;
            if (!el) return;
            const bufferedEnd =
              el.buffered && el.buffered.length > 0
                ? el.buffered.end(el.buffered.length - 1)
                : el.currentTime;
            onProgress?.({
              currentTime: el.currentTime || 0,
              playableDuration: bufferedEnd || 0,
              seekableDuration: Number.isFinite(el.duration) ? el.duration : 0,
            });
          },
          onWaiting: () => {
            onBuffer?.({isBuffering: true});
          },
          onCanPlay: () => {
            onBuffer?.({isBuffering: false});
          },
          onSeeked: (e: any) => {
            const el = e?.currentTarget as WebVideoElement | undefined;
            if (el) {
              onSeek?.({currentTime: el.currentTime, seekTime: el.currentTime});
            }
          },
          onEnded: () => {
            onEnd?.();
          },
          onError: (e: any) => {
            const mediaErr = e?.currentTarget?.error;
            onError?.({
              error: {
                errorCode: mediaErr?.code ?? -1,
                errorString:
                  mediaErr?.message ||
                  'Browser cannot play this stream format or origin blocked CORS.',
              },
            });
          },
        },
        textTracks
          .filter(t => Boolean(t?.uri))
          .map((track, index) =>
            React.createElement('track', {
              key: `${track.uri}-${index}`,
              kind: 'subtitles',
              src: track.uri,
              srcLang: track.language || 'en',
              label: track.title || track.language || `Track ${index + 1}`,
            }),
          ),
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: '#000000',
  },
});

export {Video};
export default Video;
