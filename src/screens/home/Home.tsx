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
import {FlashList} from '@shopify/flash-list';
import Slider from '../../components/Slider';
import {useBrowsingProvider, useVisibleInstalledProviders} from '../../lib/hooks/useVisibleProviders';
import useTitlePreviewStore from '../../lib/zustand/titlePreviewStore';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import SoftTopBlur from '../../components/ui/SoftTopBlur';
import Animated, {useAnimatedStyle, useSharedValue} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import HomeProviderSearch from '../../components/HomeProviderSearch';
import HeroOptimized, {HeroSourcePill, HeroTopButton} from '../../components/Hero';
import BrandLogo from '../../components/ui/BrandLogo';
import useContentStore from '../../lib/zustand/contentStore';
import useHeroStore from '../../lib/zustand/herostore';
import {syncFromSharedFolder} from '../../lib/sync/syncService';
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
import {Post} from '../../lib/providers/types';
import Tutorial from '../../components/Touturial';
import {QueryErrorBoundary} from '../../components/ErrorBoundary';
import {StatusBar} from 'expo-status-bar';
import AppText from '../../components/ui/Text';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {isLightHex} from '../../theme/seeds';
import ContinueWatching from '../../components/ContinueWatching';
import StatusBarScrim from '../../components/ui/StatusBarScrim';
import {isTV} from '../../lib/tv/constants';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import {useResponsiveLayout} from '../../lib/layout/responsive';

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

// Phones share structural recycling types; TV retains its focus/scroll policy.
const homeRowType = (row: HomeRow) =>
  isTV ? row.key : row.isLoading ? 'loading' : 'catalog';

// TV focus can only move to rows that are mounted. Keep about two rows ahead
// ready so fast D-pad presses do not run past the rendered content.
const HOME_DRAW_DISTANCE = isTV ? 800 : 250;

