import {QueryClient} from '@tanstack/react-query';
import {
  buildHomeCatalogQueryKey,
  buildHomeDataCacheKey,
  buildHomeDataQueryKey,
} from '../src/lib/homeCacheKeys';

const mockCache = new Map<string, string>();
jest.mock('../src/lib/storage', () => ({
  cacheStorage: {
    getString: (k: string) => mockCache.get(k),
    setString: (k: string, v: string) => mockCache.set(k, v),
  },
}));
jest.mock('../src/lib/tv/performance', () => ({isLowMemoryTV: false}));

const mockGetCatalog = jest.fn();
const mockGetPosts = jest.fn();
jest.mock('../src/lib/services/ProviderManager', () => ({
  providerManager: {
    getCatalog: (...args: any[]) => mockGetCatalog(...args),
    getPosts: (...args: any[]) => mockGetPosts(...args),
  },
}));

const mockAppStateListeners = new Set<(state: string) => void>();
jest.mock('react-native', () => ({
  AppState: {
    currentState: 'active',
    addEventListener: jest.fn((_event: string, cb: (state: string) => void) => {
      mockAppStateListeners.add(cb);
      return {remove: () => mockAppStateListeners.delete(cb)};
    }),
  },
  Image: {prefetch: jest.fn(() => Promise.resolve(true))},
}));

import {
  isProviderHomeCached,
  prefetchProviderHomeData,
  recordRecentProvider,
  resetPrefetchStateForTests,
  scheduleBackgroundProviderPrefetch,
} from '../src/lib/services/providerPrefetchService';

const makeProvider = (value: string, extra: Record<string, any> = {}) =>
  ({
    value,
    display_name: value,
    version: '1.0',
    type: 'global',
    installed: true,
    disabled: false,
    icon: '',
    source: {author: 'Zenda-Cross', url: 'https://example.com'},
    ...extra,
  }) as any;

describe('providerPrefetchService', () => {
  beforeEach(() => {
    mockCache.clear();
    resetPrefetchStateForTests();
    jest.clearAllMocks();
  });

  it('uses the exact same query and MMKV cache keys as useHomePageData', async () => {
    const provider = makeProvider('castle');
    const qc = new QueryClient();
    mockGetCatalog.mockResolvedValue([
      {title: 'Trending', filter: 'trending'},
      {title: 'Movies', filter: 'movies'},
      {title: 'Series', filter: 'series'},
    ]);
    mockGetPosts.mockImplementation(async ({filter}: {filter: string}) => [
      {title: `Item ${filter}`, link: `https://example.com/${filter}`, image: 'https://img.example/a.jpg'},
    ]);

    const ok = await prefetchProviderHomeData(provider, qc);
    expect(ok).toBe(true);
    expect(qc.getQueryData(buildHomeCatalogQueryKey(provider))).toHaveLength(3);
    const cached = qc.getQueryData<any[]>(buildHomeDataQueryKey(provider));
    expect(cached).toHaveLength(3);
    expect(cached?.[0].Posts[0].title).toBe('Item trending');
    expect(cached?.[1].Posts[0].title).toBe('Item movies');
    expect(cached?.[2].isLoading).toBe(true);
    expect(mockCache.has(buildHomeDataCacheKey(provider))).toBe(true);
  });

  it('skips hidden adult and disabled providers', async () => {
    const qc = new QueryClient();
    expect(
      await prefetchProviderHomeData(makeProvider('adult1', {adult: true}), qc, {hideAdult: true}),
    ).toBe(false);
    expect(
      await prefetchProviderHomeData(makeProvider('off', {disabled: true}), qc),
    ).toBe(false);
    expect(mockGetCatalog).not.toHaveBeenCalled();
  });

  it('never clobbers a richer existing MMKV snapshot with a partial prefetch', async () => {
    const provider = makeProvider('movieBoxWeb');
    const rich = [
      {title: 'A', filter: 'a', Posts: [{title: '1', link: '1', image: ''}]},
      {title: 'B', filter: 'b', Posts: [{title: '2', link: '2', image: ''}]},
      {title: 'C', filter: 'c', Posts: [{title: '3', link: '3', image: ''}]},
    ];
    mockCache.set(buildHomeDataCacheKey(provider), JSON.stringify(rich));
    mockGetCatalog.mockResolvedValue([
      {title: 'A', filter: 'a'},
      {title: 'B', filter: 'b'},
      {title: 'C', filter: 'c'},
    ]);
    mockGetPosts.mockResolvedValue([{title: '1', link: '1', image: ''}]);

    const qc = new QueryClient();
    await prefetchProviderHomeData(provider, qc, {maxRows: 2});
    const stored = JSON.parse(mockCache.get(buildHomeDataCacheKey(provider))!);
    expect(stored.filter((r: any) => !r.isLoading)).toHaveLength(3);
  });

  it('applies failure backoff cooldown when a provider returns no data', async () => {
    const provider = makeProvider('flaky');
    const qc = new QueryClient();
    mockGetCatalog.mockResolvedValue([{title: 'Home', filter: 'home'}]);
    mockGetPosts.mockRejectedValue(new Error('timeout'));

    expect(await prefetchProviderHomeData(provider, qc, {now: 1000})).toBe(false);
    expect(await prefetchProviderHomeData(provider, qc, {now: 2000})).toBe(false);
    expect(mockGetPosts).toHaveBeenCalledTimes(1);
    expect(await prefetchProviderHomeData(provider, qc, {now: 1000 + 10 * 60 * 1000 + 1})).toBe(false);
    // Catalog stays cached inside React Query while posts retry after cooldown expires.
    expect(mockGetCatalog).toHaveBeenCalledTimes(1);
    expect(mockGetPosts).toHaveBeenCalledTimes(2);
  });

  it('tracks MRU providers, reports cache readiness, and aborts on background', async () => {
    const p1 = makeProvider('castle');
    const p2 = makeProvider('movieBoxWeb');
    const qc = new QueryClient();
    expect(isProviderHomeCached(p2, qc)).toBe(false);
    recordRecentProvider(p2.value);
    mockCache.set(
      buildHomeDataCacheKey(p2),
      JSON.stringify([{title: 'Top', filter: 'top', Posts: [{title: 'X', link: 'x', image: ''}]}]),
    );
    expect(isProviderHomeCached(p2, qc)).toBe(true);

    const cancel = scheduleBackgroundProviderPrefetch({
      activeProviderValue: 'hdhub4u',
      providers: [p1, p2],
      queryClient: qc,
      delayMs: 5000,
    });
    expect(mockAppStateListeners.size).toBe(1);
    mockAppStateListeners.forEach(cb => cb('background'));
    cancel();
    resetPrefetchStateForTests();
    expect(mockAppStateListeners.size).toBe(0);
  });
});
