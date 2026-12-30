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
}) => (
  <TVFocusable
    ref={focusRef}
    onLayout={onLayout}
    onFocus={() => {
      if (isTV && focusRef?.current) {
        const handle = findNodeHandle(focusRef.current);
        if (handle) {
          useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
        }
      }
    }}
    hasTVPreferredFocus={isTV && preferredFocus}
    focusScale={1.08}
    focusBorderColor="#FFFFFF"
    borderRadius={22}
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={styles.headerCircleBtn}>
    <MaterialCommunityIcons name={icon} size={22} color="#FFFFFF" />
  </TVFocusable>
);

const InfoActionChip = ({
  icon,
  label,
  active = false,
  onPress,
  focusRef,
  preferredFocus = false,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  active?: boolean;
  onPress: () => void;
  focusRef?: React.RefObject<View | null>;
  preferredFocus?: boolean;
}) => {
  const [focused, setFocused] = useState(false);
  const ink = focused || active ? '#000000' : '#F5F5F7';

  return (
    <TVFocusable
      ref={focusRef}
      hasTVPreferredFocus={isTV && preferredFocus}
      onFocus={() => {
        setFocused(true);
        if (isTV && focusRef?.current) {
          const handle = findNodeHandle(focusRef.current);
          if (handle) {
            useTVNavigationStore.getState().setActiveScreenFocusHandle(handle);
          }
        }
      }}
      onBlur={() => setFocused(false)}
      borderRadius={999}
      focusScale={1.05}
      focusBorderColor="#FFFFFF"
      focusedStyle={{
        backgroundColor: '#FFFFFF',
      }}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={active ? {selected: true} : undefined}
      onPress={onPress}
      style={[styles.actionChip, active && styles.actionChipActive]}>
      <View style={styles.actionChipInner}>
        <MaterialCommunityIcons name={icon} size={17} color={ink} />
        <AppText
          role="labelMediumEmphasized"
          numberOfLines={1}
          style={{
            color: ink,
            fontSize: 13,
            fontWeight: focused || active ? '700' : '600',
            letterSpacing: -0.1,
          }}>
          {label}
        </AppText>
      </View>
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
        Math.min(layout.width - layout.horizontalPadding * 2, 1180),
      )
    : isTV
      ? layout.tvContentMaxWidth
      : layout.detailMaxWidth;

  const metadata = useMemo(
    () =>
      normalizeContentTags([year, runtime, ...(genres ?? []), ...(tags ?? [])])
        .slice(0, 4),
    [genres, runtime, tags, year],
  );
  const hasFramedPoster = Boolean(
    headerPoster &&
      headerPosterAspectRatio &&
      !/placehold\.jp/i.test(headerPoster),
  );
  const posterAspect = Math.max(
    0.45,
    Math.min(1.8, headerPosterAspectRatio || 0.67),
  );
  const basePosterWidth = isTV
    ? 144
    : layout.isTablet
      ? 132
      : layout.isSmallPhone
        ? 96
        : 112;
  const posterWidth =
    posterAspect >= 1.15 ? Math.round(basePosterWidth * 1.4) : basePosterWidth;
  const posterHeight = Math.round(posterWidth / posterAspect);
  const effectiveBackdropHeight = hasFramedPoster
    ? Math.max(
        backdropHeight,
        posterHeight + (isTV ? 116 : insets.top + 108),
      )
    : backdropHeight;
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
          height: effectiveBackdropHeight,
          overflow: 'hidden',
          width: '100%',
        }}>
        {ambientBackdrop ? (
          <AmbientHeroScrim
            backdrop={ambientBackdrop}
            heroHeight={effectiveBackdropHeight}
          />
        ) : (
          <LinearGradient
            colors={[
              'rgba(10,6,8,0.24)',
              'rgba(10,6,8,0.02)',
              'rgba(10,6,8,0.22)',
              'rgba(12,8,10,0.48)',
              'rgba(12,8,10,0.56)',
            ]}
            locations={[0, 0.25, 0.55, 0.82, 1]}
            style={{
              height: effectiveBackdropHeight,
              left: 0,
              position: 'absolute',
              right: 0,
              top: 0,
            }}
          />
        )}
        {hasFramedPoster ? (
          <LinearGradient
            pointerEvents="none"
            colors={[
              'rgba(10,6,8,0.18)',
              'rgba(10,6,8,0.34)',
              'rgba(12,8,10,0.56)',
            ]}
            locations={[0, 0.55, 1]}
            style={{
              height: effectiveBackdropHeight,
              left: 0,
              position: 'absolute',
              right: 0,
              top: 0,
            }}
          />
        ) : null}

        <View
          style={{
            alignItems: 'center',
            flexDirection: 'row',
            left: isTV
              ? layout.horizontalPadding
              : Math.max(12, layout.horizontalPadding - 2),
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

        {onOpenMenu ? (
          <View
            style={{
              position: 'absolute',
              right: isTV ? layout.tvOverscanHorizontal : layout.horizontalPadding,
              top: isTV ? 28 : insets.top + 12,
              zIndex: 2,
            }}>
            <HeaderIconButton
              icon="dots-vertical"
              label="More options"
              onPress={onOpenMenu}
            />
          </View>
        ) : null}

        <View
          style={{
            bottom: 14,
            left: layout.horizontalPadding,
            position: 'absolute',
            right: layout.horizontalPadding,
          }}>
          <View
            style={{
              alignItems: hasFramedPoster ? 'flex-end' : 'stretch',
              alignSelf: 'center',
              flexDirection: hasFramedPoster ? 'row' : 'column',
              gap: hasFramedPoster ? (isTV ? 24 : 16) : 0,
              maxWidth: contentContainerMaxWidth,
              width: '100%',
            }}>
            {hasFramedPoster ? (
              <View
                style={[
                  styles.framedPosterWrap,
                  {
                    height: posterHeight,
                    width: posterWidth,
                  },
                ]}>
                <Image
                  source={{uri: headerPoster}}
                  resizeMode="contain"
                  style={styles.framedPosterImage}
                />
              </View>
            ) : null}

            <View style={{flex: hasFramedPoster ? 1 : undefined, minWidth: 0}}>
              <View style={styles.sourcePill}>
                <View style={styles.sourceDot} />
                <AppText
                  role="labelSmallEmphasized"
                  numberOfLines={1}
                  style={styles.sourceText}>
                  {providerName}
                </AppText>
              </View>

              <View style={styles.titleRow}>
                <View style={{flex: 1, minWidth: 0}}>
                  {isLoading ? (
                    <SkeletonLoader
                      show
                      height={36}
                      width={200}
                      marginVertical={0}
                      style={{borderRadius: 10}}
                    />
                  ) : logo && !logoFailed ? (
                    <Image
                      source={{uri: logo}}
                      onError={() => setLogoFailed(true)}
                      resizeMode="contain"
                      resizeMethod="resize"
                      style={
                        layout.isTablet || isTV
                          ? {alignSelf: 'flex-start', height: 74, width: 260}
                          : {alignSelf: 'flex-start', height: 58, width: hasFramedPoster ? 196 : 224}
                      }
                    />
                  ) : (
                    <AppText
                      role="headlineLargeEmphasized"
                      numberOfLines={hasFramedPoster ? 3 : 2}
                      style={[
                        styles.heroTitle,
                        {
                          color: colors.onBackground,
                          fontSize: isTV ? 36 : layout.isTablet ? 32 : hasFramedPoster ? 25 : 28,
                          lineHeight: isTV ? 42 : layout.isTablet ? 38 : hasFramedPoster ? 30 : 34,
                        },
                      ]}>
                      {title || 'Unknown title'}
                    </AppText>
                  )}
                </View>
              </View>

              {normalizedRating || metadata.length > 0 ? (
                <View style={styles.metaRow}>
                  {normalizedRating ? (
                    <View style={styles.ratingBadge}>
                      <MaterialCommunityIcons
                        name="star"
                        size={13}
                        color="#FFFFFF"
                      />
                      <AppText
                        role="labelMediumEmphasized"
                        style={styles.ratingText}>
                        {normalizedRating}
                      </AppText>
                    </View>
                  ) : null}
                  {metadata.map(item => (
                    <View key={item} style={styles.metaChip}>
                      <AppText
                        role="labelSmallEmphasized"
                        numberOfLines={1}
                        style={styles.metaChipText}>
                        {item}
                      </AppText>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          </View>
        </View>
      </View>

      <View
        style={{
          backgroundColor: 'transparent',
          paddingHorizontal: layout.horizontalPadding,
          paddingTop: useTwoColumn ? 12 : 8,
        }}>
        <View
          style={{
            alignItems: useTwoColumn ? 'flex-start' : 'stretch',
            alignSelf: 'center',
            flexDirection: useTwoColumn ? 'row' : 'column',
            gap: useTwoColumn ? 32 : 0,
            maxWidth: contentContainerMaxWidth,
            width: '100%',
          }}>
          <View style={useTwoColumn ? {flex: 0.42, minWidth: 0} : undefined}>
            {synopsisLoading ? (
              <View
                style={{
                  gap: 8,
                  marginTop: 4,
                  maxWidth: isTV ? 820 : 680,
                }}>
                <SkeletonLoader
                  show
                  height={15}
                  width="100%"
                  marginVertical={0}
                  style={{borderRadius: 6}}
                />
                <SkeletonLoader
                  show
                  height={15}
                  width="90%"
                  marginVertical={0}
                  style={{borderRadius: 6}}
                />
                <SkeletonLoader
                  show
                  height={15}
                  width="64%"
                  marginVertical={0}
                  style={{borderRadius: 6}}
                />
              </View>
            ) : (
              <View style={{maxWidth: isTV ? 820 : 680}}>
                <SynopsisText
                  synopsis={synopsis}
                  expanded={readMore}
                  onToggle={onToggleSynopsis}
                />
              </View>
            )}

            <FocusGuide
              trapFocusRight={true}
              style={styles.actionsRow}>
              {onFollowShow ? (
                <InfoActionChip
                  icon={isFollowing ? 'bell-ring' : 'bell-plus-outline'}
                  label={isFollowing ? 'Following' : 'Follow'}
                  active={isFollowing}
                  onPress={onFollowShow}
                />
              ) : null}
              {onTrack ? (
                <InfoActionChip
                  icon={isTracked ? 'check-circle' : 'bookmark-multiple-outline'}
                  label={trackingLabel || 'Track'}
                  active={isTracked}
                  onPress={onTrack}
                />
              ) : null}
              {showSearchInline && onSearchTitle ? (
                <InfoActionChip
                  icon="magnify"
                  label="Search"
                  onPress={onSearchTitle}
                />
              ) : null}
              {onOpenWeb ? (
                <InfoActionChip
                  icon="web"
                  label="Web"
                  onPress={onOpenWeb}
                />
              ) : null}
              {onOpenStory ? (
                <InfoActionChip
                  icon="compass-outline"
                  label="Explore"
                  focusRef={exploreRef}
                  onPress={onOpenStory}
                />
              ) : trimmedTrailerUrl ? (
                <InfoActionChip
                  icon="movie-play-outline"
                  label="Trailer"
                  onPress={() => Linking.openURL(trimmedTrailerUrl)}
                />
              ) : null}
              <InfoActionChip
                icon={inLibrary ? 'bookmark-check' : 'bookmark-plus-outline'}
                label={inLibrary ? 'Saved' : 'Save'}
                active={inLibrary}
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

const styles = StyleSheet.create({
  headerCircleBtn: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderColor: 'rgba(255, 255, 255, 0.34)',
    borderRadius: 22,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  sourcePill: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  sourceDot: {
    backgroundColor: '#FFFFFF',
    borderRadius: 3,
    height: 6,
    opacity: 0.92,
    width: 6,
  },
  sourceText: {
    color: 'rgba(255, 255, 255, 0.94)',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  titleRow: {
    alignItems: 'flex-end',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  heroTitle: {
    fontWeight: '800',
    letterSpacing: -0.7,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  ratingBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderColor: 'rgba(255, 255, 255, 0.32)',
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  metaChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.11)',
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  metaChipText: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 12,
    fontWeight: '500',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
    marginBottom: 6,
  },
  actionChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.10)',
    borderColor: 'rgba(255, 255, 255, 0.28)',
    borderCurve: 'continuous',
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 15,
    paddingVertical: 9,
  },
  actionChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  actionChipInner: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  framedPosterWrap: {
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    borderColor: 'rgba(255, 255, 255, 0.22)',
    borderCurve: 'continuous',
    borderRadius: 14,
    borderWidth: 1,
    elevation: 14,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.55,
    shadowRadius: 18,
  },
  framedPosterImage: {
    height: '100%',
    width: '100%',
  },
});

export default ContentOverview;
