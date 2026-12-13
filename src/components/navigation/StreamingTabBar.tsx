import type {BottomTabBarProps} from '@react-navigation/bottom-tabs';
import React, {useState} from 'react';
import {
  Platform,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  View,
  findNodeHandle,
} from 'react-native';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {settingsStorage} from '../../lib/storage';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';
import {useTabVisibilityStore} from '../../lib/zustand/tabVisibilityStore';
import {useM3Colors} from '../../theme/M3PaletteContext';
import AppText from '../ui/Text';
import {AnimatedTabIcon, type AnimatedTabIconName} from './AnimatedTabIcon';
import {isTabRouteOnSubpage, TAB_ROOT_SCREENS} from './FloatingTabBarInsetContext';
import {GlassTabBar, type GlassTabItem} from './GlassTabBar';
import {isTV} from '../../lib/tv/constants';
import {useTVFocusBorderColor} from '../../lib/tv/useTVFocusBorderColor';
import {isLightHex} from '../../theme/seeds';

type OptionalBlurViewType = React.ComponentType<{
  blurMethod?: string;
  intensity?: number;
  style?: any;
  tint?: 'dark' | 'light' | 'default';
}>;

let RailBlurView: OptionalBlurViewType | null = null;
if (!isTV) {
  try {
    const blurModule = require('expo-blur');
    RailBlurView = blurModule?.BlurView ?? blurModule?.default ?? null;
  } catch {
    RailBlurView = null;
  }
}

const TAB_ICONS: Record<string, AnimatedTabIconName> = {
  HomeStack: 'home',
  SearchStack: 'search',
  WatchListStack: 'watchlist',
  DownloadsStack: 'download',
  SettingsStack: 'settings',
};

interface TabButtonProps {
  routeKey: string;
  routeName: string;
  isFocused: boolean;
  isFirst: boolean;
  isLast: boolean;
  label: string;
  icon: AnimatedTabIconName;
  accessibilityLabel?: string;
  isNavigationRail: boolean;
  showLabels: boolean;
  colors: any;
  onPress: () => void;
  onLongPress: () => void;
}

import {TVFocusable} from '../tv';

import useTVNavigationStore, {
  selectRailFocusHandle,
} from '../../lib/zustand/tvNavigationStore';

const useRailFocusHandle = isTV
  ? () => useTVNavigationStore(selectRailFocusHandle)
  : () => null;

const StreamingTabButton = ({
  routeKey,
  isFocused,
  isFirst,
  isLast,
  label,
  icon,
  accessibilityLabel,
  isNavigationRail,
  showLabels,
  colors,
  onPress,
  onLongPress,
}: TabButtonProps) => {
  const focusBorderColor = useTVFocusBorderColor();
  const railFocusHandle = useRailFocusHandle();
  const tabRef = React.useRef<View>(null);
  const [tabHandle, setTabHandle] = useState<number | null>(null);

  if (isTV) {
    return (
      <TVFocusable
        ref={tabRef}
        registerScreenFocus={false}
        onLayout={() => {
          if (tabRef.current) {
            setTabHandle(findNodeHandle(tabRef.current));
          }
        }}
        nextFocusLeft={tabHandle}
        nextFocusRight={railFocusHandle ?? undefined}
        nextFocusUp={isFirst ? tabHandle : undefined}
        nextFocusDown={isLast ? tabHandle : undefined}
        key={routeKey}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel || label}
        onPress={onPress}
        onLongPress={onLongPress}
        focusScale={1.08}
        showFocusBorder={false}
        style={{
          alignItems: 'center',
          height: showLabels ? 76 : 58,
          justifyContent: 'center',
          minWidth: 48,
          width: 88,
          marginVertical: 4,
        }}>
        {({focused}) => (
          <>
            <View
              pointerEvents="none"
              style={{
                alignItems: 'center',
                backgroundColor: focused
                  ? '#FFFFFF'
                  : isFocused
                    ? 'rgba(255, 255, 255, 0.16)'
                    : 'transparent',
                borderColor: focused
                  ? focusBorderColor
                  : isFocused
                    ? 'rgba(255, 255, 255, 0.28)'
                    : 'transparent',
                borderWidth: focused ? 2 : isFocused ? StyleSheet.hairlineWidth : 0,
                borderRadius: 18,
                height: 36,
                justifyContent: 'center',
                overflow: 'hidden',
                width: 62,
              }}>
              <AnimatedTabIcon
                name={icon}
                active={isFocused || focused}
                color={
                  focused
                    ? '#000000'
                    : isFocused
                      ? '#FFFFFF'
                      : colors.onSurfaceVariant
                }
                size={24}
              />
            </View>
            {showLabels ? (
              <AppText
                role={
                  isFocused || focused ? 'labelMediumEmphasized' : 'labelMedium'
                }
                numberOfLines={1}
                style={{
                  color:
                    isFocused || focused
                      ? colors.onSurface
                      : colors.onSurfaceVariant,
                  fontSize: 12.5,
                  lineHeight: 16,
                  marginTop: 5,
                  textAlign: 'center',
                  fontWeight: focused ? '700' : isFocused ? '600' : '400',
                }}>
                {label}
              </AppText>
            ) : null}
          </>
        )}
      </TVFocusable>
    );
  }

  return (
    <TouchableOpacity
      key={routeKey}
      accessibilityRole="button"
      accessibilityState={isFocused ? {selected: true} : {}}
      accessibilityLabel={accessibilityLabel || label}
      activeOpacity={0.85}
      onLongPress={onLongPress}
      onPress={onPress}
      style={{
        alignItems: 'center',
        flex: isNavigationRail ? undefined : 1,
        height: isNavigationRail
          ? showLabels
            ? 72
            : 56
          : showLabels
            ? 58
            : 44,
        justifyContent: 'center',
        minWidth: 48,
        width: isNavigationRail ? 88 : undefined,
      }}>
      <View
        pointerEvents="none"
        style={{
          alignItems: 'center',
          backgroundColor: isFocused ? 'rgba(255, 255, 255, 0.10)' : 'transparent',
          borderRadius: 16,
          height: 32,
          justifyContent: 'center',
          overflow: 'hidden',
          width: 44,
        }}>
        <AnimatedTabIcon
          name={icon}
          active={isFocused}
          color={
            isFocused ? colors.onSurface : colors.onSurfaceVariant
          }
          size={22}
        />
      </View>
      {showLabels ? (
        <AppText
          role={isFocused ? 'labelMediumEmphasized' : 'labelMedium'}
          numberOfLines={1}
          style={{
            color: isFocused ? colors.onSurface : colors.onSurfaceVariant,
            marginTop: 4,
            textAlign: 'center',
            fontWeight: isFocused ? '600' : '400',
          }}>
          {label}
        </AppText>
      ) : null}
    </TouchableOpacity>
  );
};

