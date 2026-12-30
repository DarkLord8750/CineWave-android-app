import {tvScrollAnimationEnabled} from '../../lib/tv/performance';
import {useStagedHomeRows} from '../../lib/hooks/useStagedHomeRows';
import {scheduleWhenIdle} from '../../lib/performance/idleWork';
import {type ProviderExtension} from '../../lib/storage/extensionStorage';
import {
  beginUIInteraction,
  endUIInteraction,
} from '../../lib/performance/idleWork';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {StatusBar} from 'expo-status-bar';
import {FlashList} from '@shopify/flash-list';
import Slider from '../../components/Slider';
import {canBrowseProviderOnHome} from '../../lib/providers/capabilities';
import {useBrowsingProvider, useHomeInstalledProviders} from '../../lib/hooks/useVisibleProviders';
import useTitlePreviewStore from '../../lib/zustand/titlePreviewStore';
import {effectiveProviderFilters} from '../../lib/feed/feedTypes';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import Animated, {useAnimatedStyle, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import HeroOptimized, {HeroSourcePill} from '../../components/Hero';
import BrandLogo from '../../components/ui/BrandLogo';
import useContentStore from '../../lib/zustand/contentStore';
import useHeroStore from '../../lib/zustand/herostore';
import {syncFromSharedFolder, syncFromSharedFolderIfDue} from '../../lib/sync/syncService';
import {
  useHomePageData,
  getRandomHeroPosts,
  clearHeroCache,
} from '../../lib/hooks/useHomePageData';
import type {HomePageData} from '../../lib/getHomepagedata';
import ProviderDrawer from '../../components/ProviderDrawer';
import ProviderSwitcherSheet from '../../components/ProviderSwitcherSheet';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {HomeStackParamList} from '../../App';
import {Drawer} from 'react-native-drawer-layout';
import {Post, type Catalog} from '../../lib/providers/types';
import type {FeedCatalog, FeedCatalogFilters} from '../../lib/feed/feedTypes';
import {mainStorage, settingsStorage} from '../../lib/storage';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import useThemeStore from '../../lib/zustand/themeStore';
import CatalogEditorModal from '../../components/feed/CatalogEditorModal';
import Tutorial from '../../components/Touturial';
import {QueryErrorBoundary} from '../../components/ErrorBoundary';
import FocusedStatusBar from '../../components/ui/FocusedStatusBar';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {isLightHex} from '../../theme/seeds';
import ContinueWatching from '../../components/ContinueWatching';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';

const PROFILE_IMAGE = require('../../../assets/profile.png');
import StatusBarScrim from '../../components/ui/StatusBarScrim';
import {isTV} from '../../lib/tv/constants';
import {TVFocusGuide} from '../../components/tv/TVFocusGuide';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import {useResponsiveLayout} from '../../lib/layout/responsive';
import {scheduleBackgroundProviderPrefetch} from '../../lib/services/providerPrefetchService';

type Props = NativeStackScreenProps<HomeStackParamList, 'Home'>;

type HomeRow = {
  key: string;
  isLoading: boolean;
  title: string;
  filter: string;
  posts: Post[];
  error?: string;
  deferPosts?: boolean;
};

const EMPTY_POSTS: Post[] = [];
const EMPTY_HOME_DATA: HomePageData[] = [];

const homeRowKey = (row: HomeRow) => row.key;

// TV already uses its own provider modal. Avoid mounting the gesture drawer
// and its animated scrim behind every frame of the catalog.
const HomeDrawer = isTV
  ? ({children}: React.ComponentProps<typeof Drawer>) => <>{children}</>
  : Drawer;

const homeRowType = (row: HomeRow) =>
  row.isLoading ? 'loading' : 'catalog';

// TV focus can only move to rows that are mounted. Keep about two rows ahead
// ready so fast D-pad presses do not run past the rendered content.
const HOME_DRAW_DISTANCE = isTV ? 420 : 250;

const Home = ({navigation}: Props) => {
  const holdPreviewActive = useTitlePreviewStore(state => state.activePreview?.dismissOnRelease === true);
  const colors = useM3Colors();
  const layout = useResponsiveLayout();
  const ThemeBackdrop = useThemeBackdrop();
  const lightSurface = isLightHex(colors?.background);
  const pinned = !isTV;
  const iosBounce = Platform.OS === 'ios' && !isTV;
  const {top} = useSafeAreaInsets();
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileImageOpen, setProfileImageOpen] = useState(false);
  const [headerOnLightCanvas, setHeaderOnLightCanvas] = useState(false);
  const headerOnLight = lightSurface && headerOnLightCanvas;
  const toggleThemeMode = useCallback(() => {
    if (settingsStorage?.isHapticFeedbackEnabled?.()) {
      ReactNativeHapticFeedback.trigger('effectTick', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
    useThemeStore.getState().setMode(lightSurface ? 'dark' : 'light');
  }, [lightSurface]);
  const showMenu = useNavigationPreferencesStore(state => state.showHamburgerMenu ?? true);
  const underlap = useSharedValue(0);
  const overscrollPull = useSharedValue(0);
  const controlStyle = useAnimatedStyle(() => ({transform: [{translateY: underlap.value * 4}]}));
  const overscrollBackdropStyle = useAnimatedStyle(() => ({
    height: overscrollPull.value > 0 ? overscrollPull.value + 44 : 0,
    opacity: overscrollPull.value > 0 ? 1 : 0,
  }));
  const floatingTabBarInset = useFloatingTabBarInset();
  const isFocused = useIsFocused();
  const [statusBarScrimVisible, setStatusBarScrimVisible] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  // Keep Home controls/hero paused until the closing slide completes.
  const [drawerSceneActive, setDrawerSceneActive] = useState(false);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const [pullSpinnerVisible, setPullSpinnerVisible] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const [isAtTop, setIsAtTop] = useState(true);
  const [heroVisible, setHeroVisible] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const showContinueWatching = useNavigationPreferencesStore(
    state => state.showContinueWatching,
  );

  const disableDrawer = useNavigationPreferencesStore(
    state => Boolean(state.disableDrawer),
  );

  const provider = useBrowsingProvider();
  const pendingProvider = React.useRef<ProviderExtension | null>(null);
  const pendingSwitchTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const commitPendingProvider = useCallback(() => {
    if (pendingSwitchTimerRef.current) {
      clearTimeout(pendingSwitchTimerRef.current);
      pendingSwitchTimerRef.current = null;
    }
    if (pendingProvider.current) {
      const selected = pendingProvider.current;
      pendingProvider.current = null;
      useContentStore.getState().setProvider(selected);
    }
  }, []);
  const selectProvider = useCallback(
    (item: ProviderExtension) => {
      pendingProvider.current = item;
      setIsDrawerOpen(false);
      if (pendingSwitchTimerRef.current) {
        clearTimeout(pendingSwitchTimerRef.current);
      }
      // Fallback in case onTransitionEnd does not fire after closing on iOS.
      pendingSwitchTimerRef.current = setTimeout(() => {
        endUIInteraction('home-drawer');
        setDrawerSceneActive(false);
        commitPendingProvider();
      }, 380);
    },
    [commitPendingProvider],
  );
  const finishDrawerTransition = useCallback(
    (closing: boolean) => {
      endUIInteraction('home-drawer');
      if (closing) {
        setIsDrawerOpen(false);
        setDrawerSceneActive(false);
        commitPendingProvider();
      }
    },
    [commitPendingProvider],
  );
  const installedProviders = useHomeInstalledProviders();
  const hasInstalledProviders = useContentStore(state =>
    state.installedProviders.some(canBrowseProviderOnHome),
  );
  const setHeroes = useHeroStore(state => state.setHeroes);
  const homeFiltersStorageKey = provider.value
    ? `home-catalog-filters:${provider.source?.author || ''}:${provider.value}`
    : '';
  const [rowFiltersByProvider, setRowFiltersByProvider] = useState<
    Record<string, Record<string, FeedCatalogFilters>>
  >({});
  const [editingRowCatalog, setEditingRowCatalog] = useState<FeedCatalog>();
  const rowFilters = useMemo(() => {
    if (!homeFiltersStorageKey) return undefined;
    if (rowFiltersByProvider[homeFiltersStorageKey]) {
      return rowFiltersByProvider[homeFiltersStorageKey];
    }
    const stored = mainStorage.getObject?.<Record<string, FeedCatalogFilters>>(
      homeFiltersStorageKey,
    );
    return stored && typeof stored === 'object' ? stored : undefined;
  }, [homeFiltersStorageKey, rowFiltersByProvider]);

  // React Query for home page data with better error handling
  const {
    data: homeData = EMPTY_HOME_DATA,
    isLoading,
    isFetching,
    catalog: skeletonCatalog,
    error,
    refetch,
    // isStale,
  } = useHomePageData({
    provider,
    rowFilters,
    enabled: !!(installedProviders?.length && provider?.value),
  });
  const hideAdultProviders = useNavigationPreferencesStore(
    state => state.hideAdultProviders,
  );

  useEffect(() => {
    if (!isFocused || isFetching || !provider?.value || installedProviders.length <= 1) {
      return;
    }
    return scheduleBackgroundProviderPrefetch({
      activeProviderValue: provider.value,
      providers: installedProviders,
      hideAdult: hideAdultProviders,
    });
  }, [hideAdultProviders, installedProviders, isFetching, isFocused, provider?.value]);

  useEffect(
    () => () => {
      if (pendingSwitchTimerRef.current) {
        clearTimeout(pendingSwitchTimerRef.current);
        pendingSwitchTimerRef.current = null;
      }
      [
        'home-scroll',
        'home-momentum',
        'home-drawer',
        'home-drawer-gesture',
      ].forEach(endUIInteraction);
    },
    [],
  );

  // Memoized scroll handler
  const handleScroll = useCallback((event: any) => {
    const offsetY = event.nativeEvent?.contentOffset?.y ?? 0;
    if (isTV) {
      setHeroVisible(offsetY < 410);
      return;
    }
    if (pinned) {
      underlap.value = Math.max(0, Math.min(offsetY / 48, 1));
      if (iosBounce) {
        overscrollPull.value = offsetY < 0 ? Math.min(-offsetY, 260) : 0;
        setPullSpinnerVisible(offsetY < -28);
      }
    }
    setStatusBarScrimVisible(offsetY > 12);
    setHeaderOnLightCanvas(offsetY > Math.max(80, layout.heroHeight - 100));
    setIsAtTop(offsetY <= 0);
    setHeroVisible(offsetY < layout.heroHeight);
  }, [pinned, iosBounce, underlap, overscrollPull, layout.heroHeight]);

  // Heroes are kept per provider, so a refetch does not pick new ones.
  const heroPosts = useMemo(
    () => (refreshCount >= 0 ? getRandomHeroPosts(homeData, provider?.value) : []),
    [homeData, provider?.value, refreshCount],
  );

  React.useEffect(() => {
    setHeroes(heroPosts);
  }, [heroPosts, setHeroes]);

  useFocusEffect(
    useCallback(() => {
      return scheduleWhenIdle(
        () => (syncFromSharedFolderIfDue ?? syncFromSharedFolder)(),
        1500,
      );
    }, []),
  );

  // Optimized refresh handler
  // Promise chain instead of try/finally: React Compiler skips any component
  // that contains a finally clause.
  const handleRefresh = useCallback(() => {
    setManualRefreshing(true);
    const refresh = async () => {
      // Clear hero cache to get a new random hero on refresh
      clearHeroCache(provider?.value);
      setRefreshCount(count => count + 1);
      await Promise.race([
        Promise.allSettled([
          refetch(),
          syncFromSharedFolder().catch(e =>
            console.warn('[VegaSync] Home refresh sync failed:', e),
          ),
        ]),
        new Promise(resolve => setTimeout(resolve, 10000)),
      ]);
    };
    return refresh()
      .catch(refreshError => {
        console.error('Error refreshing home data:', refreshError);
      })
      .then(() => {
        setTimeout(() => {
          setManualRefreshing(false);
        }, 50);
      });
  }, [refetch, provider.value]);

  // Rows of the vertical list. The list mounts only the rows near the screen,
  // so opening Home no longer builds every catalog row and its posters at once.
  const allRows = useMemo<HomeRow[]>(
    () =>
      isLoading
        ? skeletonCatalog.map((item, index) => ({
            key: JSON.stringify([
              provider.source?.author,
              provider.value,
              item.filter,
              index,
            ]),
            isLoading: true,
            title: item.title,
            filter: item.filter,
            posts: EMPTY_POSTS,
          }))
        : homeData.map((item, index) => ({
            key: JSON.stringify([
              provider.source?.author,
              provider.value,
              item.filter,
              index,
            ]),
            isLoading: !!item.isLoading,
            title: item.title,
            filter: item.filter,
            posts: item.Posts,
            error: item.error,
          })),
    [
      isLoading,
      skeletonCatalog,
      homeData,
      provider.value,
      provider.source?.author,
    ],
  );

  useEffect(() => {
    setSelectedCategory('all');
  }, [provider.value]);

  const rows = useMemo<HomeRow[]>(() => {
    if (selectedCategory === 'all') {
      return allRows;
    }
    const matched = allRows.filter(
      row => (row.filter || row.title) === selectedCategory,
    );
    return matched.length > 0 ? matched : allRows;
  }, [allRows, selectedCategory]);

  const staged = useStagedHomeRows(rows, JSON.stringify([
    provider.source?.author, provider.source?.url, provider.value, provider.version,
  ]), true, isFocused);
  const providerValue = provider?.value;
  const catalogByFilter = useMemo(() => {
    const map = new Map<string, Catalog>();
    for (const entry of skeletonCatalog) {
      map.set(entry.filter, entry);
    }
    return map;
  }, [skeletonCatalog]);
  const openRowFilter = useCallback(
    (entry: Catalog) => {
      if (!providerValue) return;
      setEditingRowCatalog({
        id: `home:${providerValue}:${entry.filter}`,
        name: entry.title,
        service: 'provider',
        source: {
          kind: 'provider-catalog',
          providerValue,
          providerName: provider.display_name || providerValue,
          providerIcon: provider.icon || undefined,
          filter: entry.filter,
          categoryType: 'catalog',
          hero: entry.hero,
          filterConfig: entry.filters,
          customFilters: entry.customFilters,
        },
        filters: rowFilters?.[entry.filter],
        createdAt: 0,
        updatedAt: 0,
      });
    },
    [provider.display_name, provider.icon, providerValue, rowFilters],
  );
  const renderRow = useCallback(
    ({item}: {item: HomeRow}) => {
      const definition = catalogByFilter.get(item.filter);
      const hasConfigurableFilters = Boolean(
        definition &&
          (definition.filters || (definition.customFilters?.length ?? 0) > 0),
      );
      const activeFilters = rowFilters?.[item.filter];
      return (
        <Slider
          isLoading={item.isLoading}
          title={item.title}
          posts={item.posts}
          filter={item.filter}
          providerValue={providerValue}
          scrollKey={item.key}
          error={item.error}
          deferPosts={item.deferPosts}
          enableHoldPreview
          filters={effectiveProviderFilters(definition?.customFilters, activeFilters)}
          hasActiveFilters={Boolean(
            activeFilters && Object.keys(activeFilters).length > 0,
          )}
          onPressFilter={
            hasConfigurableFilters && definition
              ? () => openRowFilter(definition)
              : undefined
          }
        />
      );
    },
    [catalogByFilter, openRowFilter, providerValue, rowFilters],
  );

  const openDrawer = useCallback(() => {
    setDrawerSceneActive(true);
    setIsDrawerOpen(true);
  }, []);
  const openSwitcher = useCallback(() => {
    setIsSwitcherOpen(true);
  }, []);
  const closeSwitcher = useCallback(() => setIsSwitcherOpen(false), []);
  const handleManageExtensions = useCallback(() => {
    setIsSwitcherOpen(false);
    navigation?.getParent?.()?.navigate?.('SettingsStack' as any, {
      screen: 'Extensions',
      initial: false,
    });
  }, [navigation]);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const acknowledgeNativeClose = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);
  const startDrawerTransition = useCallback(() => beginUIInteraction('home-drawer'), []);
  const startDrawerGesture = useCallback(() => beginUIInteraction('home-drawer-gesture'), []);
  const endDrawerGesture = useCallback(() => endUIInteraction('home-drawer-gesture'), []);

  // Memoized error message - only show if there is no cached data and an error occurred
  const errorComponent = useMemo(() => {
    if (homeData.length > 0 || isLoading || !error) {
      return null;
    }

    return (
      <View className="m-4 min-h-64 flex-1 items-center justify-center rounded-3xl bg-m3-error-container p-4">
        <AppText
          role="titleMediumEmphasized"
          className="text-center text-m3-on-error-container">
          {error?.message || 'Failed to load content'}
        </AppText>
        <AppText
          role="bodyMedium"
          className="mt-1 text-center text-m3-on-error-container">
          Pull to refresh and try again
        </AppText>
      </View>
    );
  }, [error, isLoading, homeData.length]);

  const renderDrawerContent = useCallback(
    () =>
      !isTV ? (
        <ProviderDrawer
          isOpen={isDrawerOpen}
          onSelectProvider={selectProvider}
          onClose={closeDrawer}
        />
      ) : null,
    [closeDrawer, isDrawerOpen, selectProvider],
  );

  const refreshControl = useMemo(
    () => (
      <RefreshControl
        colors={[colors.primary]}
        tintColor={iosBounce ? 'transparent' : colors.primary}
        progressBackgroundColor={colors.surfaceContainer}
        progressViewOffset={Platform.OS === 'android' ? top + 52 : 0}
        refreshing={manualRefreshing}
        onRefresh={handleRefresh}
        enabled={isAtTop || manualRefreshing}
      />
    ),
    [
      colors.primary,
      colors.surfaceContainer,
      handleRefresh,
      iosBounce,
      isAtTop,
      manualRefreshing,
      top,
    ],
  );

  const listHeader = useMemo(
    () => (
      <>
        <HeroOptimized
          externalControls={pinned}
          isDrawerOpen={isTV ? isDrawerOpen : drawerSceneActive}
          isVisible={heroVisible}
          onOpenDrawer={openDrawer}
          onOpenSwitcher={openSwitcher}
        />
        {showContinueWatching && <ContinueWatching />}
      </>
    ),
    [
      drawerSceneActive,
      heroVisible,
      isDrawerOpen,
      openDrawer,
      openSwitcher,
      pinned,
      profileModalOpen,
      showContinueWatching,
    ],
  );

  const listFooter = useMemo(
    () => (
      <View className="pb-8">
        {errorComponent}
        <View className="h-8" />
      </View>
    ),
    [errorComponent],
  );

  // Early return for no providers
  if (
    !installedProviders ||
    installedProviders.length === 0 ||
    !provider?.value
  ) {
    return (
      <View className="flex-1 bg-m3-background">
        <ThemeBackdrop />
        <FocusedStatusBar style={lightSurface ? 'dark' : 'light'} />
        <ScrollView contentContainerStyle={{flexGrow: 1, paddingTop: isTV ? 12 : 32, paddingBottom: isTV ? 0 : floatingTabBarInset}}>
          {showContinueWatching && <ContinueWatching localOnly />}
          <View
            style={{
              flex: 1,
              minHeight: 400,
              maxWidth: isTV ? undefined : layout.readableMaxWidth,
              width: '100%',
              alignSelf: 'center',
              paddingHorizontal: layout.horizontalPadding,
            }}>
            {hasInstalledProviders && installedProviders.length === 0 ? (
              <AppText role="bodyLarge" style={{paddingVertical: 20, color: colors.onSurfaceVariant}}>
                Your installed providers are hidden. Change the NSFW provider setting in Preferences.
              </AppText>
            ) : <Tutorial />}
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <QueryErrorBoundary>
      <View style={{flex: 1}}>
        <View className="flex-1 bg-m3-background">
          <ThemeBackdrop />
          <HomeDrawer
            open={!isTV && isDrawerOpen}
            onOpen={openDrawer}
            onClose={acknowledgeNativeClose}
            onTransitionStart={startDrawerTransition}
            onTransitionEnd={finishDrawerTransition}
            onGestureStart={startDrawerGesture}
            onGestureEnd={endDrawerGesture}
            onGestureCancel={endDrawerGesture}
            drawerPosition="left"
            drawerType="front"
            drawerStyle={{
              width: layout.isTablet
                ? 320
                : Math.min(310, Math.round(layout.width * 0.8)),
              backgroundColor: 'transparent',
              borderTopRightRadius: 24,
              borderBottomRightRadius: 24,
              overflow: 'hidden' as const,
            }}
            swipeEdgeWidth={disableDrawer || isTV ? 0 : 70}
            swipeEnabled={!disableDrawer && !isTV}
            renderDrawerContent={renderDrawerContent}>
            {isFocused && <StatusBar style={headerOnLight ? 'dark' : 'light'} />}


            {iosBounce && (
              <Animated.View
                pointerEvents="none"
                style={[
                  {
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    overflow: 'hidden',
                    backgroundColor: colors.surfaceContainerLow,
                  },
                  overscrollBackdropStyle,
                ]}>
                {heroPosts[0]?.image ? (
                  <Image
                    source={{uri: heroPosts[0].image}}
                    resizeMode="cover"
                    blurRadius={24}
                    style={[StyleSheet.absoluteFill, {opacity: 0.65}]}
                  />
                ) : null}
                <LinearGradient
                  colors={['rgba(0,0,0,0.35)', colors.surfaceContainerLow]}
                  style={StyleSheet.absoluteFill}
                />
              </Animated.View>
            )}

            <TVFocusGuide
              trapFocusLeft={false}
              trapFocusUp={true}
              trapFocusDown={true}
              trapFocusRight={true}
              style={{flex: 1}}>
            <FlashList
              scrollAnimationEnabled={tvScrollAnimationEnabled}
              contentInsetAdjustmentBehavior="never"
              scrollEnabled={!holdPreviewActive}
              data={staged.rows}
              onViewableItemsChanged={staged.onViewableItemsChanged}
              renderItem={renderRow}
              keyExtractor={homeRowKey}
              getItemType={homeRowType}
              drawDistance={HOME_DRAW_DISTANCE}
              maxItemsInRecyclePool={isTV ? 2 : 4}
              onScrollBeginDrag={() => beginUIInteraction('home-scroll')}
              onScrollEndDrag={() => endUIInteraction('home-scroll')}
              onMomentumScrollBegin={() => beginUIInteraction('home-momentum')}
              onMomentumScrollEnd={() => endUIInteraction('home-momentum')}
              onScroll={handleScroll}
              scrollEventThrottle={isTV ? 100 : 16}
              showsVerticalScrollIndicator={false}
              style={{backgroundColor: 'transparent'}}
              contentContainerStyle={{paddingBottom: isTV ? 120 : 32 + floatingTabBarInset}}
              refreshControl={isTV ? undefined : refreshControl}
              ListHeaderComponent={listHeader}
              ListFooterComponent={listFooter}
            />
            </TVFocusGuide>

            {pinned && (
              <View
                pointerEvents="box-none"
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  paddingTop: top + 6,
                  paddingBottom: 10,
                  zIndex: 30,
                }}>
                <Animated.View pointerEvents="box-none" style={[{alignItems: 'center', marginHorizontal: layout.horizontalPadding, flexDirection: 'row', justifyContent: showMenu ? 'space-between' : 'flex-end'}, controlStyle]}>
                  {showMenu ? (
                    <BrandLogo
                      variant="symbol"
                      tone={headerOnLight ? 'light' : 'dark'}
                      height={24}
                    />
                  ) : null}
                  <View style={{alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8}}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={lightSurface ? 'Switch to dark mode' : 'Switch to light mode'}
                      accessibilityState={{checked: lightSurface}}
                      hitSlop={6}
                      onPress={toggleThemeMode}>
                      {({pressed}) => (
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            alignItems: 'center',
                            justifyContent: 'center',
                            borderWidth: StyleSheet.hairlineWidth,
                            borderColor: headerOnLight
                              ? 'rgba(20, 20, 24, 0.14)'
                              : 'rgba(255, 255, 255, 0.18)',
                            backgroundColor: headerOnLight
                              ? pressed
                                ? 'rgba(228, 228, 234, 0.96)'
                                : 'rgba(255, 255, 255, 0.88)'
                              : pressed
                                ? 'rgba(42, 42, 46, 0.88)'
                                : 'rgba(18, 18, 20, 0.72)',
                            transform: [{scale: pressed ? 0.92 : 1}],
                          }}>
                          <MaterialCommunityIcons
                            name={lightSurface ? 'weather-night' : 'weather-sunny'}
                            size={20}
                            color={headerOnLight ? '#141418' : '#F5F5F7'}
                          />
                        </View>
                      )}
                    </Pressable>
                    {showMenu && (
                      <HeroSourcePill
                        providerIcon={provider.icon}
                        providerName={provider.display_name}
                        disabled={isDrawerOpen}
                        lightSurface={headerOnLight}
                        onPress={openSwitcher}
                      />
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="About CineWave and developer"
                      hitSlop={6}
                      onPress={() => setProfileModalOpen(true)}>
                      {({pressed}) => (
                        <View
                          style={{
                            width: 40,
                            height: 40,
                            borderRadius: 20,
                            overflow: 'hidden',
                            borderWidth: 1.5,
                            borderColor: headerOnLight
                              ? 'rgba(20, 20, 24, 0.22)'
                              : 'rgba(255, 255, 255, 0.34)',
                            backgroundColor: headerOnLight
                              ? 'rgba(255, 255, 255, 0.92)'
                              : 'rgba(24, 24, 28, 0.9)',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transform: [{scale: pressed ? 0.92 : 1}],
                          }}>
                          <Image
                            source={PROFILE_IMAGE}
                            resizeMode="cover"
                            style={{width: 40, height: 40, borderRadius: 20}}
                          />
                        </View>
                      )}
                    </Pressable>
                  </View>
                </Animated.View>
                {iosBounce && (manualRefreshing || pullSpinnerVisible) && (
                  <View
                    pointerEvents="none"
                    style={{
                      alignItems: 'center',
                      marginTop: 6,
                    }}>
                    <View
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 999,
                        backgroundColor: colors.surfaceContainer,
                        borderWidth: 1,
                        borderColor: colors.outlineVariant,
                      }}>
                      <ActivityIndicator size="small" color={colors.primary} />
                    </View>
                  </View>
                )}
              </View>
            )}
          </HomeDrawer>

          <Modal
            transparent
            visible={profileModalOpen}
            animationType="fade"
            statusBarTranslucent
            onRequestClose={() => {
              if (profileImageOpen) {
                setProfileImageOpen(false);
              } else {
                setProfileModalOpen(false);
              }
            }}>
            <Pressable
              onPress={() => {
                if (profileImageOpen) {
                  setProfileImageOpen(false);
                } else {
                  setProfileModalOpen(false);
                }
              }}
              style={{
                flex: 1,
                backgroundColor: profileImageOpen
                  ? 'rgba(0, 0, 0, 0.94)'
                  : lightSurface
                    ? 'rgba(0, 0, 0, 0.36)'
                    : 'rgba(0, 0, 0, 0.68)',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: profileImageOpen ? 20 : 28,
              }}>
              {profileImageOpen ? (
                <View style={{width: '100%', alignItems: 'center', justifyContent: 'center'}}>
                  <View
                    style={{
                      position: 'absolute',
                      top: -54,
                      right: 4,
                      zIndex: 10,
                    }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close full image"
                      hitSlop={10}
                      onPress={() => setProfileImageOpen(false)}>
                      {({pressed}) => (
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 19,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: pressed
                              ? 'rgba(255, 255, 255, 0.26)'
                              : 'rgba(255, 255, 255, 0.14)',
                            borderWidth: 1,
                            borderColor: 'rgba(255, 255, 255, 0.28)',
                          }}>
                          <MaterialCommunityIcons name="close" size={20} color="#FFFFFF" />
                        </View>
                      )}
                    </Pressable>
                  </View>
                  <Pressable onPress={e => e.stopPropagation?.()}>
                    <Image
                      source={PROFILE_IMAGE}
                      resizeMode="contain"
                      style={{
                        width: 320,
                        height: 320,
                        borderRadius: 24,
                      }}
                    />
                  </Pressable>
                </View>
              ) : (
                <Pressable
                  onPress={e => e.stopPropagation?.()}
                  style={{
                    width: '100%',
                    maxWidth: 340,
                    borderRadius: 28,
                    paddingHorizontal: 24,
                    paddingTop: 28,
                    paddingBottom: 24,
                    alignItems: 'center',
                    backgroundColor: lightSurface
                      ? 'rgba(255, 255, 255, 0.96)'
                      : 'rgba(18, 18, 22, 0.96)',
                    borderWidth: StyleSheet.hairlineWidth * 2,
                    borderColor: lightSurface
                      ? 'rgba(20, 20, 24, 0.12)'
                      : 'rgba(255, 255, 255, 0.16)',
                    shadowColor: '#000',
                    shadowOffset: {width: 0, height: 14},
                    shadowOpacity: lightSurface ? 0.16 : 0.55,
                    shadowRadius: 28,
                    elevation: 24,
                  }}>
                  <View
                    style={{
                      position: 'absolute',
                      top: 14,
                      right: 14,
                      zIndex: 10,
                    }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Close popup"
                      hitSlop={10}
                      onPress={() => setProfileModalOpen(false)}>
                      {({pressed}) => (
                        <View
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 16,
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: lightSurface
                              ? pressed
                                ? 'rgba(20, 20, 24, 0.14)'
                                : 'rgba(20, 20, 24, 0.06)'
                              : pressed
                                ? 'rgba(255, 255, 255, 0.24)'
                                : 'rgba(255, 255, 255, 0.12)',
                            borderWidth: 1,
                            borderColor: lightSurface
                              ? 'rgba(20, 20, 24, 0.12)'
                              : 'rgba(255, 255, 255, 0.22)',
                          }}>
                          <MaterialCommunityIcons
                            name="close"
                            size={17}
                            color={lightSurface ? '#141418' : '#FFFFFF'}
                          />
                        </View>
                      )}
                    </Pressable>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="View full profile photo"
                    onPress={() => setProfileImageOpen(true)}>
                    {({pressed}) => (
                      <View
                        style={{
                          width: 84,
                          height: 84,
                          borderRadius: 42,
                          overflow: 'hidden',
                          borderWidth: 1.5,
                          borderColor: lightSurface
                            ? 'rgba(20, 20, 24, 0.18)'
                            : 'rgba(255, 255, 255, 0.30)',
                          backgroundColor: lightSurface ? '#F2F2F7' : '#111114',
                          marginBottom: 14,
                          transform: [{scale: pressed ? 0.95 : 1}],
                        }}>
                        <Image
                          source={PROFILE_IMAGE}
                          resizeMode="cover"
                          style={{width: 84, height: 84, borderRadius: 42}}
                        />
                      </View>
                    )}
                  </Pressable>
                  <AppText
                    role="headlineSmall"
                    style={{
                      color: lightSurface ? '#141418' : '#FFFFFF',
                      fontSize: 22,
                      fontWeight: '700',
                      letterSpacing: -0.3,
                    }}>
                    CineWave
                  </AppText>
                  <AppText
                    role="bodySmall"
                    style={{
                      color: lightSurface
                        ? 'rgba(20, 20, 24, 0.56)'
                        : 'rgba(255, 255, 255, 0.56)',
                      fontSize: 12,
                      letterSpacing: 0.8,
                      marginTop: 2,
                      textTransform: 'uppercase',
                    }}>
                    Cinema, Reimagined
                  </AppText>
                  <AppText
                    role="bodyMedium"
                    style={{
                      color: lightSurface
                        ? 'rgba(20, 20, 24, 0.78)'
                        : 'rgba(255, 255, 255, 0.82)',
                      fontSize: 14,
                      lineHeight: 20,
                      textAlign: 'center',
                      marginTop: 14,
                    }}>
                    A fast, minimal streaming app for movies, series, and anime — built for Android, Android TV, and Desktop.
                  </AppText>
                  <View
                    style={{
                      marginTop: 18,
                      paddingHorizontal: 16,
                      paddingVertical: 8,
                      borderRadius: 999,
                      backgroundColor: lightSurface
                        ? 'rgba(20, 20, 24, 0.06)'
                        : 'rgba(255, 255, 255, 0.08)',
                      borderWidth: StyleSheet.hairlineWidth,
                      borderColor: lightSurface
                        ? 'rgba(20, 20, 24, 0.12)'
                        : 'rgba(255, 255, 255, 0.14)',
                      alignItems: 'center',
                      justifyContent: 'center',
                      alignSelf: 'center',
                      maxWidth: '100%',
                    }}>
                    <AppText
                      role="labelSmall"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={{
                        color: lightSurface
                          ? 'rgba(20, 20, 24, 0.58)'
                          : 'rgba(255, 255, 255, 0.58)',
                        fontSize: 12,
                        lineHeight: 17,
                        textAlign: 'center',
                      }}>
                      {'Developed by '}
                      <AppText
                        role="labelMediumEmphasized"
                        style={{
                          color: lightSurface ? '#141418' : '#FFFFFF',
                          fontSize: 12.5,
                          fontWeight: '700',
                          lineHeight: 17,
                        }}>
                        Uvesh Malik
                      </AppText>
                    </AppText>
                  </View>
                </Pressable>
              )}
            </Pressable>
          </Modal>

          {!isTV ? (
            <ProviderSwitcherSheet
              visible={isSwitcherOpen}
              onClose={closeSwitcher}
              onSelectProvider={item => {
                setIsSwitcherOpen(false);
                useContentStore.getState().setProvider(item);
              }}
              onManageExtensions={handleManageExtensions}
            />
          ) : null}

          {isTV && isDrawerOpen ? (
            <Modal
              transparent
              visible={isDrawerOpen}
              animationType="fade"
              statusBarTranslucent
              onRequestClose={() => setIsDrawerOpen(false)}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  backgroundColor: 'rgba(0, 0, 0, 0.72)',
                }}>
                <View
                  style={{
                    width: 340,
                    height: '100%',
                    backgroundColor: colors.surfaceContainerLow,
                  }}>
                  <ProviderDrawer onClose={() => setIsDrawerOpen(false)} />
                </View>
                <Pressable
                  style={{flex: 1}}
                  onPress={() => setIsDrawerOpen(false)}
                  focusable={false}
                />
              </View>
            </Modal>
          ) : null}
        </View>
        {Platform.OS !== 'ios' && !isTV && <StatusBarScrim visible={statusBarScrimVisible} />}
        <CatalogEditorModal
          visible={Boolean(editingRowCatalog)}
          editingCatalog={editingRowCatalog}
          onClose={() => setEditingRowCatalog(undefined)}
          onSaveNew={() => {}}
          onSaveEdit={(_catalogId, patch) => {
            if (!editingRowCatalog || !homeFiltersStorageKey) return;
            const filterKey =
              editingRowCatalog.source.kind === 'provider-catalog'
                ? editingRowCatalog.source.filter
                : undefined;
            if (filterKey === undefined) return;
            const next: Record<string, FeedCatalogFilters> = {
              ...(rowFilters ?? {}),
            };
            if (patch.filters && Object.keys(patch.filters).length > 0) {
              next[filterKey] = patch.filters;
            } else {
              delete next[filterKey];
            }
            mainStorage.setObject(homeFiltersStorageKey, next);
            setRowFiltersByProvider(prev => ({
              ...prev,
              [homeFiltersStorageKey]: next,
            }));
          }}
        />
      </View>
    </QueryErrorBoundary>
  );
};

export default React.memo(Home);
