import {normalizeContentTags} from '../../../lib/contentTags';
import {fitArtworkSize} from '../../../lib/artworkLayout';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {useEffect, useMemo, useState} from 'react';
import {Image, Linking, StyleSheet, View, findNodeHandle} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {useResponsiveLayout} from '../../../lib/layout/responsive';
import {useM3Colors} from '../../../theme/M3PaletteContext';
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
  backgroundImage?: string;
  /** Sharp artwork fitted at its original ratio over the blurred backdrop. */
  headerPoster?: string;
  headerPosterAspectRatio?: number;
  genres?: string[];
  inLibrary: boolean;
  isFollowing?: boolean;
  isLoading: boolean;
  logo?: string;
  onBack: () => void;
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
}

const HeaderIconButton = ({
  icon,
  label,
  onPress,
  focusRef,
  onLayout,
  preferredFocus = true,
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
        backgroundColor: 'rgba(11, 17, 30, 0.62)',
        borderColor: 'rgba(255, 255, 255, 0.24)',
        borderRadius: 22,
        borderWidth: 1,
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
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
}) => {
  const colors = useM3Colors();

  return (
    <TVFocusable
      ref={focusRef}
      onFocus={() => {
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      borderRadius={16}
      focusScale={1.05}
      focusedStyle={{
        backgroundColor: colors.surfaceContainerHigh ?? 'rgba(255, 255, 255, 0.12)',
      }}
      accessibilityLabel={label}
      onPress={onPress}
      style={{
        alignItems: 'center',
        borderRadius: 14,
        flex: 1,
        justifyContent: 'center',
        minHeight: 68,
        paddingHorizontal: 6,
        paddingVertical: 10,
      }}>
      <MaterialCommunityIcons name={icon} size={25} color={colors.primary} />
      <AppText
        role="labelMediumEmphasized"
        numberOfLines={2}
        style={{
          color: colors.onSurface ?? colors.onBackground,
          marginTop: 7,
          textAlign: 'center',
        }}>
        {label}
      </AppText>
    </TVFocusable>
  );
};

const CompactChip = ({label}: {label: string}) => {
  const colors = useM3Colors();

  return (
    <View
      style={{
        backgroundColor: colors.surfaceContainerHigh ?? 'rgba(255, 255, 255, 0.08)',
        borderColor: colors.outlineVariant ?? 'rgba(255, 255, 255, 0.14)',
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 11,
        paddingVertical: 5,
      }}>
      <AppText
        role="labelMediumEmphasized"
        style={{color: colors.onSurface ?? colors.onBackground}}>
        {label}
      </AppText>
    </View>
  );
};

const ContentOverview = ({
  headerPoster,
  headerPosterAspectRatio,
  genres,
  inLibrary,
  isFollowing = false,
  isLoading,
  logo,
  onBack,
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
}: ContentOverviewProps) => {
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const backdropHeight = layout.backdropHeight;
  const artworkTop = (isTV ? 28 : insets.top + 12) + 8;
  const artworkSize = fitArtworkSize(
    headerPosterAspectRatio ?? 2 / 3,
    Math.max(120, layout.contentWidth - layout.horizontalPadding * 2),
    Math.max(0, backdropHeight - artworkTop - 20),
  );
  const colors = useM3Colors();
  const [logoFailed, setLogoFailed] = useState(false);
  const metadata = useMemo(
    () =>
      normalizeContentTags([year, runtime, ...(genres ?? []), ...(tags ?? [])])
        .slice(0, 6),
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
        <LinearGradient
          colors={['rgba(0,0,0,0.12)', 'rgba(0,0,0,0.1)', colors.background]}
          locations={[0, 0.58, 1]}
          style={{
            height: backdropHeight,
            left: 0,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        />

        {headerPoster ? (
          <View
            pointerEvents="none"
            style={{
              alignItems: 'center',
              justifyContent: 'center',
              bottom: 20,
              left: 0,
              position: 'absolute',
              right: 0,
              top: artworkTop,
            }}>
            <View
              style={{
                width: artworkSize.width,
                height: artworkSize.height,
                borderRadius: layout.isTablet ? 20 : 16,
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: 'rgba(255,255,255,0.28)',
                shadowColor: '#000',
                shadowOffset: {width: 0, height: 14},
                shadowOpacity: 0.48,
                shadowRadius: 24,
                elevation: 16,
                overflow: 'hidden',
              }}>
              <Image
                source={{uri: headerPoster}}
                resizeMode="contain"
                resizeMethod="resize"
                style={{height: '100%', width: '100%'}}
              />
            </View>
          </View>
        ) : null}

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
          }}>
          <HeaderIconButton
            focusRef={backButtonRef}
            onLayout={onBackButtonLayout}
            icon="arrow-left"
            label="Go back"
            onPress={onBack}
          />
        </View>
      </View>

      <View style={{backgroundColor: colors.background, paddingHorizontal: layout.horizontalPadding}}>
        <View
          style={{
            alignSelf: 'center',
            maxWidth: isTV ? layout.tvContentMaxWidth : layout.detailMaxWidth,
            width: '100%',
          }}>
          <View
            style={{
              alignItems: 'flex-end',
              flexDirection: 'row',
              gap: 16,
              justifyContent: 'space-between',
            }}>
            <View style={{flex: 1, minWidth: 0}}>
              {isLoading ? (
                <SkeletonLoader show height={38} width={190} marginVertical={0} />
              ) : logo && !logoFailed ? (
                <Image
                  source={{uri: logo}}
                  onError={() => setLogoFailed(true)}
                  resizeMode="contain"
                  resizeMethod="resize"
                  style={
                    layout.isTablet
                      ? {height: 76, width: 260}
                      : {height: 64, width: 220}
                  }
                />
              ) : (
                <AppText
                  role="headlineMediumEmphasized"
                  numberOfLines={2}
                  style={{color: colors.onBackground}}>
                  {title || 'Unknown title'}
                </AppText>
              )}
            </View>
            {normalizedRating ? (
              <View
                style={{
                  alignItems: 'center',
                  backgroundColor: colors.surfaceContainerHigh ?? 'rgba(255, 255, 255, 0.1)',
                  borderColor: colors.outlineVariant ?? 'rgba(255, 255, 255, 0.18)',
                  borderRadius: 999,
                  borderWidth: 1,
                  flexDirection: 'row',
                  gap: 5,
                  paddingHorizontal: 11,
                  paddingVertical: 6,
                }}>
                <MaterialCommunityIcons name="star" size={16} color="#FFD60A" />
                <AppText
                  role="titleMediumEmphasized"
                  style={{color: colors.onBackground}}>
                  {normalizedRating}
                </AppText>
                <AppText
                  role="labelMedium"
                  style={{color: colors.onSurfaceVariant}}>
                  /10
                </AppText>
              </View>
            ) : null}
          </View>

          {metadata.length > 0 ? (
            <View
              style={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 7,
                marginTop: 14,
              }}>
              {metadata.map(item => (
                <CompactChip key={item} label={item} />
              ))}
            </View>
          ) : null}

          <View
            style={{
              backgroundColor: colors.surfaceContainerLow ?? 'rgba(255, 255, 255, 0.05)',
              borderColor: colors.outlineVariant ?? 'rgba(255, 255, 255, 0.12)',
              borderRadius: 20,
              borderWidth: 1,
              marginTop: 18,
              padding: 16,
            }}>
            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: 10,
              }}>
              <View style={{alignItems: 'center', flexDirection: 'row', flex: 1, gap: 10}}>
                <View
                  style={{
                    backgroundColor: colors.primary,
                    borderRadius: 999,
                    height: 16,
                    width: 3.5,
                  }}
                />
                <AppText
                  role="titleLargeEmphasized"
                  style={{color: colors.onBackground}}>
                  Synopsis
                </AppText>
              </View>
              <View
                style={{
                  backgroundColor: colors.surfaceContainerHigh ?? 'rgba(255, 255, 255, 0.1)',
                  borderRadius: 999,
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                }}>
                <AppText
                  role="labelMediumEmphasized"
                  numberOfLines={1}
                  style={{color: colors.primary}}>
                  {providerName}
                </AppText>
              </View>
            </View>

            {synopsisLoading ? (
              <View style={{gap: 7, marginTop: 12, maxWidth: isTV ? 820 : undefined}}>
                <SkeletonLoader show height={18} width="100%" marginVertical={0} />
                <SkeletonLoader show height={18} width="94%" marginVertical={0} />
                <SkeletonLoader show height={18} width="72%" marginVertical={0} />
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
          </View>

          <FocusGuide
            trapFocusRight={true}
            style={{
              backgroundColor: colors.surfaceContainerLow ?? 'rgba(255, 255, 255, 0.05)',
              borderColor: colors.outlineVariant ?? 'rgba(255, 255, 255, 0.12)',
              borderRadius: 20,
              borderWidth: 1,
              flexDirection: 'row',
              marginTop: 14,
              paddingHorizontal: 4,
              paddingVertical: 4,
            }}>
            {onFollowShow ? (
              <InfoAction
                icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
                label={isFollowing ? 'Following' : 'Follow'}
                onPress={onFollowShow}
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
      </View>
    </View>
  );
};

export default ContentOverview;
