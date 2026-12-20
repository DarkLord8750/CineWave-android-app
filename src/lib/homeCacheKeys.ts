import type {FeedCatalogFilters} from './feed/feedTypes';
import type {HomePageData} from './getHomepagedata';
import {deduplicatePosts} from './providers/deduplicatePosts';
import type {ProviderExtension} from './storage/extensionStorage';

export const HOME_CATALOG_STALE_MS = 10 * 60 * 1000;
export const HOME_DATA_STALE_MS = 3 * 60 * 1000;
export const HOME_CACHE_GC_MS = 60 * 60 * 1000;

export function buildHomeDataScope(provider: ProviderExtension): string[] {
  return [
    provider.source?.author || '',
    provider.source?.url || '',
    provider.value,
    provider.version,
  ];
}

export function buildHomeCatalogQueryKey(provider: ProviderExtension): string[] {
  return ['homeCatalog', ...buildHomeDataScope(provider)];
}

export function buildHomeDataQueryKey(
  provider: ProviderExtension,
  rowFilters?: Record<string, FeedCatalogFilters>,
): string[] {
  const scope = buildHomeDataScope(provider);
  const filtersKey = rowFilters ? JSON.stringify(rowFilters) : '';
  return filtersKey ? ['homePageData', ...scope, filtersKey] : ['homePageData', ...scope];
}

export function buildHomeDataCacheKey(
  provider: ProviderExtension,
  rowFilters?: Record<string, FeedCatalogFilters>,
): string {
  const scope = buildHomeDataScope(provider);
  const filtersKey = rowFilters ? JSON.stringify(rowFilters) : '';
  return filtersKey
    ? 'homeData:' + JSON.stringify([...scope, filtersKey])
    : 'homeData:' + JSON.stringify(scope);
}

export function normalizeHomePosts(data: HomePageData[]): HomePageData[] {
  return data.map(category => ({
    ...category,
    Posts: deduplicatePosts(category.Posts || []),
  }));
}

export function parseCachedHomeData(raw?: string | null): HomePageData[] | undefined {
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as HomePageData[]) : undefined;
  } catch {
    return undefined;
  }
}
