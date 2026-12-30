import {Pressable, ScrollView, View, StyleSheet} from 'react-native';
import {tvScrollAnimationEnabled} from '../lib/tv/performance';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import Slider from '../components/Slider';
import useTitlePreviewStore from '../lib/zustand/titlePreviewStore';
import ScreenSafeArea from '../components/ui/ScreenSafeArea';
import React, {useEffect, useState, useRef, useCallback, useMemo} from 'react';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {SearchStackParamList} from '../App';
import {providerManager} from '../lib/services/ProviderManager';
import {useSearchableStreamingProviders} from '../lib/hooks/useVisibleProviders';
import useContentStore from '../lib/zustand/contentStore';
import AppText from '../components/ui/Text';
import LoadingIndicator from '../components/ui/LoadingIndicator';
import IconButton from '../components/ui/IconButton';
import Button from '../components/ui/Button';
import SearchField from '../components/ui/SearchField';
import {TVFocusGuide, TVFocusable} from '../components/tv';
import {isTV} from '../lib/tv';
import {useResponsiveLayout} from '../lib/layout/responsive';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import {runProviderSearches} from '../lib/search/runProviderSearches';
import {rankSearchGroups, type SearchMatchTier} from '../lib/search/searchRanking';
import type {ProviderExtension} from '../lib/storage/extensionStorage';
import {useFloatingTabBarInset} from '../components/navigation/FloatingTabBarInsetContext';

type Props = NativeStackScreenProps<SearchStackParamList, 'SearchResults'>;
type FilterMode = 'all' | 'exact' | 'similar';

interface SearchPageData {
  title: string;
  Posts: any[];
  filter: string;
  providerValue: string;
  value: string;
  name: string;
}

// The selected provider is searched first, the rest in installed order.
const activeFirst = (providers: ProviderExtension[]) => {
  const active = useContentStore.getState().provider?.value;
  return [
    ...providers.filter(p => p.value === active),
    ...providers.filter(p => p.value !== active),
  ];
};

const MATCH_BADGE_LABELS: Partial<Record<SearchMatchTier, string>> = {
  exact: 'Exact Match',
  strong: 'Close Match',
};

interface SearchProviderRowProps {
  title: string;
  posts: any[];
  filter: string;
  providerValue: string;
  isLoading: boolean;
  error?: string;
  tier?: SearchMatchTier;
}

const SearchProviderRow = React.memo(function SearchProviderRow({
  title,
  posts,
  filter,
  providerValue,
  isLoading,
  error,
  tier,
}: SearchProviderRowProps) {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const badgeLabel = tier ? MATCH_BADGE_LABELS[tier] : undefined;
  return (
    <View>
      {badgeLabel && posts.length > 0 ? (
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.matchBadge,
              {
                backgroundColor:
                  tier === 'exact'
                    ? isLight
                      ? 'rgba(20, 20, 24, 0.12)'
                      : 'rgba(255, 255, 255, 0.16)'
                    : isLight
                      ? 'rgba(20, 20, 24, 0.06)'
                      : 'rgba(255, 255, 255, 0.08)',
                borderColor:
                  tier === 'exact'
                    ? isLight
                      ? 'rgba(20, 20, 24, 0.28)'
                      : 'rgba(255, 255, 255, 0.34)'
                    : colors.outlineVariant,
              },
            ]}>
            <MaterialCommunityIcons
              name={tier === 'exact' ? 'check-decagram' : 'star-outline'}
              size={13}
              color={
                tier === 'exact'
                  ? isLight
                    ? '#141418'
                    : '#FFFFFF'
                  : colors.onSurfaceVariant
              }
            />
            <AppText
              role="labelSmall"
              style={{
                color:
                  tier === 'exact'
                    ? isLight
                      ? '#141418'
                      : '#FFFFFF'
                    : colors.onSurfaceVariant,
                fontWeight: '600',
              }}>
              {badgeLabel}
            </AppText>
          </View>
        </View>
      ) : null}
      <Slider
        isLoading={isLoading}
        title={title}
        posts={posts}
        filter={filter}
        providerValue={providerValue}
        isSearch={true}
        error={error}
        enableHoldPreview
      />
    </View>
  );
});