const Home = ({navigation}: Props) => {
  const holdPreviewActive = useTitlePreviewStore(state => state.activePreview?.dismissOnRelease === true);
  const colors = useM3Colors();
  const layout = useResponsiveLayout();
  const ThemeBackdrop = useThemeBackdrop();
  const lightSurface = isLightHex(colors?.background);
  const pinned = Platform.OS === 'ios' && !isTV;
  const {top} = useSafeAreaInsets();
  const [searchOpen, setSearchOpen] = useState(false);
  const showMenu = useNavigationPreferencesStore(state => state.showHamburgerMenu ?? true);
  const underlap = useSharedValue(0);
  const overscrollPull = useSharedValue(0);
  const blurStyle = useAnimatedStyle(() => ({opacity: underlap.value}));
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
  const installedProviders = useVisibleInstalledProviders();
  const hasInstalledProviders = useContentStore(state => state.installedProviders.length > 0);
  const setHeroes = useHeroStore(state => state.setHeroes);

  // React Query for home page data with better error handling
  const {
    data: homeData = EMPTY_HOME_DATA,
    isLoading,
    catalog: skeletonCatalog,
    error,
    refetch,
    // isStale,
  } = useHomePageData({
    provider,
    enabled: !!(installedProviders?.length && provider?.value),
  });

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
    if (pinned) {
      underlap.value = Math.max(0, Math.min(offsetY / 48, 1));
      overscrollPull.value = offsetY < 0 ? Math.min(-offsetY, 260) : 0;
      setPullSpinnerVisible(offsetY < -28);
    }
    setStatusBarScrimVisible(offsetY > 12);
    setIsAtTop(offsetY <= 0);
    setHeroVisible(offsetY < layout.heroHeight);
  }, [pinned, underlap, overscrollPull, layout.heroHeight]);

  // Heroes are kept per provider, so a refetch does not pick new ones.
  const heroPosts = useMemo(() => {
    void refreshCount;
    return getRandomHeroPosts(homeData, provider?.value);
  }, [homeData, provider?.value, refreshCount]);

  React.useEffect(() => {
    setHeroes(heroPosts);
  }, [heroPosts, setHeroes]);

  useFocusEffect(
    useCallback(() => {
      return scheduleWhenIdle(() => syncFromSharedFolder());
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

  const filterPills = useMemo(() => {
    const seen = new Set<string>();
    const options: Array<{key: string; label: string}> = [
      {key: 'all', label: 'All Titles'},
    ];
    for (const row of allRows) {
      const k = row.filter || row.title;
      if (k && !seen.has(k)) {
        seen.add(k);
        options.push({key: k, label: row.title});
      }
    }
    return options;
  }, [allRows]);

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
  ]), !isTV, isFocused);
  const providerValue = provider?.value;
  const renderRow = useCallback(
    ({item}: {item: HomeRow}) => (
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
      />
    ),
    [providerValue],
  );

  const openDrawer = useCallback(() => {
    if (!isTV && disableDrawer) {
      return;
    }
    setDrawerSceneActive(true);
    setIsDrawerOpen(true);
  }, [disableDrawer]);
  const openSwitcher = useCallback(() => {
    if (!isTV && disableDrawer) {
      return;
    }
    setIsSwitcherOpen(true);
  }, [disableDrawer]);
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

  const topIconColor = lightSurface && !isAtTop ? colors.onBackground : '#fff';

  // Early return for no providers
  if (
    !installedProviders ||
    installedProviders.length === 0 ||
    !provider?.value
  ) {
    return (
      <View className="flex-1 bg-m3-background">
        <ThemeBackdrop />
        {isFocused && <StatusBar style={lightSurface ? 'dark' : 'light'} />}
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
          <Drawer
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
            swipeEdgeWidth={0}
            swipeEnabled={false}
            renderDrawerContent={() =>
              !disableDrawer && !isTV ? (
                <ProviderDrawer
                  isOpen={isDrawerOpen}
                  onSelectProvider={selectProvider}
                  onClose={closeDrawer}
                />
              ) : null
            }>
            {isFocused && <StatusBar style={lightSurface && statusBarScrimVisible ? 'dark' : 'light'} />}

            {!pinned && !isTV && statusBarScrimVisible && (
              <Animated.View
                pointerEvents="none"
                style={{position: 'absolute', top: 0, left: 0, right: 0, zIndex: 25}}>
                <SoftTopBlur solidHeight={top + 8} featherHeight={12} />
              </Animated.View>
            )}
            {pinned && (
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

            <FlashList
              contentInsetAdjustmentBehavior="never"
              scrollEnabled={!holdPreviewActive}
              data={staged.rows}
              onViewableItemsChanged={staged.onViewableItemsChanged}
              renderItem={renderRow}
              keyExtractor={homeRowKey}
              getItemType={homeRowType}
              drawDistance={HOME_DRAW_DISTANCE}
              maxItemsInRecyclePool={isTV ? undefined : 4}
              onScrollBeginDrag={() => beginUIInteraction('home-scroll')}
              onScrollEndDrag={() => endUIInteraction('home-scroll')}
              onMomentumScrollBegin={() => beginUIInteraction('home-momentum')}
              onMomentumScrollEnd={() => endUIInteraction('home-momentum')}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              showsVerticalScrollIndicator={false}
              style={{backgroundColor: 'transparent'}}
              contentContainerStyle={{paddingBottom: isTV ? 120 : 32 + floatingTabBarInset}}
              refreshControl={
                <RefreshControl
                  colors={[colors.primary]}
                  tintColor={pinned ? 'transparent' : colors.primary}
                  progressBackgroundColor={colors.surfaceContainer}
                  progressViewOffset={Platform.OS === 'android' ? top : 0}
                  refreshing={manualRefreshing}
                  onRefresh={handleRefresh}
                  enabled={isAtTop || manualRefreshing}
                />
              }
              ListHeaderComponent={
                <>
                  <HeroOptimized
                    externalControls={pinned}
                    isDrawerOpen={isTV ? isDrawerOpen : drawerSceneActive || isSwitcherOpen}
                    isVisible={heroVisible && !searchOpen}
                    onOpenDrawer={openDrawer}
                    onOpenSwitcher={openSwitcher}
                  />
                  {!isTV && filterPills.length > 1 ? (
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{
                        flexDirection: 'row',
                        gap: 8,
                        paddingBottom: 4,
                        paddingHorizontal: layout.horizontalPadding,
                        paddingTop: 14,
                      }}>
                      {filterPills.map(option => {
                        const active = selectedCategory === option.key;
                        return (
                          <Pressable
                            key={option.key}
                            accessibilityRole="button"
                            accessibilityState={{selected: active}}
                            onPress={() => setSelectedCategory(option.key)}>
                            {({pressed}) => (
                              <View
                                style={{
                                  alignItems: 'center',
                                  backgroundColor: active
                                    ? lightSurface
                                      ? '#111113'
                                      : '#FFFFFF'
                                    : pressed
                                      ? 'rgba(255, 255, 255, 0.14)'
                                      : lightSurface
                                        ? 'rgba(0, 0, 0, 0.06)'
                                        : 'rgba(255, 255, 255, 0.06)',
                                  borderColor: active
                                    ? 'transparent'
                                    : lightSurface
                                      ? 'rgba(0, 0, 0, 0.08)'
                                      : 'rgba(255, 255, 255, 0.10)',
                                  borderCurve: 'continuous',
                                  borderRadius: 999,
                                  borderWidth: StyleSheet.hairlineWidth,
                                  height: 36,
                                  justifyContent: 'center',
                                  paddingHorizontal: 16,
                                }}>
                                <AppText
                                  role="labelMediumEmphasized"
                                  numberOfLines={1}
                                  style={{
                                    color: active
                                      ? lightSurface
                                        ? '#FFFFFF'
                                        : '#000000'
                                      : lightSurface
                                        ? colors.onSurfaceVariant
                                        : '#D4D4D8',
                                    fontWeight: active ? '700' : '500',
                                    letterSpacing: -0.1,
                                  }}>
                                  {option.label}
                                </AppText>
                              </View>
                            )}
                          </Pressable>
                        );
                      })}
                    </ScrollView>
                  ) : null}
                  {showContinueWatching && <ContinueWatching />}
                </>
              }
              ListFooterComponent={
                <View className="pb-8">
                  {errorComponent}
                  <View className="h-8" />
                </View>
              }
            />
            {!pinned && !isTV && statusBarScrimVisible && (
              <Animated.View
                pointerEvents="none"
                style={{position: 'absolute', top: 0, left: 0, right: 0, zIndex: 25}}>
                <SoftTopBlur solidHeight={top + 8} featherHeight={12} />
              </Animated.View>
            )}
            {pinned && (
              <View pointerEvents="box-none" style={{position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top + 6, paddingBottom: 10}}>
                {statusBarScrimVisible && (
                  <Animated.View pointerEvents="none" style={[{position: 'absolute', top: 0, left: 0, right: 0}, blurStyle]}>
                    <SoftTopBlur solidHeight={top + 36} featherHeight={34} />
                  </Animated.View>
                )}
                <Animated.View pointerEvents="box-none" style={[{alignItems: 'center', marginHorizontal: layout.horizontalPadding, flexDirection: 'row', justifyContent: showMenu && !disableDrawer ? 'space-between' : 'flex-end'}, controlStyle]}>
                  {showMenu && !disableDrawer ? (
                    <BrandLogo
                      variant="symbol"
                      tone={lightSurface && statusBarScrimVisible ? 'light' : 'dark'}
                      height={24}
                    />
                  ) : null}
                  <View style={{alignItems: 'center', flexDirection: 'row', gap: 10}}>
                    <HeroTopButton icon="magnify" iconColor={topIconColor} label={`Search in ${provider.display_name}`} onPress={() => setSearchOpen(true)} />
                    {showMenu && !disableDrawer && <HeroSourcePill providerIcon={provider.icon} providerName={provider.display_name} onPress={openSwitcher} />}
                  </View>
                </Animated.View>
                {(manualRefreshing || pullSpinnerVisible) && (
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
                <HomeProviderSearch searchActive={searchOpen} setSearchActive={setSearchOpen} />
              </View>
            )}
          </Drawer>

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
        {Platform.OS !== 'ios' && <StatusBarScrim visible={statusBarScrimVisible} />}
      </View>
    </QueryErrorBoundary>
  );
};

export default React.memo(Home);
