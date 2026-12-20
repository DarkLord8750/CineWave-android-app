import {normalizeContentTags} from '../../../lib/contentTags';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useMemo, useState} from 'react';
import {Image, Linking, StyleSheet, View, findNodeHandle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useResponsiveLayout} from '../../../lib/layout/responsive';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import type {ResolvedAmbientBackdrop} from '../../../theme/ambientPalette';
import {AmbientHeroScrim} from '../../../theme/AmbientBackdrop';
import SkeletonLoader from '../../../components/Skeleton';
import AppText from '../../../components/ui/Text';
import SynopsisText from './SynopsisText';
import {isTV} from '../../../lib/tv';
import {TVFocusGuide, TVFocusable} from '../../../components/tv';
import useTVNavigationStore from '../../../lib/zustand/tvNavigationStore';

const FocusGuide = TVFocusGuide ?? View;

export const shouldShowSearchInOverview = ({
  hasFollow,
  hasWeb,
  hasExploreOrTrailer,
}: {
  hasFollow: boolean;
  hasWeb: boolean;
  hasExploreOrTrailer: boolean;
}): boolean => {
  // Save is always shown; move Search to the menu only when 3+ other actions fit on the page.
  const nonSearchActionCount =
    1 +
    (hasFollow ? 1 : 0) +
    (hasWeb ? 1 : 0) +
    (hasExploreOrTrailer ? 1 : 0);
  return nonSearchActionCount < 3;
};

interface ContentOverviewProps {
  ambientBackdrop?: ResolvedAmbientBackdrop | null;
  /** Sharp artwork fitted at its original ratio over the blurred backdrop. */
  headerPoster?: string;
  headerPosterAspectRatio?: number;
  genres?: string[];
  inLibrary: boolean;
  isFollowing?: boolean;
  isLoading: boolean;
  logo?: string;
  onBack: () => void;
  onTrack?: () => void;
  trackingLabel?: string;
  isTracked?: boolean;
  onFollowShow?: () => void;
  onOpenMenu?: () => void;
  backButtonRef?: React.RefObject<View | null>;
  onBackButtonLayout?: () => void;
  onOpenStory?: () => void;
  exploreRef?: React.RefObject<View | null>;
  onOpenWeb?: () => void;
  onSearchTitle?: () => void;
  onToggleLibrary: () => void;
  onToggleSynopsis: () => void;
  providerName: string;
  rating?: string;
  readMore: boolean;
  runtime?: string;
  synopsis: string;
  synopsisLoading: boolean;
  tags?: string[];
  title?: string;
  trailerUrl?: string;
  year?: string;
  /** Optional right-column content (episodes/streams) for wide tablet landscape layouts. */
  rightColumn?: React.ReactNode;
}

const HeaderIconButton = ({
  icon,
  label,
  onPress,
  focusRef,
  onLayout,
  preferredFocus = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  onLayout?: () => void;
  preferredFocus?: boolean;
}) => {


  return (
    <TVFocusable
      ref={focusRef}
      onLayout={onLayout}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }}
      hasTVPreferredFocus={isTV && preferredFocus}
      focusScale={1.1}
      borderRadius={22}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: 'rgba(20, 20, 22, 0.74)',
        borderColor: 'rgba(255, 255, 255, 0.18)',
        borderRadius: 22,
        borderWidth: StyleSheet.hairlineWidth,
        height: 44,
        justifyContent: 'center',
        width: 44,
      }}>
      <MaterialCommunityIcons name={icon} size={23} color="#FFFFFF" />
    </TVFocusable>
  );
};

const InfoAction = ({
  icon,
  label,
  onPress,
  focusRef,
  preferredFocus = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  preferredFocus?: boolean;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      hasTVPreferredFocus={isTV && preferredFocus}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      borderRadius={12}
      focusScale={1.04}
      focusedStyle={{
        backgroundColor: colors.surfaceContainerHigh ?? 'rgba(255, 255, 255, 0.14)',
      }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        borderCurve: 'continuous',
        borderRadius: 12,
        flex: 1,
        flexDirection: 'row',
        gap: 6,
        justifyContent: 'center',
        minHeight: 44,
        paddingHorizontal: 8,
        paddingVertical: 8,
      }}>
      <MaterialCommunityIcons name={icon} size={18} color={colors.primary} />
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={1}
        style={{
          color: colors.onSurface ?? colors.onBackground,
          fontWeight: '600',
        }}>
        {label}
      </AppText>
    </TVFocusable>
  );
};