const SearchResults = ({route, navigation}: Props): React.ReactElement => {
  const holdPreviewActive = useTitlePreviewStore(
    state => state.activePreview?.dismissOnRelease === true,
  );
  const colors = useM3Colors();
  const layout = useResponsiveLayout();
  const floatingTabBarInset = useFloatingTabBarInset();
  const storeProviders = useSearchableStreamingProviders();
  // Reordering providers in the drawer makes a new array with the same
  // providers. Only a real install or removal should restart the searches.
  const providersKey = storeProviders.map(p => p.value).sort().join('|');
  const installedProviders = useMemo(() => storeProviders, [providersKey]);
  const [searchData, setSearchData] = useState<SearchPageData[]>([]);
  const [emptyResults, setEmptyResults] = useState<SearchPageData[]>([]);
  const [showEmptyResults, setShowEmptyResults] = useState(false);
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [editQuery, setEditQuery] = useState(route.params.filter);

  useEffect(() => setEditQuery(route.params.filter), [route.params.filter]);

  const submitEditedSearch = useCallback(() => {
    const query = editQuery.trim();
    if (query && query !== route.params.filter) {
      navigation.setParams({filter: query});
    }
  }, [editQuery, navigation, route.params.filter]);

  const trueLoading = useMemo(
    () =>
      installedProviders.map(item => ({
        name: item.display_name,
        value: item.value,
        isLoading: true,
        error: undefined as string | undefined,
      })),
    [installedProviders],
  );

  const [loading, setLoading] = useState(trueLoading);
  const abortController = useRef<AbortController | null>(null);

  const searchDataRef = useRef<SearchPageData[]>([]);
  const emptyResultsRef = useRef<SearchPageData[]>([]);

  const updateSearchData = useCallback((newData: SearchPageData) => {
    searchDataRef.current = [...searchDataRef.current, newData];
    setSearchData(searchDataRef.current);
  }, []);

  const updateEmptyResults = useCallback((newData: SearchPageData) => {
    emptyResultsRef.current = [...emptyResultsRef.current, newData];
    setEmptyResults(emptyResultsRef.current);
  }, []);

  const updateLoading = useCallback(
    (value: string, updates: Partial<{isLoading: boolean; error: string}>) => {
      setLoading(prev =>
        prev.map(i => (i.value === value ? {...i, ...updates} : i)),
      );
    },
    [],
  );

  const settledCount = useMemo(
    () => loading.filter(i => !i.isLoading).length,
    [loading],
  );
  const isAllLoaded = useMemo(
    () => loading.every(i => !i.isLoading),
    [loading],
  );

  const failed = useMemo(() => loading.filter(i => i.error), [loading]);

  const searchProviders = useCallback(
    (providers: ProviderExtension[], signal: AbortSignal) =>
      runProviderSearches({
        providers: activeFirst(providers),
        signal,
        search: (item, providerSignal) =>
          providerManager.getSearchPosts({
            searchQuery: route.params.filter,
            page: 1,
            providerValue: item.value,
            signal: providerSignal,
          }),
        onSettled: (item, outcome) => {
          if ('error' in outcome) {
            console.error(
              `Error fetching data for ${item.display_name}:`,
              outcome.error,
            );
            updateLoading(item.value, {isLoading: false, error: outcome.error});
            return;
          }
          const newData = {
            title: item.display_name,
            Posts: outcome.posts,
            filter: route.params.filter,
            providerValue: item.value,
            value: item.value,
            name: item.display_name,
          };
          if (newData.Posts.length > 0) {
            updateSearchData(newData);
          } else {
            updateEmptyResults(newData);
          }
          updateLoading(item.value, {isLoading: false});
        },
      }),
    [route.params.filter, updateSearchData, updateEmptyResults, updateLoading],
  );

  const retryFailed = useCallback(() => {
    const signal = abortController.current?.signal;
    if (!signal) return;
    const values = new Set(failed.map(i => i.value));
    failed.forEach(i =>
      updateLoading(i.value, {isLoading: true, error: undefined}),
    );
    searchProviders(
      installedProviders.filter(p => values.has(p.value)),
      signal,
    );
  }, [failed, installedProviders, searchProviders, updateLoading]);

  useEffect(() => {
    if (abortController.current) {
      abortController.current.abort();
    }

    abortController.current = new AbortController();
    const signal = abortController.current.signal;

    searchDataRef.current = [];
    emptyResultsRef.current = [];
    setSearchData([]);
    setEmptyResults([]);
    setShowEmptyResults(false);
    setFilterMode('all');
    setLoading(trueLoading);

    searchProviders(installedProviders, signal);

    return () => {
      if (abortController.current) {
        abortController.current.abort();
        abortController.current = null;
      }
    };
  }, [route.params.filter, installedProviders]);

  const loadingByProvider = useMemo(() => {
    const map: Record<string, {isLoading: boolean; error?: string}> = {};
    for (const item of loading) {
      map[item.value] = item;
    }
    return map;
  }, [loading]);

  // Rank posts inside each provider AND rank provider rows dynamically so
  // exact matches always rise to the very top, even from slower providers.
  const rankedData = useMemo(
    () => rankSearchGroups(route.params.filter, searchData),
    [route.params.filter, searchData],
  );

  const exactSourceCount = useMemo(
    () => rankedData.filter(g => g.exactCount > 0).length,
    [rankedData],
  );
  const similarSourceCount = useMemo(
    () => rankedData.filter(g => g.exactCount === 0).length,
    [rankedData],
  );

  const visibleRankedData = useMemo(() => {
    if (filterMode === 'exact') {
      return rankedData.filter(g => g.exactCount > 0);
    }
    if (filterMode === 'similar') {
      return rankedData.filter(g => g.exactCount === 0);
    }
    return rankedData;
  }, [filterMode, rankedData]);

  const searchSliders = useMemo(
    () =>
      visibleRankedData.map(item => {
        const state = loadingByProvider[item.providerValue];
        return (
          <SearchProviderRow
            key={`${item.providerValue}-data`}
            title={item.name}
            posts={item.Posts}
            filter={route.params.filter}
            providerValue={item.providerValue}
            isLoading={state?.isLoading || false}
            error={state?.error}
            tier={item.tier}
          />
        );
      }),
    [visibleRankedData, loadingByProvider, route.params.filter],
  );

  const emptySliders = useMemo(
    () =>
      emptyResults.map(item => {
        const state = loadingByProvider[item.providerValue];
        return (
          <SearchProviderRow
            key={`${item.providerValue}-empty`}
            title={item.name}
            posts={item.Posts}
            filter={route.params.filter}
            providerValue={item.providerValue}
            isLoading={state?.isLoading || false}
            error={state?.error}
          />
        );
      }),
    [emptyResults, loadingByProvider, route.params.filter],
  );

  const emptyPosts: any[] = useMemo(() => [], []);

  const failedSliders = useMemo(
    () =>
      failed.map(item => (
        <SearchProviderRow
          key={`${item.value}-failed`}
          title={item.name}
          posts={emptyPosts}
          filter={route.params.filter}
          providerValue={item.value}
          isLoading={item.isLoading}
          error={item.error}
        />
      )),
    [failed, emptyPosts, route.params.filter],
  );

  const EmptyResultsButton = isTV ? TVFocusable : Pressable;
  const emptyCount = emptyResults.length + failed.length;
  const statusSummary = !isAllLoaded
    ? `Searching ${settledCount}/${loading.length} sources…`
    : exactSourceCount > 0
      ? `${rankedData.length} sources · ${exactSourceCount} exact match${exactSourceCount === 1 ? '' : 'es'}`
      : `${rankedData.length} source${rankedData.length === 1 ? '' : 's'} with similar results`;

  return (
    <ScreenSafeArea className="h-full w-full bg-m3-background">
      <ScrollView
        scrollEnabled={!holdPreviewActive}
        scrollAnimationEnabled={tvScrollAnimationEnabled}
        showsVerticalScrollIndicator={false}>
        <View className="mt-6 px-4 flex flex-row items-center gap-x-3">
          {isTV ? (
            <TVFocusable
              accessibilityLabel="Go back"
              accessibilityRole="button"
              hasTVPreferredFocus
              focusScale={1}
              borderRadius={12}
              style={styles.tvBackButton}
              onPress={() => navigation.goBack()}>
              <MaterialCommunityIcons
                name="arrow-left"
                size={30}
                color={colors.primary}
              />
            </TVFocusable>
          ) : (
            <IconButton
              icon="arrow-left"
              label="Back"
              onPress={() => navigation.goBack()}
            />
          )}
          <View style={{flex: 1}}>
            <AppText
              role="headlineMediumEmphasized"
              className="text-m3-on-background"
              numberOfLines={1}>
              <AppText
                role="headlineMediumEmphasized"
                style={{color: colors.primary}}>
                "{route?.params?.filter}"
              </AppText>
            </AppText>
            {loading.length > 0 ? (
              <AppText
                role="bodySmall"
                style={{color: colors.onSurfaceVariant, marginTop: 2}}>
                {statusSummary}
              </AppText>
            ) : null}
          </View>
          {!isAllLoaded && (
            <View className="flex justify-center items-center h-12">
              <LoadingIndicator size={26} />
            </View>
          )}
        </View>

        {isTV ? (
          <View style={styles.tvEditRow}>
            <View style={{flex: 1}}>
              <SearchField
                value={editQuery}
                onChangeText={setEditQuery}
                onSubmit={submitEditedSearch}
                placeholder="Edit search"
                hasTVPreferredFocus={false}
              />
            </View>
            <TVFocusable
              accessibilityLabel="Search again"
              accessibilityRole="button"
              focusScale={1}
              borderRadius={12}
              style={[
                styles.tvSearchButton,
                {backgroundColor: colors.primaryContainer},
              ]}
              onPress={submitEditedSearch}>
              <MaterialCommunityIcons
                name="magnify"
                size={26}
                color={colors.onPrimaryContainer}
              />
              <AppText
                role="titleMedium"
                style={{color: colors.onPrimaryContainer}}>
                Search
              </AppText>
            </TVFocusable>
          </View>
        ) : (
          <View style={styles.mobileEditRow}>
            <SearchField
              value={editQuery}
              onChangeText={setEditQuery}
              onSubmit={submitEditedSearch}
              placeholder="Refine search…"
              hasTVPreferredFocus={false}
            />
          </View>
        )}

        {rankedData.length > 0 && exactSourceCount > 0 && similarSourceCount > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}>
            {(
              [
                {key: 'all', label: `All (${rankedData.length})`},
                {key: 'exact', label: `Exact (${exactSourceCount})`},
                {key: 'similar', label: `Similar (${similarSourceCount})`},
              ] as const
            ).map(chip => {
              const selected = filterMode === chip.key;
              return (
                <Pressable
                  key={chip.key}
                  accessibilityRole="button"
                  accessibilityState={{selected}}
                  onPress={() => setFilterMode(chip.key)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: selected
                        ? isLightHex(colors.background)
                          ? '#141418'
                          : '#FFFFFF'
                        : colors.surfaceContainerHigh,
                      borderColor: selected
                        ? isLightHex(colors.background)
                          ? '#141418'
                          : '#FFFFFF'
                        : colors.outlineVariant,
                    },
                  ]}>
                  <AppText
                    role="labelMediumEmphasized"
                    style={{
                      color: selected
                        ? isLightHex(colors.background)
                          ? '#FFFFFF'
                          : '#000000'
                        : colors.onSurface,
                      fontWeight: '600',
                    }}>
                    {chip.label}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {isAllLoaded && failed.length > 0 && (
          <View className="px-4 mt-4">
            <Button variant="tonal" compact onPress={retryFailed}>
              {`Retry failed (${failed.length})`}
            </Button>
          </View>
        )}

        <TVFocusGuide
          autoFocus={false}
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: isTV ? layout.tvContentMaxWidth : layout.detailMaxWidth,
            paddingHorizontal: layout.horizontalPadding,
          }}>
          {searchSliders}
          {emptyCount > 0 && (
            <EmptyResultsButton
              accessibilityRole="button"
              accessibilityLabel={
                showEmptyResults ? 'Hide empty results' : 'Show empty results'
              }
              accessibilityHint="Providers with no results or search errors"
              accessibilityState={{expanded: showEmptyResults}}
              onPress={() => setShowEmptyResults(previous => !previous)}
              style={{
                minHeight: 48,
                padding: 14,
                marginVertical: 12,
                borderRadius: 16,
                backgroundColor: colors.surfaceContainer,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
              }}>
              <AppText role="labelLarge" style={{flex: 1, color: colors.primary}}>
                {showEmptyResults ? 'Hide empty results' : 'Show empty results'} (
                {emptyCount})
              </AppText>
              <MaterialCommunityIcons
                name={showEmptyResults ? 'chevron-up' : 'chevron-down'}
                size={24}
                color={colors.primary}
              />
            </EmptyResultsButton>
          )}
          {showEmptyResults && (
            <>
              {emptySliders}
              {failedSliders}
            </>
          )}
        </TVFocusGuide>

        {isAllLoaded && searchData.every(d => !d.Posts || d.Posts.length === 0) && (
          <View className="items-center justify-center py-20 px-8">
            <AppText
              role="titleLargeEmphasized"
              className="text-center text-m3-on-surface-variant">
              {failed.length > 0 && failed.length === loading.length
                ? 'Could not search for'
                : 'No results found for'}{' '}
              "{route?.params?.filter}"
            </AppText>
            {failed.length > 0 && (
              <AppText
                role="bodyMedium"
                className="mt-2 text-center text-m3-on-surface-variant">
                {failed.length === 1
                  ? '1 source failed to search.'
                  : `${failed.length} sources failed to search.`}
              </AppText>
            )}
          </View>
        )}
        <View style={{height: 64 + floatingTabBarInset}} />
      </ScrollView>
    </ScreenSafeArea>
  );
};

export default SearchResults;

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: -10,
    zIndex: 2,
  },
  matchBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  mobileEditRow: {
    paddingHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
  },
  filterChipsRow: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
    gap: 8,
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tvBackButton: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  tvEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    marginTop: 20,
    marginBottom: 8,
  },
  tvSearchButton: {
    minWidth: 160,
    height: 64,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
