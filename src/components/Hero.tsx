import {normalizeContentTags} from '../lib/contentTags';
import {fitArtworkSize} from '../lib/artworkLayout';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../lib/storage';
import {useIsFocused, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  useWindowDimensions,
  AppState,
  Image,
  Pressable,
  StyleSheet,
  View,
  findNodeHandle,
} from 'react-native';
import {useResponsiveLayout} from '../lib/layout/responsive';
import LinearGradient from 'react-native-linear-gradient';
import {Gesture, GestureDetector} from 'react-native-gesture-handler';
import Animated, {
  FadeIn,
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {HomeStackParamList} from '../App';
import {
  useArtworkShape,
  useHeroMetadata,
  useHeroRotation,
} from '../lib/hooks/useHomePageData';
import {useBrowsingProvider} from '../lib/hooks/useVisibleProviders';
import useHeroStore from '../lib/zustand/herostore';
import useWatchListStore, {type WatchList} from '../lib/zustand/watchListStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import LibraryCollectionDialog from './library/LibraryCollectionDialog';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import {resolveThemeBackground} from '../theme/backgrounds';
import useThemeStore from '../lib/zustand/themeStore';

// Color of the theme backdrop (M3ThemeProvider draws it full-screen with stops at
// 0, 0.45 and 1) at a given fraction of the screen height.
const backdropColorAt = (stops: readonly string[], t: number): string => {
  const lerp = (a: string, b: string, k: number) => {
    const pa = a.replace('#', ''), pb = b.replace('#', '');
    const ch = (i: number) => Math.round(
      parseInt(pa.slice(i, i + 2), 16) * (1 - k) + parseInt(pb.slice(i, i + 2), 16) * k,
    ).toString(16).padStart(2, '0');
    return `#${ch(0)}${ch(2)}${ch(4)}`;
  };
  const x = Math.min(1, Math.max(0, t));
  return x <= 0.45 ? lerp(stops[0], stops[1], x / 0.45) : lerp(stops[1], stops[2], (x - 0.45) / 0.55);
};

import BrandLogo from './ui/BrandLogo';
import ProviderIcon from './ProviderIcon';
import AppText from './ui/Text';
import {isTV} from '../lib/tv';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';

import HomeProviderSearch from './HomeProviderSearch';

interface HeroProps {
  externalControls?: boolean;
  isDrawerOpen: boolean;
  isVisible?: boolean;
  onOpenDrawer: () => void;
  onOpenSwitcher?: () => void;
}

const hexToRgba = (hex: string, alpha: number): string => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(ch => ch + ch)
          .join('')
      : clean;
  const r = Number.parseInt(full.slice(0, 2), 16) || 0;
  const g = Number.parseInt(full.slice(2, 4), 16) || 0;
  const b = Number.parseInt(full.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

const getReadableContentColor = (backgroundColor: string) => {
  const hex = backgroundColor.replace('#', '').slice(0, 6);
  if (hex.length !== 6) {
    return '#211F1E';
  }
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return (red * 299 + green * 587 + blue * 114) / 1000 > 145
    ? '#211F1E'
    : '#FFFFFF';
};

const HERO_CONTENT_BOTTOM = 22;
const MIN_POSTER_HEIGHT = 110;

const useAppActive = () => {
  const [active, setActive] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setActive(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  return active;
};

export const HeroTopButton = React.forwardRef<
  View,
  {
    disabled?: boolean;
    filled?: boolean;
    icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
    iconColor: string;
    label: string;
    onPress: () => void;
    nextFocusDown?: number | null;
    nextFocusLeft?: number | null;
    nextFocusRight?: number | null;
    nextFocusUp?: number | null;
    hasTVPreferredFocus?: boolean;
    onLayout?: (event: any) => void;
  }
>(
  (
    {
      disabled = false,
      filled = false,
      icon,
      iconColor,
      label,
      onPress,
      nextFocusDown,
      nextFocusLeft,
      nextFocusRight,
      nextFocusUp,
      hasTVPreferredFocus,
      onLayout,
    },
    ref,
  ) => {
    const focusBorderColor = useTVFocusBorderColor();

    if (isTV) {
      return (
        <TVFocusable
          ref={ref}
          onLayout={onLayout}
          accessibilityLabel={label}
          accessibilityRole="button"
          disabled={disabled}
          hasTVPreferredFocus={hasTVPreferredFocus}
          nextFocusDown={nextFocusDown}
          nextFocusLeft={nextFocusLeft}
          nextFocusRight={nextFocusRight}
          nextFocusUp={nextFocusUp}
          onPress={onPress}
          borderRadius={24}
          focusScale={1.18}
          focusBorderColor={focusBorderColor}
          style={{
            alignItems: 'center',
            backgroundColor: filled
              ? 'rgba(36, 36, 40, 0.84)'
              : 'rgba(20, 20, 22, 0.72)',
            borderColor: 'rgba(255, 255, 255, 0.20)',
            borderRadius: 24,
            borderWidth: 1,
            height: 48,
            justifyContent: 'center',
            opacity: disabled ? 0 : 1,
            width: 48,
          }}>
          {({focused}) => (
            <MaterialCommunityIcons
              name={icon}
              size={26}
              color={filled ? '#FFFFFF' : focused ? '#FFFFFF' : iconColor}
            />
          )}
        </TVFocusable>
      );
    }

    return (
      <Pressable
        ref={ref as any}
        onLayout={onLayout}
        accessibilityLabel={label}
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}>
        {({pressed}) => (
          <View
            style={{
              backgroundColor: filled
                ? pressed
                  ? 'rgba(54, 54, 58, 0.94)'
                  : 'rgba(28, 28, 32, 0.84)'
                : pressed
                  ? 'rgba(255, 255, 255, 0.18)'
                  : 'rgba(18, 18, 20, 0.78)',
              borderRadius: 22,
              borderCurve: 'continuous',
              borderColor: 'rgba(255, 255, 255, 0.18)',
              borderWidth: StyleSheet.hairlineWidth,
              alignItems: 'center',
              height: 44,
              justifyContent: 'center',
              opacity: disabled ? 0 : 1,
              overflow: 'hidden',
              width: 44,
            }}>
            <MaterialCommunityIcons
              name={icon}
              size={filled ? 22 : 24}
              color={filled ? '#FFFFFF' : iconColor}
            />
          </View>
        )}
      </Pressable>
    );
  },
);

/** Monochrome CineWave emblem + frosted source-picker pill shared by Hero and Home's pinned header. */
export const HeroSourcePill = React.forwardRef<
  View,
  {
    providerIcon?: string;
    providerName?: string;
    disabled?: boolean;
    onPress: () => void;
    onLayout?: (event: any) => void;
  }
>(({providerIcon, providerName, disabled = false, onPress, onLayout}, ref) => (
  <View style={{alignItems: 'center', flexDirection: 'row', gap: 10}}>
    <BrandLogo variant="symbol" tone="dark" height={20} />
    <Pressable
      ref={ref as any}
      onLayout={onLayout}
      accessibilityRole="button"
      accessibilityLabel="Open provider drawer"
      disabled={disabled}
      onPress={onPress}>
      {({pressed}) => (
        <View
          style={{
            alignItems: 'center',
            backgroundColor: pressed
              ? 'rgba(42, 42, 46, 0.88)'
              : 'rgba(18, 18, 20, 0.78)',
            borderColor: 'rgba(255, 255, 255, 0.18)',
            borderCurve: 'continuous',
            borderRadius: 999,
            borderWidth: StyleSheet.hairlineWidth,
            flexDirection: 'row',
            gap: 8,
            height: 44,
            maxWidth: 200,
            paddingHorizontal: 12,
          }}>
          {providerIcon ? (
            <ProviderIcon
              uri={providerIcon}
              name={providerName || 'S'}
              size={19}
              background="rgba(255, 255, 255, 0.12)"
              color="#FFFFFF"
            />
          ) : (
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 3.5,
                height: 6,
                width: 6,
              }}
            />
          )}
          <AppText
            role="labelMediumEmphasized"
            numberOfLines={1}
            style={{color: '#F5F5F7', letterSpacing: -0.1, flexShrink: 1}}>
            {providerName || 'Sources'}
          </AppText>
          <MaterialCommunityIcons
            name="chevron-down"
            size={16}
            color="rgba(245, 245, 247, 0.72)"
          />
        </View>
      )}
    </Pressable>
  </View>
));

