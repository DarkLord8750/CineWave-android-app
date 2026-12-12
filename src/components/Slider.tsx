import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {StyleSheet, View} from 'react-native';
import {useResponsiveLayout} from '../lib/layout/responsive';
import {FlatList} from 'react-native-gesture-handler';
import React, {
  memo,
  useCallback,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
} from 'react';
import type {Post} from '../lib/providers/types';
import {deduplicatePosts} from '../lib/providers/deduplicatePosts';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useNavigation} from '@react-navigation/native';
import {HomeStackParamList} from '../App';
import useContentStore from '../lib/zustand/contentStore';
import useNavigationPreferencesStore from '../lib/zustand/navigationPreferencesStore';
import useTitlePreviewStore from '../lib/zustand/titlePreviewStore';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {settingsStorage} from '../lib/storage';
import {
  resolvePostPreview,
  type ResolvedPostPreview,
} from '../lib/providers/postPreview';
import SkeletonLoader from './Skeleton';
import MediaPosterCard, {
  getResponsiveCardWidth,
} from './MediaPosterCard';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isTV} from '../lib/tv/constants';
import {TVFocusable, TVFocusGuide} from './tv';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';

import AppText from './ui/Text';
import {beginUIInteraction, endUIInteraction} from '../lib/performance/idleWork';

const SKELETON_CARD_SPAN = 136;
const MAX_SKELETON_CARDS = 20;
const rowOffsets = new Map<string, number>();
const saveRowOffset = (key: string, offset: number) => {
  rowOffsets.delete(key);
  rowOffsets.set(key, offset);
  if (rowOffsets.size > 120) rowOffsets.delete(rowOffsets.keys().next().value!);
};

const SliderSeparator = () => <View style={{width: 14}} />;

// One memoized cell per post, so the press handler stays stable and
// MediaPosterCard skips re-rendering when the list re-renders.
const SliderPosterItem = memo(
  ({
    item,
    contentWidth,
    enableHoldPreview,
    onPressItem,
    onPreviewStart,
    onPreviewRelease,
  }: {
    item: Post;
    contentWidth: number;
    enableHoldPreview: boolean;
    onPressItem: (item: Post) => void;
    onPreviewStart: (item: Post, preview: ResolvedPostPreview) => number;
    onPreviewRelease: (sessionId: number) => void;
  }) => {
    const cardWidth = getResponsiveCardWidth(contentWidth, item.aspectRatio);
    const preview = useMemo(
      () => (enableHoldPreview ? resolvePostPreview(item) : null),
      [enableHoldPreview, item],
    );
    const activeSessionIdRef = useRef<number | null>(null);
    const handleLongPress = useCallback(() => {
      if (!preview) {
        return;
      }
      activeSessionIdRef.current = onPreviewStart(item, preview);
    }, [item, onPreviewStart, preview]);
    const handleTouchRelease = useCallback(() => {
      const sessionId = activeSessionIdRef.current;
      if (sessionId === null) {
        return;
      }
      activeSessionIdRef.current = null;
      onPreviewRelease(sessionId);
    }, [onPreviewRelease]);

    useEffect(
      () => () => {
        const sessionId = activeSessionIdRef.current;
        if (sessionId !== null) {
          activeSessionIdRef.current = null;
          onPreviewRelease(sessionId);
        }
      },
      [onPreviewRelease],
    );
    const handlePress = useCallback(
      () => onPressItem(item),
      [onPressItem, item],
    );

    return (
      <MediaPosterCard
        title={item.title}
        poster={item.image}
        width={cardWidth}
        aspectRatio={item.aspectRatio}
        borderRadius={item.borderRadius}
        cornerTag={item.cornerTag || item.tag}
        onPress={handlePress}
        onLongPress={preview ? handleLongPress : undefined}
        onTouchRelease={preview ? handleTouchRelease : undefined}
      />
    );
  },
);