const ContentOverview = ({
  ambientBackdrop,
  headerPoster,
  headerPosterAspectRatio,

  genres,
  inLibrary,
  isFollowing = false,
  isLoading,
  logo,
  onBack,
  onTrack,
  trackingLabel,
  isTracked = false,
  onFollowShow,
  onOpenMenu,
  backButtonRef,
  onBackButtonLayout,
  onOpenStory,
  exploreRef,
  onOpenWeb,
  onSearchTitle,
  onToggleLibrary,
  onToggleSynopsis,
  providerName,
  rating,
  readMore,
  runtime,
  synopsis,
  synopsisLoading,
  tags,
  title,
  trailerUrl,
  year,
  rightColumn,
}: ContentOverviewProps) => {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const backdropHeight = layout.backdropHeight;

  const colors = useM3Colors();
  const [logoFailed, setLogoFailed] = useState(false);
  const useTwoColumn =
    !isTV && layout.isTablet && layout.isLandscape && Boolean(rightColumn);
  const contentContainerMaxWidth = useTwoColumn
    ? Math.max(
        layout.detailMaxWidth,
        Math.min(layout.width - layout.horizontalPadding * 2, 1140),
      )
    : isTV
      ? layout.tvContentMaxWidth
      : layout.detailMaxWidth;
  const metadata = useMemo(
    () =>
      normalizeContentTags([year, runtime, ...(genres ?? []), ...(tags ?? [])])
        .slice(0, 5),
    [genres, runtime, tags, year],
  );
  const normalizedRating = rating?.replace(/\s*\/\s*10$/i, '').trim();
  const trimmedTrailerUrl = trailerUrl?.trim();
  const showSearchInline =
    Boolean(onSearchTitle) &&
    shouldShowSearchInOverview({
      hasFollow: Boolean(onFollowShow),
      hasWeb: Boolean(onOpenWeb),
      hasExploreOrTrailer: Boolean(onOpenStory || trimmedTrailerUrl),
    });

  useEffect(() => {
    setLogoFailed(false);
  }, [logo]);

  return (
    <View>
      <View
        style={{
          height: backdropHeight,
          overflow: 'hidden',
          width: '100%',
        }}>
        {headerPoster && headerPosterAspectRatio ? (
          <View
            pointerEvents="none"
            style={{
              height: 0,
              opacity: 0,
              overflow: 'hidden',
              width: 0,
            }}
          />
        ) : null}
        {ambientBackdrop ? (
          <AmbientHeroScrim
            backdrop={ambientBackdrop}
            heroHeight={backdropHeight}
          />
        ) : (
        <LinearGradient
          colors={[
            'rgba(0,0,0,0.44)',
            'rgba(0,0,0,0.06)',
            'rgba(0,0,0,0.58)',
            colors.background,
          ]}
          locations={[0, 0.28, 0.68, 1]}
          style={{
            height: backdropHeight,
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        />
        )}


        {onOpenMenu && (
          <View
            style={{
              position: 'absolute',
              right: isTV ? layout.tvOverscanHorizontal : layout.horizontalPadding,
              top: isTV ? 28 : insets.top + 12,
              zIndex: 2,
            }}>
            <HeaderIconButton icon="dots-vertical" label="More options" onPress={onOpenMenu} preferredFocus={false} />
          </View>
        )}
        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            left: isTV ? layout.horizontalPadding : Math.max(12, layout.horizontalPadding - 4),
            position: 'absolute',
            top: isTV ? 28 : insets.top + 12,
            zIndex: 2,
          }}>
          <HeaderIconButton
            focusRef={backButtonRef}
            onLayout={onBackButtonLayout}
            icon="arrow-left"
            label="Go back"
            onPress={onBack}
          />
        </View>

        <View
          style={{
            bottom: 12,
            left: layout.horizontalPadding,
            position: 'absolute',
            right: layout.horizontalPadding,
          }}>
          <View
            style={{
              alignSelf: 'center',
              maxWidth: contentContainerMaxWidth,
              width: '100%',
            }}>
            <AppText
              role="labelSmallEmphasized"
              numberOfLines={1}
              style={{
                color: colors.onSurfaceVariant,
                fontSize: 10.5,
                fontWeight: '700',
                letterSpacing: 1.8,
                marginBottom: 6,
                textTransform: 'uppercase',
              }}>
              {providerName}
            </AppText>
            <View
              style={{
                alignItems: 'flex-end',
                flexDirection: 'row',
                gap: 12,
                justifyContent: 'space-between',
              }}>
              <View style={{flex: 1, minWidth: 0}}>
                {isLoading ? (
                  <SkeletonLoader show height={34} width={190} marginVertical={0} />
                ) : logo && !logoFailed ? (
                  <Image
                    source={{uri: logo}}
                    onError={() => setLogoFailed(true)}
                    resizeMode="contain"
                    resizeMethod="resize"
                    style={
                      layout.isTablet
                        ? {alignSelf: 'flex-start', height: 72, width: 260}
                        : {alignSelf: 'flex-start', height: 58, width: 210}
                    }
                  />
                ) : (
                  <AppText
                    role="headlineMediumEmphasized"
                    numberOfLines={2}
                    style={{
                      color: colors.onBackground,
                      fontWeight: '800',
                      letterSpacing: -0.5,
                    }}>
                    {title || 'Unknown title'}
                  </AppText>
                )}
              </View>
              {normalizedRating ? (
                <View
                  style={{
                    alignItems: 'center',
                    backgroundColor: 'rgba(20, 20, 22, 0.78)',
                    borderColor: 'rgba(255, 255, 255, 0.16)',
                    borderCurve: 'continuous',
                    borderRadius: 999,
                    borderWidth: StyleSheet.hairlineWidth,
                    flexDirection: 'row',
                    gap: 4,
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                  }}>
                  <MaterialCommunityIcons name="star" size={14} color="#F5F5F7" />
                  <AppText
                    role="labelLargeEmphasized"
                    style={{color: '#F5F5F7', fontWeight: '700'}}>
                    {normalizedRating}
                  </AppText>
                </View>
              ) : null}
            </View>
            {metadata.length > 0 ? (
              <AppText
                role="labelMedium"
                numberOfLines={1}
                style={{
                  color: colors.onSurfaceVariant,
                  letterSpacing: 0.2,
                  marginTop: 6,
                }}>
                {metadata.join('  •  ')}
              </AppText>
            ) : null}
          </View>
        </View>
      </View>

      <View
        style={{
          backgroundColor: ambientBackdrop ? 'transparent' : colors.background,
          paddingHorizontal: layout.horizontalPadding,
          paddingTop: useTwoColumn ? 10 : 4,
        }}>
        <View
          style={{
            alignItems: useTwoColumn ? 'flex-start' : 'stretch',
            alignSelf: 'center',
            flexDirection: useTwoColumn ? 'row' : 'column',
            gap: useTwoColumn ? 28 : 0,
            maxWidth: contentContainerMaxWidth,
            width: '100%',
          }}>
          <View style={useTwoColumn ? {flex: 0.42, minWidth: 0} : undefined}>
            {synopsisLoading ? (
              <View style={{gap: 6, marginTop: 4, maxWidth: isTV ? 820 : undefined}}>
                <SkeletonLoader show height={16} width="100%" marginVertical={0} />
                <SkeletonLoader show height={16} width="88%" marginVertical={0} />
              </View>
            ) : (
              <View style={{maxWidth: isTV ? 820 : undefined}}>
                <SynopsisText
                  synopsis={synopsis}
                  expanded={readMore}
                  onToggle={onToggleSynopsis}
                />
              </View>
            )}

            <FocusGuide
              trapFocusRight={true}
              style={{
                backgroundColor: colors.surfaceContainerLow ?? 'rgba(255, 255, 255, 0.05)',
                borderColor: colors.outlineVariant ?? 'rgba(255, 255, 255, 0.10)',
                borderCurve: 'continuous',
                borderRadius: 14,
                borderWidth: StyleSheet.hairlineWidth,
                flexDirection: 'row',
                marginTop: 14,
                padding: 4,
              }}>
              {onFollowShow ? (
                <InfoAction
                  icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
                  label={isFollowing ? 'Following' : 'Follow'}
                  onPress={onFollowShow}
                />
              ) : null}
              {onTrack ? (
                <InfoAction
                  icon={isTracked ? 'check-circle' : 'bookmark-multiple-outline'}
                  label={trackingLabel || 'Track'}
                  onPress={onTrack}
                />
              ) : null}
              {showSearchInline && onSearchTitle ? (
                <InfoAction icon="magnify" label="Search" onPress={onSearchTitle} />
              ) : null}
              {onOpenWeb ? (
                <InfoAction icon="web" label="Web" onPress={onOpenWeb} />
              ) : null}
              {onOpenStory ? (
                <InfoAction
                  icon="book-open-page-variant-outline"
                  label="Explore"
                  focusRef={exploreRef}
                  onPress={onOpenStory}
                />
              ) : trimmedTrailerUrl ? (
                <InfoAction
                  icon="movie-play-outline"
                  label="Trailer"
                  onPress={() => Linking.openURL(trimmedTrailerUrl)}
                />
              ) : null}
              <InfoAction
                icon={inLibrary ? 'bookmark-check' : 'bookmark-plus-outline'}
                label={inLibrary ? 'Saved' : 'Save'}
                onPress={onToggleLibrary}
              />
            </FocusGuide>
          </View>
          {useTwoColumn ? (
            <View style={{flex: 0.58, minWidth: 0, paddingTop: 2}}>
              {rightColumn}
            </View>
          ) : null}
        </View>

      </View>
    </View>
  );
};

export default ContentOverview;