const Hero = memo(
  ({
    isDrawerOpen,
    isVisible = true,
    externalControls = false,
    onOpenDrawer,
    onOpenSwitcher,
  }: HeroProps) => {
    const colors = useM3Colors();
    const insets = useSafeAreaInsets();
    const focusBorderColor = useTVFocusBorderColor();
    const [logoFailed, setLogoFailed] = useState(false);
    const [searchActive, setSearchActive] = useState(false);
    const [libraryItem, setLibraryItem] = useState<WatchList | null>(null);
    const [failedImageUri, setFailedImageUri] = useState('');
    const hamburgerRef = useRef<View>(null);
    const searchRef = useRef<View>(null);
    const watchNowRef = useRef<View>(null);

    const [hamburgerNode, setHamburgerNode] = useState<number | null>(null);
    const [searchNode, setSearchNode] = useState<number | null>(null);
    const [watchNowNode, setWatchNowNode] = useState<number | null>(null);

    const updateHamburgerNode = useCallback(() => {
      if (!isTV) return;
      if (hamburgerRef.current) {
        const handle = findNodeHandle(hamburgerRef.current);
        if (handle) setHamburgerNode(handle);
      }
    }, []);

    const updateSearchNode = useCallback(() => {
      if (!isTV) return;
      if (searchRef.current) {
        const handle = findNodeHandle(searchRef.current);
        if (handle) setSearchNode(handle);
      }
    }, []);

    const updateWatchNowNode = useCallback(() => {
      if (!isTV) return;
      if (watchNowRef.current) {
        const handle = findNodeHandle(watchNowRef.current);
        if (handle) setWatchNowNode(handle);
      }
    }, []);

    useEffect(() => {
      if (!isTV) return;
      const t = setTimeout(() => {
        updateHamburgerNode();
        updateSearchNode();
        updateWatchNowNode();
      }, 150);
      return () => clearTimeout(t);
    }, [
      updateHamburgerNode,
      updateSearchNode,
      updateWatchNowNode,
      isDrawerOpen,
    ]);

    const provider = useBrowsingProvider();
    const heroes = useHeroStore(state => state.heroes);
    const isFocused = useIsFocused();
    const appActive = useAppActive();
    const {
      post: hero,
      activeIndex,
      readyLinks,
      step,
    } = useHeroRotation(
      heroes,
      provider.value,
      searchActive || !!libraryItem || isDrawerOpen || !isVisible || !isFocused || !appActive,
    );
    const navigation =
      useNavigation<NativeStackNavigationProp<HomeStackParamList>>();

    // Horizontal swipe changes the hero. The artwork follows the finger a
    // little, then springs back while the next hero fades in.
    const dragX = useSharedValue(0);
    const canSwipe = !isTV && readyLinks.length > 1;
    const swipeGesture = useMemo(
      () =>
        Gesture.Pan()
          .enabled(canSwipe)
          .activeOffsetX([-15, 15])
          .failOffsetY([-12, 12])
          .onUpdate(event => {
            dragX.set(event.translationX * 0.35);
          })
          .onEnd(event => {
            const passed =
              Math.abs(event.translationX) > 60 ||
              Math.abs(event.velocityX) > 600;
            if (passed) {
              runOnJS(step)(event.translationX < 0 ? 1 : -1);
            }
            dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
          })
          .onFinalize(() => {
            if (dragX.get() !== 0) {
              dragX.set(withSpring(0, {damping: 20, stiffness: 220}));
            }
          }),
      [canSwipe, dragX, step],
    );
    const dragStyle = useAnimatedStyle(() => ({
      opacity: 1 - Math.min(Math.abs(dragX.get()) / 300, 0.35),
      transform: [{translateX: dragX.get()}],
    }));
    const {data: heroData} = useHeroMetadata(
      hero?.link || '',
      provider.value,
    );

    const showHeroLibraryButton = useNavigationPreferencesStore(
      state => state.showHeroLibraryButton,
    );
    const showHamburgerMenu = useNavigationPreferencesStore(
      state => state.showHamburgerMenu ?? true,
    );
    const disableDrawer = useNavigationPreferencesStore(
      state => Boolean(state.disableDrawer),
    );
    const showMenuButton = showHamburgerMenu && (isTV || !disableDrawer);
    const effectiveHamburgerNode = showMenuButton ? hamburgerNode : null;
    const topFocusNode = effectiveHamburgerNode ?? searchNode ?? undefined;
    const inLibrary = useWatchListStore(
      state =>
        showHeroLibraryButton && state.watchList.some(item => item.link === hero?.link),
    );

    const toggleLibrary = () => {
      if (!hero?.link || !provider.value) {
        return;
      }
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectTick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      const item = {
        title: heroData?.title || hero.title,
        poster: heroData?.poster || heroData?.image || hero.image || '',
        link: hero.link,
        provider: provider.value,
      };
      const {collections, removeItem, setItemCollections} =
        useWatchListStore.getState();
      if (collections.length !== 1) {
        setLibraryItem(item);
      } else if (inLibrary) {
        removeItem(item.link);
      } else {
        setItemCollections(item, [collections[0].id]);
      }
    };

    const imageSource = useMemo(
      () => ({
        uri:
          heroData?.background ||
          heroData?.image ||
          heroData?.poster ||
          hero?.image ||
          '',
      }),
      [hero?.image, heroData],
    );
    const imageUri = imageSource.uri;
    // Posters and small images are shown blurred instead of stretched sharp.
    // The image is drawn once its size is known, so it never jumps from sharp
    // to blurred.
    const {ready: artworkReady, posterLike, aspectRatio} = useArtworkShape(imageUri);
    const {height: viewportHeight} = useWindowDimensions();
    const layout = useResponsiveLayout();
    const heroHeight = layout.heroHeight;
    const heroContentBottom = isTV
      ? 24
      : layout.isCompactHeight
        ? 16
        : layout.isTablet
          ? 28
          : HERO_CONTENT_BOTTOM;
    const backgroundStyle = useThemeStore(state => state.backgroundStyle);
    // The title block waits for the same measurement, so it appears once at
    // its final size instead of shrinking when poster mode kicks in.
    const textReady = !imageUri || failedImageUri === imageUri || artworkReady;
    // The poster fills the space between the top buttons and the title block.
    // It is left out when that space is too small to show it well.
    const [contentHeight, setContentHeight] = useState(0);
    // Leave vertical clearance below the 44dp top bar so posters never collide with HeroSourcePill.
    const posterTop = (isTV ? 24 : insets.top) + 64;
    const posterBottom = heroContentBottom + contentHeight + 10;
    const posterMaxWidth = Math.max(120, layout.contentWidth - layout.horizontalPadding * 2);
    const posterSize = fitArtworkSize(
      aspectRatio ?? 2 / 3,
      posterMaxWidth,
      Math.max(0, heroHeight - posterTop - posterBottom),
    );
    const showPoster =
      posterLike &&
      failedImageUri !== imageUri &&
      contentHeight > 0 &&
      heroHeight - posterTop - posterBottom >= MIN_POSTER_HEIGHT;

    useEffect(() => {
      setLogoFailed(false);
    }, [heroData?.logo]);
    const genres = useMemo(
      // Poster mode keeps genres to one short row to leave the poster room.
      () =>
        normalizeContentTags(heroData?.genre || heroData?.tags || []).slice(0, posterLike ? 2 : 3),
      [heroData, posterLike],
    );
    const openDetails = useCallback(() => {
      if (!hero?.link) {
        return;
      }
      navigation.navigate('Info', {
        link: hero.link,
        provider: provider.value,
        poster: heroData?.poster || heroData?.image || heroData?.background,
      });
    }, [hero, heroData, navigation, provider.value]);

    const isLight = isLightHex(colors.background);
    // The hero melts cleanly into the active Apple TV background canvas.
    const themeBackground = resolveThemeBackground(backgroundStyle, isLight ? 'light' : 'dark');
    const fadeColor = themeBackground.gradientColors
      ? backdropColorAt(themeBackground.gradientColors, heroHeight / Math.max(1, viewportHeight))
      : colors.background;
    const gradientColors = isLight
      ? [
          'rgba(0,0,0,0.26)',
          'rgba(0,0,0,0)',
          hexToRgba(fadeColor, 0.08),
          hexToRgba(fadeColor, 0.84),
          fadeColor,
        ]
      : [
          'rgba(0,0,0,0.42)',
          'rgba(0,0,0,0.04)',
          'rgba(0,0,0,0.68)',
          'rgba(0,0,0,0.92)',
          fadeColor,
        ];
    const gradientLocations = isLight
      ? [0, 0.24, 0.56, 0.84, 1]
      : [0, 0.24, 0.62, 0.86, 1];
    const editorialLeftAligned = !posterLike && (isTV || layout.isTablet);
    // Monochrome Apple TV primary CTA (#FFFFFF ink pill in dark mode, #111113 in light mode).
    const watchNowColor = isLight ? '#111113' : '#FFFFFF';

    return (
      <GestureDetector gesture={swipeGesture}>
        <View
          style={{
            backgroundColor: fadeColor,
            height: heroHeight,
            overflow: 'hidden',
          }}>
          <Animated.View style={[{position: 'absolute', inset: 0}, dragStyle]}>
            {!imageUri || failedImageUri === imageUri ? (
              <View
                style={{
                  flex: 1,
                  backgroundColor: colors.surfaceContainer,
                }}
              />
            ) : !artworkReady ? null : (
              <Animated.View
                key={`hero-image-${imageUri}-${posterLike ? 'blur' : 'sharp'}`}
                entering={FadeIn.duration(400)}
                style={{flex: 1}}>
                <Image
                  source={imageSource}
                  onError={() => {
                    setFailedImageUri(imageUri);
                  }}
                  resizeMode="cover"
                  resizeMethod="resize"
                  blurRadius={posterLike ? 20 : 0}
                  style={{
                    flex: 1,
                    opacity: posterLike ? 0.55 : 1,
                    width: '100%',
                  }}
                />
              </Animated.View>
            )}
          </Animated.View>

          <LinearGradient
            colors={gradientColors}
            locations={gradientLocations}
            style={{position: 'absolute', inset: 0}}
          />
          {showPoster ? (
            // The sharp poster sits over its blurred copy, between the top
            // buttons and the title block, never behind the text.
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  alignItems: 'center',
                  justifyContent: 'center',
                  bottom: posterBottom,
                  left: 0,
                  position: 'absolute',
                  right: 0,
                  top: posterTop,
                },
                dragStyle,
              ]}>
              <Animated.View
                key={`poster-${imageUri}`}
                entering={FadeIn.duration(450)}
                style={{
                  width: posterSize.width,
                  height: posterSize.height,
                  borderRadius: layout.isTablet ? 20 : 16,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: 'rgba(255, 255, 255, 0.28)',
                  shadowColor: '#000',
                  shadowOffset: {width: 0, height: 14},
                  shadowOpacity: 0.5,
                  shadowRadius: 24,
                  elevation: 18,
                  overflow: 'hidden',
                }}>
                <Image
                  source={imageSource}
                  resizeMode="contain"
                  resizeMethod="resize"
                  style={{height: '100%', width: '100%'}}
                />
              </Animated.View>
            </Animated.View>
          ) : null}

          {!externalControls && <TVFocusGuide
            trapFocusUp={true}
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: showMenuButton ? 'space-between' : 'flex-end',
              left: isTV ? layout.horizontalPadding : layout.horizontalPadding,
              position: 'absolute',
              right: isTV ? layout.tvOverscanHorizontal : layout.horizontalPadding,
              top: isTV ? 24 : insets.top + 8,
              zIndex: 30,
            }}>
            {showMenuButton ? (
              isTV ? (
                <HeroTopButton
                  ref={hamburgerRef}
                  onLayout={updateHamburgerNode}
                  icon="menu"
                  iconColor="#FFFFFF"
                  label="Open provider drawer"
                  disabled={isDrawerOpen}
                  hasTVPreferredFocus={isTV && !isDrawerOpen}
                  nextFocusRight={searchNode ?? undefined}
                  nextFocusDown={watchNowNode ?? undefined}
                  nextFocusUp={effectiveHamburgerNode ?? undefined}
                  onPress={onOpenDrawer}
                />
              ) : (
                <HeroSourcePill
                  ref={hamburgerRef}
                  onLayout={updateHamburgerNode}
                  providerIcon={provider?.icon}
                  providerName={provider?.display_name}
                  disabled={isDrawerOpen}
                  onPress={onOpenSwitcher ?? onOpenDrawer}
                />
              )
            ) : null}
            {isTV && provider?.display_name ? (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: 'rgba(18, 18, 20, 0.74)',
                  borderColor: 'rgba(255, 255, 255, 0.16)',
                  borderRadius: 999,
                  borderWidth: StyleSheet.hairlineWidth,
                  flexDirection: 'row',
                  gap: 6,
                  maxWidth: 220,
                  paddingHorizontal: 14,
                  paddingVertical: 7,
                }}>
                <View
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 3.5,
                    height: 6,
                    width: 6,
                  }}
                />
                <AppText
                  role="labelMediumEmphasized"
                  numberOfLines={1}
                  style={{color: '#F5F5F7', letterSpacing: 0.2}}>
                  {provider.display_name}
                </AppText>
              </View>
            ) : null}
            <HeroTopButton
              ref={searchRef}
              onLayout={updateSearchNode}
              icon="magnify"
              iconColor="#FFFFFF"
              label={`Search in ${provider.display_name}`}
              hasTVPreferredFocus={isTV && !isDrawerOpen && !showMenuButton}
              nextFocusLeft={effectiveHamburgerNode ?? undefined}
              nextFocusRight={searchNode ?? undefined}
              nextFocusDown={watchNowNode ?? undefined}
              nextFocusUp={searchNode ?? undefined}
              onPress={() => setSearchActive(true)}
            />
          </TVFocusGuide>}

          <Animated.View
            entering={FadeInDown.delay(100)
              .springify()
              .damping(18)
              .stiffness(180)}
            onLayout={event =>
              setContentHeight(event.nativeEvent.layout.height)
            }
            style={{
              alignItems: editorialLeftAligned ? 'flex-start' : 'center',
              bottom: heroContentBottom,
              left: layout.horizontalPadding,
              position: 'absolute',
              right: layout.horizontalPadding,
            }}>
            {textReady ? (
              <Animated.View
                key={hero?.link || 'empty'}
                entering={FadeIn.duration(350)}
                style={{
                  alignItems: editorialLeftAligned ? 'flex-start' : 'center',
                  width: '100%',
                }}>
                {!posterLike && provider?.display_name ? (
                  <AppText
                    role="labelSmallEmphasized"
                    numberOfLines={1}
                    style={{
                      color: isLight
                        ? colors.onSurfaceVariant
                        : 'rgba(245, 245, 247, 0.68)',
                      letterSpacing: 1.6,
                      marginBottom: 8,
                      textAlign: editorialLeftAligned ? 'left' : 'center',
                      textTransform: 'uppercase',
                    }}>
                    {`Featured  ·  ${provider.display_name}`}
                  </AppText>
                ) : null}
                {heroData?.logo && !logoFailed ? (
                  <Image
                    source={{uri: heroData.logo}}
                    onError={() => setLogoFailed(true)}
                    resizeMode="contain"
                    resizeMethod="resize"
                    style={
                      posterLike
                        ? {
                            height: layout.isTablet ? 74 : 60,
                            width: Math.min(layout.isTablet ? 260 : 210, Math.max(160, layout.contentWidth - layout.horizontalPadding * 2)),
                          }
                        : {
                            height: layout.isTablet ? 116 : 94,
                            width: Math.min(layout.isTablet ? 390 : 280, Math.max(200, layout.contentWidth - layout.horizontalPadding * 2)),
                          }
                    }
                  />
                ) : heroData?.title || hero?.title ? (
                  <AppText
                    numberOfLines={posterLike ? 1 : 2}
                    role={posterLike ? 'titleLargeEmphasized' : 'headlineLarge'}
                    style={{
                      color: isLight ? colors.onBackground : '#FFFFFF',
                      letterSpacing: -0.6,
                      maxWidth: layout.isTablet
                        ? 580
                        : Math.max(240, layout.contentWidth - layout.horizontalPadding * 2),
                      textAlign: editorialLeftAligned ? 'left' : 'center',
                    }}>
                    {heroData?.title || hero?.title}
                  </AppText>
                ) : null}

                {genres.length > 0 ? (
                  <AppText
                    role="labelMediumEmphasized"
                    numberOfLines={1}
                    style={{
                      color: isLight
                        ? colors.onSurfaceVariant
                        : 'rgba(245, 245, 247, 0.78)',
                      letterSpacing: 0.35,
                      marginTop: posterLike ? 6 : 8,
                      textAlign: editorialLeftAligned ? 'left' : 'center',
                    }}>
                    {genres.join('  •  ')}
                  </AppText>
                ) : null}
                {editorialLeftAligned && heroData?.synopsis ? (
                  <AppText
                    role="bodyMedium"
                    numberOfLines={2}
                    style={{
                      color: isLight
                        ? colors.onSurfaceVariant
                        : 'rgba(245, 245, 247, 0.72)',
                      marginTop: 8,
                      maxWidth: 520,
                      textAlign: 'left',
                    }}>
                    {heroData.synopsis}
                  </AppText>
                ) : null}
              </Animated.View>
            ) : null}

            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                gap: 10,
                justifyContent: editorialLeftAligned ? 'flex-start' : 'center',
                marginTop: posterLike ? 12 : 16,
                width: '100%',
              }}>
              {!isTV ? (
                <Pressable
                  ref={watchNowRef as any}
                  onLayout={updateWatchNowNode}
                  accessibilityRole="button"
                  accessibilityLabel="Watch now"
                  onPress={openDetails}>
                  {({pressed}) => (
                    <View
                      style={{
                        height: 46,
                        borderRadius: 999,
                        borderCurve: 'continuous',
                        paddingHorizontal: 26,
                        backgroundColor: watchNowColor,
                        opacity: pressed ? 0.86 : 1,
                        shadowColor: '#000000',
                        shadowOffset: {width: 0, height: 6},
                        shadowOpacity: 0.32,
                        shadowRadius: 16,
                        elevation: 6,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8,
                      }}>
                      <MaterialCommunityIcons
                        name="play"
                        size={19}
                        color={isLight ? '#FFFFFF' : '#000000'}
                      />
                      <AppText
                        role="labelLargeEmphasized"
                        style={{
                          color: isLight ? '#FFFFFF' : '#000000',
                          fontWeight: '700',
                          letterSpacing: -0.1,
                        }}>
                        Watch now
                      </AppText>
                    </View>
                  )}
                </Pressable>
              ) : (
                <TVFocusable
                  ref={watchNowRef}
                  onLayout={updateWatchNowNode}
                  accessibilityRole="button"
                  accessibilityLabel="Watch now"
                  borderRadius={999}
                  focusScale={1.06}
                  focusBorderColor={focusBorderColor}
                  nextFocusUp={topFocusNode}
                  onPress={openDetails}
                  style={{
                    height: 46,
                    borderRadius: 999,
                    paddingHorizontal: 28,
                    backgroundColor: watchNowColor,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                  }}>
                  <MaterialCommunityIcons
                    name="play"
                    size={20}
                    color={getReadableContentColor(watchNowColor)}
                  />
                  <AppText
                    role="labelLargeEmphasized"
                    style={{
                      color: getReadableContentColor(watchNowColor),
                      fontWeight: '700',
                    }}>
                    Watch now
                  </AppText>
                </TVFocusable>
              )}
              {!isTV && hero?.link ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="More info"
                  onPress={openDetails}>
                  {({pressed}) => (
                    <View
                      style={{
                        height: 46,
                        borderRadius: 999,
                        borderCurve: 'continuous',
                        paddingHorizontal: 18,
                        backgroundColor: pressed
                          ? 'rgba(48, 48, 54, 0.92)'
                          : isLight
                            ? 'rgba(0, 0, 0, 0.08)'
                            : 'rgba(28, 28, 32, 0.84)',
                        borderColor: isLight
                          ? 'rgba(0, 0, 0, 0.16)'
                          : 'rgba(255, 255, 255, 0.18)',
                        borderWidth: StyleSheet.hairlineWidth,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 7,
                      }}>
                      <MaterialCommunityIcons
                        name="information-outline"
                        size={19}
                        color={isLight ? '#111113' : '#FFFFFF'}
                      />
                      <AppText
                        role="labelLargeEmphasized"
                        style={{
                          color: isLight ? '#111113' : '#FFFFFF',
                          fontWeight: '600',
                          letterSpacing: -0.1,
                        }}>
                        More Info
                      </AppText>
                    </View>
                  )}
                </Pressable>
              ) : null}
              {showHeroLibraryButton && (
                <HeroTopButton
                  filled
                  icon={inLibrary ? 'check' : 'plus'}
                  iconColor="#FFFFFF"
                  label={inLibrary ? 'Saved to Library' : 'Add to Library'}
                  onPress={toggleLibrary}
                  nextFocusLeft={watchNowNode}
                  nextFocusUp={topFocusNode}
                />
              )}
            </View>
          </Animated.View>
          {/* The dots sit below the title block so they never take space from
            the poster. */}
          {readyLinks.length > 1 ? (
            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={{
                alignSelf: editorialLeftAligned ? 'flex-end' : 'center',
                bottom: editorialLeftAligned ? heroContentBottom + 14 : 8,
                flexDirection: 'row',
                gap: 6,
                position: 'absolute',
                right: editorialLeftAligned ? layout.horizontalPadding : undefined,
              }}>
              {heroes.map((post, index) =>
                readyLinks.includes(post.link) ? (
                  <View
                    key={post.link}
                    style={{
                      backgroundColor:
                        index === activeIndex
                          ? isLight
                            ? '#111113'
                            : '#FFFFFF'
                          : isLight
                            ? 'rgba(0,0,0,0.22)'
                            : 'rgba(255,255,255,0.30)',
                      borderRadius: 999,
                      height: 4,
                      width: index === activeIndex ? 24 : 6,
                    }}
                  />
                ) : null,
              )}
            </View>
          ) : null}

          {libraryItem && (
            <LibraryCollectionDialog
              visible
              item={libraryItem}
              onClose={() => setLibraryItem(null)}
            />
          )}

          {/* Full-screen Search Overlay with Auto-completion Suggestions */}
{!externalControls && <HomeProviderSearch searchActive={searchActive} setSearchActive={setSearchActive} />}
        </View>
      </GestureDetector>
    );
  },
);

Hero.displayName = 'Hero';

export default Hero;
