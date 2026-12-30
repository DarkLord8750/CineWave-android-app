import {NativeModules, Platform} from 'react-native';

/**
 * Single source of truth for plugins that route traffic through Cloudflare WARP
 * automatically on Android without enabling global WARP for other plugins.
 *
 * To add another plugin later, just add its provider `value` below (case-insensitive).
 */
export const WARP_ONLY_PROVIDERS: readonly string[] = [
  'movieBox',
  'movieBoxWeb',
  'movieBoxV2',
];

const WARP_ONLY_PROVIDER_SET = new Set(
  WARP_ONLY_PROVIDERS.map(value => value.trim().toLowerCase()),
);

/** Returns true when requests/streams for this provider should route via WARP. */
export const providerRequiresWarp = (
  providerValue?: string | null,
): boolean => {
  if (!providerValue) {
    return false;
  }
  return WARP_ONLY_PROVIDER_SET.has(providerValue.trim().toLowerCase());
};

/** Extracts a normalized lowercase hostname from an HTTP(S) URL, or null. */
export const extractWarpHostname = (rawUrl?: string | null): string | null => {
  if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
    return null;
  }
  try {
    const host = new URL(rawUrl).hostname.trim().toLowerCase();
    if (!host || host === 'localhost' || host === '127.0.0.1') {
      return null;
    }
    return host;
  } catch {
    return null;
  }
};

export interface SelectiveWarpStatus {
  running: boolean;
  port?: number;
}

let activeSelectiveStartPromise: Promise<SelectiveWarpStatus> | null = null;
const selectiveHostCounts = new Map<string, number>();

/** Starts WARP in selective-only mode on Android without enabling global WARP. */
export const ensureSelectiveWarp = async (): Promise<SelectiveWarpStatus> => {
  const warpModule = NativeModules.WarpModule;
  if (
    Platform.OS !== 'android' ||
    typeof warpModule?.startSelectiveWarp !== 'function'
  ) {
    return {running: false};
  }
  if (!activeSelectiveStartPromise) {
    let pending: Promise<SelectiveWarpStatus>;
    pending = (async (): Promise<SelectiveWarpStatus> => {
      try {
        return await warpModule.startSelectiveWarp();
      } catch (e) {
        console.warn('[WARP] Selective WARP start failed:', e);
        return {running: false};
      }
    })().finally(() => {
      if (activeSelectiveStartPromise === pending) {
        activeSelectiveStartPromise = null;
      }
    });
    activeSelectiveStartPromise = pending;
  }
  return await activeSelectiveStartPromise;
};

/**
 * Starts selective WARP (without turning global WARP on) and pins `rawUrl`'s
 * hostname so ExoPlayer / OkHttp routes only matching plugin traffic through
 * WARP. Returns an idempotent release function.
 */
export const acquireSelectiveWarpHost = async (
  rawUrl?: string | null,
): Promise<() => void> => {
  const warpModule = NativeModules.WarpModule;
  const host = extractWarpHostname(rawUrl);
  if (
    !host ||
    Platform.OS !== 'android' ||
    typeof warpModule?.registerSelectiveWarpHost !== 'function'
  ) {
    return () => {};
  }
  const status = await ensureSelectiveWarp();
  if (!status.running || !status.port) {
    return () => {};
  }
  const prev = selectiveHostCounts.get(host) ?? 0;
  selectiveHostCounts.set(host, prev + 1);
  if (prev === 0) {
    warpModule.registerSelectiveWarpHost(host);
  }
  let released = false;
  return () => {
    if (released) {
      return;
    }
    released = true;
    const count = (selectiveHostCounts.get(host) ?? 1) - 1;
    if (count <= 0) {
      selectiveHostCounts.delete(host);
      warpModule.unregisterSelectiveWarpHost?.(host);
    } else {
      selectiveHostCounts.set(host, count);
    }
  };
};