const getTabLabel = (
  descriptors: BottomTabBarProps['descriptors'],
  routeKey: string,
  routeName: string,
) => {
  const descriptor = descriptors[routeKey];
  return typeof descriptor?.options.tabBarLabel === 'string'
    ? descriptor.options.tabBarLabel
    : typeof descriptor?.options.title === 'string'
      ? descriptor.options.title
      : routeName;
};

const StreamingTabBar = ({
  state,
  descriptors,
  navigation,
  blurTarget,
}: BottomTabBarProps & {blurTarget?: View}) => {
  const colors = useM3Colors();
  const insets = useSafeAreaInsets();
  const {width: windowWidth} = useWindowDimensions();
  // Only Android TV keeps a left navigation rail; phones and tablets use the bottom navbar.
  const isNavigationRail = isTV;
  const glassEnabled = useNavigationPreferencesStore(
    state => state.glassTabBar,
  );
  const hideGlassTabBarInSubpages = useNavigationPreferencesStore(
    state => state.hideGlassTabBarInSubpages,
  );
  const showLabels = useNavigationPreferencesStore(
    state => state.showTabBarLabels,
  );
  const glass = glassEnabled && !isNavigationRail;
  const bottomBarPadding = Math.max(insets.bottom, 8);
  const activeTabKey = state.routes[state.index]?.key ?? null;
  const activeSubpage = useTabVisibilityStore(s => activeTabKey ? s.subpages[activeTabKey] : undefined);
  const stateRef = React.useRef(state);
  const navigationRef = React.useRef(navigation);

  React.useLayoutEffect(() => {
    stateRef.current = state;
    navigationRef.current = navigation;
  }, [navigation, state]);

  React.useLayoutEffect(() => {
    if (isTV) useTVNavigationStore.getState().setActiveTabKey(activeTabKey);
  }, [activeTabKey]);

  const activateTab = React.useCallback(
    (index: number, options?: {skipHaptic?: boolean}) => {
      const currentState = stateRef.current;
      const currentNavigation = navigationRef.current;
      const route = currentState.routes[index];
      if (!route) return false;

      const event = currentNavigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (event.defaultPrevented) return false;

      if (index !== currentState.index) {
        if (!options?.skipHaptic && settingsStorage.isHapticFeedbackEnabled()) {
          ReactNativeHapticFeedback.trigger('effectClick', {
            enableVibrateFallback: true,
            ignoreAndroidSystemSettings: false,
          });
        }
        if ((isTV || route.name === 'SettingsStack') && TAB_ROOT_SCREENS[route.name]) {
          currentNavigation.navigate(route.name, {
            screen: TAB_ROOT_SCREENS[route.name],
          });
        } else {
          currentNavigation.navigate(route.name, route.params);
        }
      } else if (isTV || (route.name === 'SettingsStack' && isTabRouteOnSubpage(route))) {
        const rootScreen = TAB_ROOT_SCREENS[route.name];
        if (rootScreen) {
          currentNavigation.navigate(route.name, {
            screen: rootScreen,
          });
        }
      }
      return true;
    },
    [],
  );

  const glassItems: GlassTabItem[] = React.useMemo(
    () =>
      state.routes.map(route => {
        const descriptor = descriptors[route.key];
        return {
          key: route.key,
          label: getTabLabel(descriptors, route.key, route.name),
          icon: TAB_ICONS[route.name] ?? 'home',
          accessibilityLabel: descriptor?.options.tabBarAccessibilityLabel,
        };
      }),
    [descriptors, state.routes],
  );

  if (glass) {
    const activeRoute = state.routes[state.index];
    const hiddenOnSubpage =
      hideGlassTabBarInSubpages && (activeSubpage ?? isTabRouteOnSubpage(activeRoute));
    const hideOnKeyboard = Boolean(
      activeRoute
        ? descriptors[activeRoute.key]?.options.tabBarHideOnKeyboard
        : false,
    );

    return (
      <GlassTabBar
        blurTarget={blurTarget}
        items={glassItems}
        selectedIndex={state.index}
        showLabels={showLabels}
        hideOnKeyboard={hideOnKeyboard}
        hidden={hiddenOnSubpage}
        onSelect={activateTab}
      />
    );
  }

  const tabs = state.routes.map((route, index) => {
    const descriptor = descriptors[route.key];
    return (
      <StreamingTabButton
        key={route.key}
        routeKey={route.key}
        routeName={route.name}
        isFocused={state.index === index}
        isFirst={index === 0}
        isLast={index === state.routes.length - 1}
        label={getTabLabel(descriptors, route.key, route.name)}
        icon={TAB_ICONS[route.name] ?? 'home'}
        accessibilityLabel={descriptor.options.tabBarAccessibilityLabel}
        isNavigationRail={isNavigationRail}
        showLabels={showLabels}
        colors={colors}
        onPress={() => activateTab(index)}
        onLongPress={() =>
          navigation.emit({type: 'tabLongPress', target: route.key})
        }
      />
    );
  });

  const isGlassRail = false;
  const isLightSurface = isLightHex((colors as {background?: string}).background ?? '#000000');

  if (isGlassRail) {
    return (
      <View
        style={{
          backgroundColor: 'transparent',
          height: '100%',
          justifyContent: 'center',
          paddingLeft: Math.max(insets.left, 8) + 8,
          paddingRight: 4,
          paddingVertical: Math.max(insets.top, 12),
        }}>
        <View
          style={{
            backgroundColor: isLightSurface
              ? 'rgba(248, 250, 255, 0.80)'
              : 'rgba(18, 18, 20, 0.84)',
            borderColor: isLightSurface
              ? 'rgba(15, 23, 42, 0.10)'
              : 'rgba(255, 255, 255, 0.16)',
            borderRadius: 28,
            borderWidth: 1,
            flex: 1,
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            paddingHorizontal: 6,
            paddingVertical: 14,
            shadowColor: '#000',
            shadowOffset: {width: 0, height: 10},
            shadowOpacity: isLightSurface ? 0.10 : 0.38,
            shadowRadius: 18,
            elevation: 10,
            width: 84,
          }}>
          {RailBlurView ? (
            <RailBlurView
              tint={isLightSurface ? 'light' : 'dark'}
              intensity={68}
              blurMethod={
                Platform.OS === 'android' ? 'dimezisBlurViewSdk31Plus' : undefined
              }
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 14,
              right: 14,
              height: StyleSheet.hairlineWidth,
              backgroundColor: isLightSurface
                ? 'rgba(255, 255, 255, 0.8)'
                : 'rgba(255, 255, 255, 0.25)',
            }}
          />
          {tabs}
        </View>
      </View>
    );
  }

  return (
    <View
      style={{
        backgroundColor: isNavigationRail ? '#09090B' : colors.surfaceContainerHigh,
        borderRightColor: isNavigationRail ? 'rgba(255, 255, 255, 0.10)' : undefined,
        borderRightWidth: isNavigationRail ? StyleSheet.hairlineWidth : 0,
        borderTopColor: !isNavigationRail ? (colors.outlineVariant ?? 'rgba(255, 255, 255, 0.10)') : undefined,
        borderTopWidth: !isNavigationRail ? StyleSheet.hairlineWidth : 0,
        height: isNavigationRail ? '100%' : undefined,
        paddingBottom: isNavigationRail
          ? isTV
            ? Math.max(insets.bottom, 28)
            : Math.max(insets.bottom, 12)
          : bottomBarPadding,
        paddingLeft: isNavigationRail ? insets.left : 4,
        paddingRight: 4,
        paddingTop: isNavigationRail
          ? isTV
            ? Math.max(insets.top, 28)
            : Math.max(insets.top, 16)
          : 6,
        width: isNavigationRail ? 96 + insets.left : undefined,
      }}>
      <View
        style={{
          alignItems: isNavigationRail ? 'center' : undefined,
          alignSelf: !isNavigationRail && windowWidth >= 600 ? 'center' : undefined,
          flex: isNavigationRail ? 1 : undefined,
          flexDirection: isNavigationRail ? 'column' : 'row',
          gap: isTV ? 12 : isNavigationRail ? 8 : undefined,
          height: isNavigationRail ? undefined : showLabels ? 58 : 44,
          maxWidth: !isNavigationRail && windowWidth >= 600 ? 540 : undefined,
          width: !isNavigationRail ? '100%' : undefined,
        }}>
        {tabs}
      </View>
    </View>
  );
};

export default StreamingTabBar;
