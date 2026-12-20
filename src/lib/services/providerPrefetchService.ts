import {AppState, Image} from 'react-native';
import type {QueryClient} from '@tanstack/react-query';
import {
  HOME_CACHE_GC_MS,
  HOME_CATALOG_STALE_MS,
  buildHomeCatalogQueryKey,
  buildHomeDataCacheKey,
  buildHomeDataQueryKey,
  normalizeHomePosts,
  parseCachedHomeData,
} from '../homeCacheKeys';
import type {HomePageData} from '../getHomepagedata';
import {effectiveProviderFilters} from '../feed/feedTypes';
import {canBrowseProviderOnHome} from '../providers/capabilities';
import {cacheStorage} from '../storage';
import type {ProviderExtension} from '../storage/extensionStorage';
import {isLowMemoryTV} from '../tv/performance';
import {queryClient as defaultQueryClient} from '../client';

const MAX_PREFETCH_PROVIDERS = 6;
const INITIAL_SWEEP_DELAY_MS = 4500;
const INTER_PROVIDER_DELAY_MS = isLowMemoryTV ? 1500 : 650;
const FAILURE_BACKOFF_MS = 10 * 60 * 1000;
const PREFETCH_ROWS_LIMIT = isLowMemoryTV ? 1 : 2;
const PREFETCH_POSTS_CAP = isLowMemoryTV ? 15 : 24;
const PREFETCH_HERO_IMAGES = isLowMemoryTV ? 0 : 2;

const pauseReasons = new Set<string>();
const failureCooldowns = new Map<string, number>();
const RECENT_PROVIDERS_KEY = 'cinewave:recent-providers:v1';
const MAX_RECENT_PROVIDERS = 12;
let activeAbort: AbortController | null = null;
let sweepTimer: ReturnType<typeof setTimeout> | null = null;
let sweepRunning = false;
let appStateSub: {remove?: () => void} | null = null;

function ensureAppStateListener(): void {
  if (appStateSub || typeof AppState?.addEventListener !== 'function') {
    return;
  }
  appStateSub = AppState.addEventListener('change', nextState => {
    if (nextState !== 'active') {
      cancelBackgroundProviderPrefetch();
    }
  });
}

