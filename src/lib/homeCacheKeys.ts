import type {FeedCatalogFilters} from './feed/feedTypes';
import type {HomePageData} from './getHomepagedata';
import {deduplicatePosts} from './providers/deduplicatePosts';
import type {Post} from './providers/types';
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

/** Normalized title signature used to catch duplicates with distinct mirror URLs. */
export function normalizePostTitleKey(title?: string): string {
  const cleaned = (title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
  return cleaned.length >= 3 ? cleaned : '';
}

function getPostIdentityKeys(post: Post): {linkKey: string; titleKey: string} {
  return {
    linkKey: post.link ? JSON.stringify([post.provider || '', post.link]) : '',
    titleKey: normalizePostTitleKey(post.title),
  };
}

/**
 * Deduplicates posts both within each row AND across Home rows so back-to-back
 * categories never repeat the same titles. Rows that end up with zero unique
 * items (once finished loading and without errors) are omitted cleanly.
 */
export function normalizeHomePosts(data: HomePageData[]): HomePageData[] {
  const seenLinks = new Set<string>();
  const seenTitles = new Set<string>();
  const result: HomePageData[] = [];

  for (const category of data) {
    const intraDeduped = deduplicatePosts(category.Posts || []);
    const uniquePosts: Post[] = [];

    for (const post of intraDeduped) {
      const {linkKey, titleKey} = getPostIdentityKeys(post);
      if ((linkKey && seenLinks.has(linkKey)) || (titleKey && seenTitles.has(titleKey))) {
        continue;
      }
      if (linkKey) seenLinks.add(linkKey);
      if (titleKey) seenTitles.add(titleKey);
      uniquePosts.push(post);
    }

    if (
      uniquePosts.length === 0 &&
      !category.isLoading &&
      !category.error &&
      intraDeduped.length > 0
    ) {
      continue;
    }

    result.push({
      ...category,
      Posts: uniquePosts,
    });
  }

  return result;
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
