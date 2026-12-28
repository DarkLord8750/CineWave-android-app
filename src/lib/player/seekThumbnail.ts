/** Latest-position scheduling for the seek preview. Playback never waits on this work. */
export type PreviewNativeModule = {
  getThumbnail: (
    source: string,
    timestampMs: number,
    headers: Record<string, string>,
    options: Record<string, string | number | boolean>,
  ) => Promise<{uri: string}>;
  cancelPreview?: (session: string) => void;
};

let nextSession = 0;
const MAX_MEMORY_FRAMES = 240;
const NEAREST_CACHE_WINDOW_MS = 90_000;
const DRAIN_INTERVAL_MS = 0;

/**
 * Bucket seek positions so rapid scrubbing reuses one representative frame per region.
 */
export function getSeekThumbnailTimestampMs(
  timeSeconds: number,
  durationSeconds: number,
): number {
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return 0;
  const bucketSeconds = durationSeconds >= 3600 ? 15 : durationSeconds >= 1200 ? 10 : 5;
  const bucketStart =
    Math.floor(Math.max(0, timeSeconds) / bucketSeconds) * bucketSeconds;
  const representativeTime = Math.min(
    Math.max(0, durationSeconds - 0.1),
    bucketStart + bucketSeconds / 2,
  );
  return Math.round(representativeTime * 1000);
}

/**
 * Map player stream type hints to Media3 MIME types so extensionless URLs resolve cleanly.
 */
export function resolveThumbnailMimeType(type?: string | null): string | undefined {
  if (!type) return undefined;
  const normalized = type.trim().toLowerCase();
  if (normalized === 'm3u8' || normalized === 'hls' || normalized === 'application/x-mpegurl') {
    return 'application/x-mpegURL';
  }
  if (normalized === 'mpd' || normalized === 'dash' || normalized === 'application/dash+xml') {
    return 'application/dash+xml';
  }
  if (normalized === 'ism' || normalized === 'application/vnd.ms-sstr+xml') {
    return 'application/vnd.ms-sstr+xml';
  }
  return undefined;
}

export class SeekThumbnailSession {
  private readonly cache = new Map<number, string>();
  private owner = this.newOwner();
  private pending: number | null = null;
  private wanted: number | null = null;
  private busy = false;
  private active = true;
  private disposed = false;
  private retryAt = 0;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly native: PreviewNativeModule,
    private readonly source: string,
    private readonly headers: Record<string, string>,
    private readonly publish: (uri: string | null, loading: boolean) => void,
    private readonly mimeType?: string,
  ) {}

  request(timestampMs: number) {
    if (this.disposed) return;
    this.active = true;
    this.wanted = timestampMs;
    const cached = this.cache.get(timestampMs);
    if (cached) {
      this.pending = null;
      this.cache.delete(timestampMs);
      this.cache.set(timestampMs, cached);
      this.publish(cached, false);
      return;
    }

    if (Date.now() < this.retryAt) {
      this.pending = null;
      this.publish(null, false);
      return;
    }
    const nearest = this.findNearestCached(timestampMs);
    this.pending = timestampMs;
    this.publish(nearest, true);
    // The first preview starts immediately. While it decodes, movements replace
    // one pending timestamp instead of adding native work for every position.
    this.drain();
  }

  private findNearestCached(timestampMs: number): string | null {
    let bestUri: string | null = null;
    let bestDistance = NEAREST_CACHE_WINDOW_MS + 1;
    for (const [cachedTs, uri] of this.cache) {
      const distance = Math.abs(cachedTs - timestampMs);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestUri = uri;
      }
    }
    return bestUri;
  }

  pause() {
    this.active = false;
    this.pending = null;
    this.wanted = null;
    clearTimeout(this.timer);
    this.timer = undefined;
    this.native.cancelPreview?.(this.owner);
    this.owner = this.newOwner();
  }

  dispose() {
    this.pause();
    this.disposed = true;
    this.cache.clear();
  }

  private newOwner() {
    return `seek-preview-${++nextSession}`;
  }

  private drain() {
    if (this.disposed || !this.active || this.busy || this.timer || this.pending === null) return;
    if (Date.now() < this.retryAt) {
      this.pending = null;
      this.publish(null, false);
      return;
    }
    const timestamp = this.pending;
    const owner = this.owner;
    this.pending = null;
    this.busy = true;
    const options: Record<string, string | number | boolean> = {
      previewSession: owner,
      maxWidth: 192,
      maxHeight: 108,
      quality: 52,
      cache: true,
    };
    if (this.mimeType) options.mimeType = this.mimeType;
    void this.native.getThumbnail(this.source, timestamp, this.headers, options).then(result => {
      if (this.disposed || owner !== this.owner) return;
      this.cache.set(timestamp, result.uri);
      if (this.cache.size > MAX_MEMORY_FRAMES) {
        this.cache.delete(this.cache.keys().next().value!);
      }
      if (this.active && this.wanted === timestamp) {
        this.pending = null;
        this.publish(result.uri, false);
      }
    }).catch(() => {
      if (!this.active || this.disposed || owner !== this.owner) return;
      // Repeated failures (unsupported codecs, expired links) must not saturate
      // the network and decoder while the user is still scrubbing.
      this.retryAt = Date.now() + 2_000;
      this.pending = null;
      this.publish(null, false);
    }).finally(() => {
      this.busy = false;
      if (this.disposed || !this.active || this.pending === null) return;
      this.timer = setTimeout(() => {
        this.timer = undefined;
        this.drain();
      }, DRAIN_INTERVAL_MS);
    });
  }
}
