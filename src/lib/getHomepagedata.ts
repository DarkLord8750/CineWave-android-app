import {Content} from './zustand/contentStore';
import {Catalog, Post} from './providers/types';
import {providerManager} from './services/ProviderManager';
import {throwIfProviderAborted} from './sandbox/abort';
import {effectiveProviderFilters, type FeedCatalogFilters} from './feed/feedTypes';
import {deduplicatePosts} from './providers/deduplicatePosts';
import {normalizePostTitleKey} from './homeCacheKeys';

export interface HomePageData {
  title: string;
  Posts: Post[];
  filter: string;
  error?: string;
  isLoading?: boolean;
}

interface HomeLoadOptions {
  catalogs?: Catalog[];
  previousData?: HomePageData[];
  rowFilters?: Record<string, FeedCatalogFilters>;
  onCategory?: (data: HomePageData[]) => void;
}

const TARGET_UNIQUE_POSTS_PER_ROW = 12;
const MAX_EXTRA_PAGES_PER_ROW = 2;

// Only two visible-priority category jobs run at a time. Publish each result
// independently so a slow category does not hold every completed row hostage.
// When a row returns a real multi-item page that shrinks below the target after
// cross-row deduplication, transparently pull pages 2–3 to fill out the shelf.
export const getHomePageDataOptimized = async (
  activeProvider: Content['provider'],
  signal: AbortSignal,
  options: HomeLoadOptions = {},
): Promise<HomePageData[]> => {
  throwIfProviderAborted(signal);
  const catalogs =
    options.catalogs ??
    (await providerManager.getCatalog({
      providerValue: activeProvider.value,
      signal,
    }));
  throwIfProviderAborted(signal);
  const rows: HomePageData[] = catalogs.map(item => {
    const previous = options.previousData?.find(
      row => row.filter === item.filter,
    );
    return {
      title: item.title,
      filter: item.filter,
      Posts: previous?.Posts ?? [],
      isLoading: !previous || previous.isLoading === true,
    };
  });
  const claimedLinks = new Set<string>();
  const claimedTitles = new Set<string>();
  let cursor = 0;
  let successes = 0;
  const publish = () => {
    throwIfProviderAborted(signal);
    options.onCategory?.([...rows]);
  };
  const registerClaimed = (posts: Post[]) => {
    for (const post of posts) {
      if (post.link) claimedLinks.add(post.link);
      const titleKey = normalizePostTitleKey(post.title);
      if (titleKey) claimedTitles.add(titleKey);
    }
  };
  const countUniqueAgainstClaimed = (posts: Post[]) => {
    const localLinks = new Set<string>();
    const localTitles = new Set<string>();
    let count = 0;
    for (const post of posts) {
      const titleKey = normalizePostTitleKey(post.title);
      if (
        (post.link && (claimedLinks.has(post.link) || localLinks.has(post.link))) ||
        (titleKey && (claimedTitles.has(titleKey) || localTitles.has(titleKey)))
      ) {
        continue;
      }
      if (post.link) localLinks.add(post.link);
      if (titleKey) localTitles.add(titleKey);
      count += 1;
    }
    return count;
  };

  publish();
  const worker = async () => {
    while (cursor < catalogs.length) {
      throwIfProviderAborted(signal);
      const index = cursor++;
      const catalog = catalogs[index];
      try {
        const filters = effectiveProviderFilters(
          catalog.customFilters,
          options.rowFilters?.[catalog.filter],
        );
        const page1 = await providerManager.getPosts({
          filter: catalog.filter,
          page: 1,
          providerValue: activeProvider.value,
          ...(filters ? {filters: filters as Record<string, unknown>} : {}),
          signal,
        });
        throwIfProviderAborted(signal);
        let combined = deduplicatePosts(page1);
        if (page1.length > 0) successes++;

        // Publish page 1 immediately so the shelf renders fast before any extra page fetch.
        rows[index] = {
          title: catalog.title,
          filter: catalog.filter,
          Posts: combined,
        };
        publish();

        // Only paginate further for real multi-item catalogs that fall short of
        // our unique target (prevents unnecessary requests on single-item fixtures).
        if (
          page1.length >= 2 &&
          countUniqueAgainstClaimed(combined) < TARGET_UNIQUE_POSTS_PER_ROW
        ) {
          for (let extra = 1; extra <= MAX_EXTRA_PAGES_PER_ROW; extra++) {
            if (signal.aborted) break;
            if (countUniqueAgainstClaimed(combined) >= TARGET_UNIQUE_POSTS_PER_ROW) {
              break;
            }
            try {
              const nextPage = await providerManager.getPosts({
                filter: catalog.filter,
                page: 1 + extra,
                providerValue: activeProvider.value,
                ...(filters ? {filters: filters as Record<string, unknown>} : {}),
                signal,
              });
              throwIfProviderAborted(signal);
              if (!Array.isArray(nextPage) || nextPage.length === 0) break;
              const prevCount = combined.length;
              combined = deduplicatePosts([...combined, ...nextPage]);
              if (combined.length <= prevCount) break;
              rows[index] = {
                title: catalog.title,
                filter: catalog.filter,
                Posts: combined,
              };
              publish();
            } catch {
              throwIfProviderAborted(signal);
              break;
            }
          }
        }

        registerClaimed(combined);
      } catch (error) {
        throwIfProviderAborted(signal);
        rows[index] = {
          title: catalog.title,
          filter: catalog.filter,
          Posts: rows[index].Posts,
          error:
            error instanceof Error ? error.message : 'Failed to load category',
        };
        publish();
      }
    }
  };
  await Promise.all(Array.from({length: Math.min(2, catalogs.length)}, worker));
  throwIfProviderAborted(signal);
  if (successes === 0) throw new Error('Failed to load any content categories');
  return rows;
};

export const getHomePageData = getHomePageDataOptimized;