function getRecentProviders(): string[] {
  try {
    const raw = cacheStorage.getString(RECENT_PROVIDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function recordRecentProvider(providerValue: string): void {
  if (!providerValue) return;
  try {
    const current = getRecentProviders().filter(v => v !== providerValue);
    const next = [providerValue, ...current].slice(0, MAX_RECENT_PROVIDERS);
    cacheStorage.setString(RECENT_PROVIDERS_KEY, JSON.stringify(next));
  } catch {
    // Non-critical preference write.
  }
}

export function isProviderHomeCached(
  provider: ProviderExtension,
  queryClient: QueryClient = defaultQueryClient,
): boolean {
  if (!provider?.value) return false;
  const queryKey = buildHomeDataQueryKey(provider);
  const existing = queryClient.getQueryData<HomePageData[]>(queryKey);
  if (existing?.some(row => !row.isLoading && row.Posts.length > 0)) {
    return true;
  }
  const stored = parseCachedHomeData(cacheStorage?.getString?.(buildHomeDataCacheKey(provider)));
  return Boolean(stored?.some(row => !row.isLoading && row.Posts.length > 0));
}

const providerKey = (provider: ProviderExtension): string =>
  `${provider.source?.author || ''}:${provider.value}:${provider.version}`;

const delay = (ms: number, signal?: AbortSignal): Promise<void> =>
  new Promise(resolve => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener?.('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener?.('abort', onAbort, {once: true});
  });

export function setBackgroundPrefetchPaused(reason: string, paused: boolean): void {
  if (paused) {
    pauseReasons.add(reason);
    cancelBackgroundProviderPrefetch();
  } else {
    pauseReasons.delete(reason);
  }
}

export function isBackgroundPrefetchPaused(): boolean {
  return pauseReasons.size > 0 || AppState.currentState !== 'active';
}

export function cancelBackgroundProviderPrefetch(): void {
  if (sweepTimer) {
    clearTimeout(sweepTimer);
    sweepTimer = null;
  }
  if (activeAbort) {
    activeAbort.abort();
    activeAbort = null;
  }
  sweepRunning = false;
}

export function resetPrefetchStateForTests(): void {
  cancelBackgroundProviderPrefetch();
  pauseReasons.clear();
  failureCooldowns.clear();
  appStateSub?.remove?.();
  appStateSub = null;
}

export interface PrefetchOptions {
  hideAdult?: boolean;
  maxRows?: number;
  now?: number;
  prefetchImages?: boolean;
  signal?: AbortSignal;
}

/**
 * Warms a single provider's catalog and top Home rows into React Query + MMKV
 * without clobbering any fuller cached snapshot already stored on disk.
 */
export async function prefetchProviderHomeData(
  provider: ProviderExtension,
  queryClient: QueryClient = defaultQueryClient,
  options: PrefetchOptions = {},
): Promise<boolean> {
  if (
    !provider?.value ||
    provider.disabled ||
    !canBrowseProviderOnHome(provider) ||
    (options.hideAdult && provider.adult === true)
  ) {
    return false;
  }

  const now = options.now ?? Date.now();
  const key = providerKey(provider);
  const cooldownUntil = failureCooldowns.get(key) ?? 0;
  if (cooldownUntil > now) {
    return false;
  }

  const queryKey = buildHomeDataQueryKey(provider);
  const catalogKey = buildHomeCatalogQueryKey(provider);
  const cacheKey = buildHomeDataCacheKey(provider);
  const existingState = queryClient.getQueryState<HomePageData[]>(queryKey);
  if (
    existingState?.data?.length &&
    !existingState.data.some(row => row.isLoading) &&
    existingState.dataUpdatedAt > now - HOME_CATALOG_STALE_MS
  ) {
    return true;
  }

  const maxRows = options.maxRows ?? PREFETCH_ROWS_LIMIT;
  const signal = options.signal;
  if (signal?.aborted) return false;

  try {
    const {providerManager} = require('./ProviderManager') as typeof import('./ProviderManager');
    const catalogs = await queryClient.fetchQuery({
      queryKey: catalogKey,
      queryFn: ({signal: reqSignal}) =>
        providerManager.getCatalog({
          providerValue: provider.value,
          signal: reqSignal,
        }),
      staleTime: HOME_CATALOG_STALE_MS,
      gcTime: HOME_CACHE_GC_MS,
    });
    if (signal?.aborted || !Array.isArray(catalogs) || catalogs.length === 0) {
      return false;
    }

    const targets = catalogs.slice(0, maxRows);
    const loadedRows: HomePageData[] = [];
    for (const catalog of targets) {
      if (signal?.aborted) return false;
      try {
        const filters = effectiveProviderFilters(catalog.customFilters, undefined);
        const posts = await providerManager.getPosts({
          filter: catalog.filter,
          page: 1,
          providerValue: provider.value,
          ...(filters ? {filters: filters as Record<string, unknown>} : {}),
          signal: signal ?? new AbortController().signal,
        });
        if (signal?.aborted) return false;
        loadedRows.push({
          title: catalog.title,
          filter: catalog.filter,
          Posts: posts.slice(0, PREFETCH_POSTS_CAP),
        });
      } catch (rowError) {
        if (signal?.aborted || (rowError instanceof Error && rowError.name === 'AbortError')) {
          return false;
        }
      }
    }

    if (loadedRows.length === 0) {
      failureCooldowns.set(key, now + FAILURE_BACKOFF_MS);
      return false;
    }

    const normalized = normalizeHomePosts(loadedRows);
    const isComplete = normalized.length >= catalogs.length;
    const mergedRows: HomePageData[] = catalogs.map(catalog => {
      const hit = normalized.find(row => row.filter === catalog.filter);
      return hit ?? {title: catalog.title, filter: catalog.filter, Posts: [], isLoading: true};
    });

    // Only write to React Query if current cache isn't already richer/complete.
    const latest = queryClient.getQueryData<HomePageData[]>(queryKey);
    const latestLoadedCount = (latest ?? []).filter(row => !row.isLoading && row.Posts.length > 0).length;
    if (normalized.length >= latestLoadedCount) {
      // Partial prefetches stay stale (updatedAt: 0) so switching renders instantly
      // from cache while remaining categories stream in transparently.
      queryClient.setQueryData(
        queryKey,
        mergedRows,
        isComplete ? undefined : {updatedAt: 0},
      );
    }

    // Never overwrite a richer persisted MMKV cache with a partial prefetch.
    const stored = parseCachedHomeData(cacheStorage.getString(cacheKey));
    const storedLoadedCount = (stored ?? []).filter(row => !row.isLoading && row.Posts.length > 0).length;
    if (!stored || normalized.length > storedLoadedCount || (isComplete && normalized.length >= storedLoadedCount)) {
      cacheStorage.setString(cacheKey, JSON.stringify(mergedRows));
    }

    const shouldPrefetchImages =
      (options.prefetchImages ?? PREFETCH_HERO_IMAGES > 0) &&
      !isLowMemoryTV &&
      typeof Image?.prefetch === 'function';
    if (shouldPrefetchImages) {
      const urls = normalized
        .flatMap(row => row.Posts)
        .map(post => post.image)
        .filter((uri): uri is string => typeof uri === 'string' && /^https?:\/\//.test(uri))
        .slice(0, PREFETCH_HERO_IMAGES);
      urls.forEach(uri => {
        Image.prefetch(uri).catch(() => {});
      });
    }

    failureCooldowns.delete(key);
    return true;
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      return false;
    }
    failureCooldowns.set(key, now + FAILURE_BACKOFF_MS);
    return false;
  }
}

/**
 * Schedules a low-priority sequential background warm-up across installed
 * non-active providers so switching plugins feels instantaneous on all devices.
 */
export function scheduleBackgroundProviderPrefetch({
  activeProviderValue,
  providers,
  queryClient = defaultQueryClient,
  hideAdult = false,
  delayMs = INITIAL_SWEEP_DELAY_MS,
}: {
  activeProviderValue: string;
  providers: ProviderExtension[];
  queryClient?: QueryClient;
  hideAdult?: boolean;
  delayMs?: number;
}): () => void {
  cancelBackgroundProviderPrefetch();
  ensureAppStateListener();

  const recentOrder = getRecentProviders();
  const recentRank = new Map(recentOrder.map((value, idx) => [value, idx]));

  const queue = providers
    .filter(
      p =>
        p?.value &&
        p.value !== activeProviderValue &&
        !p.disabled &&
        canBrowseProviderOnHome(p) &&
        (!hideAdult || p.adult !== true),
    )
    .sort((a, b) => {
      const ra = recentRank.has(a.value) ? (recentRank.get(a.value) as number) : Number.MAX_SAFE_INTEGER;
      const rb = recentRank.has(b.value) ? (recentRank.get(b.value) as number) : Number.MAX_SAFE_INTEGER;
      return ra - rb;
    })
    .slice(0, MAX_PREFETCH_PROVIDERS);

  if (queue.length === 0 || isBackgroundPrefetchPaused()) {
    return () => {};
  }

  const controller = new AbortController();
  activeAbort = controller;

  sweepTimer = setTimeout(async () => {
    sweepTimer = null;
    if (controller.signal.aborted || isBackgroundPrefetchPaused() || sweepRunning) {
      return;
    }
    sweepRunning = true;
    try {
      for (const provider of queue) {
        if (controller.signal.aborted || isBackgroundPrefetchPaused()) {
          break;
        }
        await prefetchProviderHomeData(provider, queryClient, {
          hideAdult,
          signal: controller.signal,
        });
        if (controller.signal.aborted || isBackgroundPrefetchPaused()) {
          break;
        }
        await delay(INTER_PROVIDER_DELAY_MS, controller.signal);
      }
    } finally {
      if (activeAbort === controller) {
        activeAbort = null;
      }
      sweepRunning = false;
    }
  }, delayMs);

  return () => {
    if (activeAbort === controller) {
      cancelBackgroundProviderPrefetch();
    }
  };
}