const Slider = ({
  isLoading,
  title,
  posts,
  filter,
  providerValue,
  scrollKey,
  isSearch = false,
  error,
  deferPosts = false,
  enableHoldPreview = false,
}: {
  isLoading: boolean;
  title: string;
  posts: Post[];
  filter: string;
  providerValue?: string;
  scrollKey?: string;
  isSearch?: boolean;
  error?: string;
  deferPosts?: boolean;
  enableHoldPreview?: boolean;
}): React.ReactElement => {
  // Explicit row providers must not subscribe recycled/offscreen rows to the
  // global selection change before Home supplies their new data.
  const fallbackProviderValue = useContentStore(state =>
    providerValue ? undefined : state.provider?.value,
  );
  const holdPreviewEnabled = useNavigationPreferencesStore(state =>
    enableHoldPreview ? (state?.holdPreviewEnabled ?? true) : false,
  );
  const colors = useM3Colors();
  const focusBorderColor = useTVFocusBorderColor();
  const navigation =
    useNavigation<NativeStackNavigationProp<HomeStackParamList>>();
  const [isSelected, setSelected] = React.useState('');
  const listRef = useRef<FlatList<Post>>(null);
  const holdPreviewActive = useTitlePreviewStore(
    state => enableHoldPreview && state.activePreview?.dismissOnRelease === true,
  );
  const pendingOffset = useRef<number | undefined>(undefined);
  const interactionKey = `home-row:${scrollKey ?? title}`;
  React.useEffect(() => () => {
    endUIInteraction(interactionKey + ":drag");
    endUIInteraction(interactionKey + ":momentum");
  }, [interactionKey]);
  useLayoutEffect(() => {
    if (isTV || !scrollKey || isLoading) return;
    setSelected('');
    pendingOffset.current = rowOffsets.get(scrollKey) ?? 0;
    listRef.current?.scrollToOffset({
      offset: pendingOffset.current,
      animated: false,
    });
  }, [scrollKey, isLoading]);
  const restoreOffset = useCallback(() => {
    if (pendingOffset.current === undefined) return;
    listRef.current?.scrollToOffset({
      offset: pendingOffset.current,
      animated: false,
    });
    pendingOffset.current = undefined;
  }, []);
  const uniquePosts = useMemo(() => deduplicatePosts(posts), [posts]);
  const layout = useResponsiveLayout();
  const skeletonCardWidth = getResponsiveCardWidth(layout.contentWidth);
  const skeletonCardHeight = Math.round(skeletonCardWidth * 1.5);
  // Cards that fit on screen, plus one. The skeleton row clips overflow, so
  // more are never seen; the post row renders this many before measuring.
  const skeletonCount = Math.min(
    MAX_SKELETON_CARDS,
    Math.ceil(Math.max(1, layout.contentWidth) / Math.max(SKELETON_CARD_SPAN, skeletonCardWidth + 14)) + 1,
  );

  const handleMorePress = useCallback(() => {
    navigation.navigate('ScrollList', {
      title: title,
      filter: filter,
      providerValue: providerValue || posts[0]?.provider || fallbackProviderValue,
      isSearch: isSearch,
    });
  }, [
    navigation,
    title,
    filter,
    providerValue,
    posts,
    fallbackProviderValue,
    isSearch,
  ]);

  const handleItemPress = useCallback(
    (item: Post) => {
      setSelected('');
      navigation.navigate('Info', {
        link: item.link,
        provider: item.provider || providerValue || fallbackProviderValue,
        poster: item?.image,
      });
    },
    [navigation, providerValue, fallbackProviderValue],
  );

  const handlePreviewStart = useCallback(
    (item: Post, preview: ResolvedPostPreview) => {
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectClick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      const dismissOnRelease =
        !isTV &&
        useNavigationPreferencesStore.getState().holdPreviewOnlyWhileHolding;
      return useTitlePreviewStore.getState().showPreview({
        preview,
        dismissOnRelease,
        onOpenDetails: () => handleItemPress(item),
      });
    },
    [handleItemPress],
  );

  const handlePreviewRelease = useCallback((sessionId: number) => {
    const active = useTitlePreviewStore.getState().activePreview;
    if (active?.sessionId === sessionId && active.dismissOnRelease) {
      useTitlePreviewStore.getState().dismissPreview(sessionId);
    }
  }, []);

  const renderItem = useCallback(
    ({item}: {item: Post}) => (
      <SliderPosterItem
        item={item}
        contentWidth={layout.contentWidth}
        enableHoldPreview={holdPreviewEnabled}
        onPressItem={handleItemPress}
        onPreviewStart={handlePreviewStart}
        onPreviewRelease={handlePreviewRelease}
      />
    ),
    [
      handleItemPress,
      handlePreviewRelease,
      handlePreviewStart,
      holdPreviewEnabled,
      layout.contentWidth,
    ],
  );

  const keyExtractor = useCallback(
    (item: Post, index: number) =>
      JSON.stringify([
        item.provider || providerValue || fallbackProviderValue || '',
        item.link || index,
      ]),
    [providerValue, fallbackProviderValue],
  );

  return (
    <TVFocusGuide
      autoFocus={false}
      style={{gap: 14, marginTop: layout.sectionSpacing, overflow: 'visible'}}>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: layout.horizontalPadding,
        }}>
        <View
          style={{
            alignItems: 'center',
            flex: 1,
            flexDirection: 'row',
            gap: 10,
            marginRight: 12,
            minWidth: 0,
          }}>
          <View
            style={{
              backgroundColor: colors.primary,
              borderRadius: 999,
              height: 18,
              width: 3.5,
            }}
          />
          <AppText
            role="titleLargeEmphasized"
            style={{
              color: colors.onBackground,
              flex: 1,
              minWidth: 0,
            }}
            numberOfLines={1}>
            {title}
          </AppText>
        </View>
        {filter !== 'recent' && (
          <TVFocusable
            accessibilityRole="button"
            accessibilityLabel={`See all ${title}`}
            onPress={handleMorePress}
            borderRadius={999}
            focusScale={1.1}
            focusBorderColor={focusBorderColor}
            hitSlop={6}
            style={{
              alignItems: 'center',
              backgroundColor: colors.surfaceContainerHigh,
              borderRadius: 999,
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: colors.outlineVariant,
              flexShrink: 0,
              justifyContent: 'center',
              minHeight: 36,
              // The chevron glyph has ~6dp of empty space on its right, so
              // less right padding makes both sides look even.
              paddingLeft: 14,
              paddingRight: 8,
            }}>
            <View
              style={{
                alignItems: 'center',
                flexDirection: 'row',
                flexWrap: 'nowrap',
                height: 24,
                justifyContent: 'center',
              }}>
              <AppText
                role="labelLargeEmphasized"
                numberOfLines={1}
                style={{color: colors.primary, marginRight: 2}}>
                See all
              </AppText>
              <MaterialCommunityIcons
                name="chevron-right"
                color={colors.primary}
                size={18}
              />
            </View>
          </TVFocusable>
        )}
      </View>
      {deferPosts ? (
        // One static placeholder instead of mounting animated skeletons and
        // native text/image cells for every incoming row in the same commit.
        <View
          accessibilityLabel={title + ' loading'}
          style={{
            height: skeletonCardHeight + 57,
            marginHorizontal: layout.horizontalPadding,
            borderRadius: 18,
            backgroundColor: colors.surfaceContainerHigh,
          }}
        />
      ) : isLoading ? (
        <View className="flex flex-row gap-2 overflow-hidden">
          {Array.from({length: skeletonCount}).map((_, index) => (
            <View
              className="gap-2 flex mb-3 justify-center"
              style={{
                marginLeft: index === 0 ? layout.horizontalPadding : 0,
                marginRight: 12,
              }}
              key={index}>
              <SkeletonLoader
                height={skeletonCardHeight}
                width={skeletonCardWidth}
              />
              <SkeletonLoader
                height={14}
                width={Math.max(88, skeletonCardWidth - 14)}
              />
            </View>
          ))}
        </View>
      ) : (
        <FlatList
          scrollEnabled={!holdPreviewActive}
          key={isTV ? undefined : scrollKey}
          ref={listRef}
          onScrollBeginDrag={() => { restoreOffset(); beginUIInteraction(interactionKey + ":drag"); }}
          onScrollEndDrag={() => endUIInteraction(interactionKey + ":drag")}
          onMomentumScrollBegin={() => beginUIInteraction(interactionKey + ":momentum")}
          onMomentumScrollEnd={() => endUIInteraction(interactionKey + ":momentum")}
          onContentSizeChange={restoreOffset}
          onScroll={
            isTV || !scrollKey
              ? undefined
              : event => {
                  if (pendingOffset.current === undefined)
                    saveRowOffset(scrollKey, event.nativeEvent.contentOffset.x);
                }
          }
          scrollEventThrottle={100}
          showsHorizontalScrollIndicator={false}
          data={uniquePosts}
          extraData={isSelected}
          horizontal
          style={{overflow: 'visible'}}
          contentContainerStyle={{
            paddingVertical: 12,
            paddingHorizontal: layout.horizontalPadding,
            overflow: 'visible',
          }}
          ItemSeparatorComponent={SliderSeparator}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          initialNumToRender={skeletonCount}
          maxToRenderPerBatch={isTV ? 8 : 4}
          // Phones keep one screen of posters on each side to bound provider
          // rebinding work. TV keeps two for held D-pad navigation.
          windowSize={isTV ? 5 : 3}
          removeClippedSubviews={false}
          ListFooterComponent={
            !isLoading && error ? (
              <View className="flex flex-row w-96 justify-center h-10 items-center">
                <AppText
                  role="bodyMedium"
                  className="text-center text-m3-error">
                  {error}
                </AppText>
              </View>
            ) : !isLoading && posts.length === 0 ? (
              <View className="flex flex-row w-96 justify-center h-10 items-center">
                <AppText
                  role="bodyMedium"
                  className="text-center text-m3-on-surface-variant">
                  No content found
                </AppText>
              </View>
            ) : isTV && filter !== 'recent' && posts.length > 0 ? (
              <View
                style={{
                  marginLeft: 14,
                  marginRight: 20,
                  justifyContent: 'center',
                  paddingVertical: 6,
                }}>
                <TVFocusable
                  accessibilityRole="button"
                  accessibilityLabel={`See all ${title}`}
                  onPress={handleMorePress}
                  focusScale={1.05}
                  focusBorderColor={focusBorderColor}
                  borderRadius={18}
                  style={{
                    width: 124,
                    height: 186,
                    borderRadius: 18,
                    backgroundColor: colors.surfaceContainerHigh,
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 12,
                  }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: colors.surfaceContainerHighest,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: 10,
                    }}>
                    <MaterialCommunityIcons
                      name="arrow-right"
                      color={colors.primary}
                      size={26}
                    />
                  </View>
                  <AppText
                    role="labelLargeEmphasized"
                    numberOfLines={2}
                    style={{color: colors.primary, textAlign: 'center'}}>
                    See all
                  </AppText>
                </TVFocusable>
              </View>
            ) : null
          }
        />
      )}
    </TVFocusGuide>
  );
};

export default memo(Slider);
