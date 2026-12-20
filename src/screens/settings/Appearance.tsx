import {SettingsSearchScrollView} from '../../components/ui/SettingsSearchTarget';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useState} from 'react';
import {BackHandler} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LiquidGlassTopBar, {getLiquidGlassHeaderHeight} from '../../components/ui/LiquidGlassTopBar';
import type {SettingsStackParamList} from '../../App';
import AppearancePreference from './components/AppearancePreference';
import {useFloatingTabBarInset} from '../../components/navigation/FloatingTabBarInsetContext';
import SettingsChoiceDialog from '../../components/ui/SettingsChoiceDialog';
import SettingsRow from '../../components/ui/SettingsRow';
import SettingsSection from '../../components/ui/SettingsSection';
import SettingsSwitchRow from '../../components/ui/SettingsSwitchRow';
import {useSettingsTopBlur} from '../../components/ui/SettingsTopBlur';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {useThemeBackdrop} from '../../theme/ThemeBackdropContext';
import {TVFocusGuide} from '../../components/tv';
import NavigationTabsModal from '../../components/settings/NavigationTabsModal';
import {formatNavigationTabsSummary} from '../../lib/navigation/navigationTabs';

import {isTV} from '../../lib/tv';
import useFeedStore from '../../lib/zustand/feedStore';
import useNavigationPreferencesStore from '../../lib/zustand/navigationPreferencesStore';

type Props = NativeStackScreenProps<SettingsStackParamList, 'Appearance'>;

const bottomBarStyles = [
  {value: 'material', label: 'Standard', description: 'Classic docked bottom navigation bar'},
  {value: 'glass', label: 'Liquid Glass', description: 'Floating frosted navigation bar'},
] as const;

const glassSettingsSearchFallback = {
  'Hide glass bar on subpages': 'Bottom bar style',
};

const Appearance = ({navigation}: Props) => {
  const colors = useM3Colors();
  const insets = useSafeAreaInsets();
  const ThemeBackdrop = useThemeBackdrop();
  const floatingTabBarInset = useFloatingTabBarInset();
  const {onScroll: handleTopBlurScroll} = useSettingsTopBlur();
  const [showBottomBarStyles, setShowBottomBarStyles] = useState(false);
  const [showNavigationTabs, setShowNavigationTabs] = useState(false);
  const showTabBarLabels = useNavigationPreferencesStore(
    state => state.showTabBarLabels,
  );
  const setShowTabBarLabels = useNavigationPreferencesStore(
    state => state.setShowTabBarLabels,
  );
  const showHamburgerMenu = useNavigationPreferencesStore(
    state => state.showHamburgerMenu,
  );
  const setShowHamburgerMenu = useNavigationPreferencesStore(
    state => state.setShowHamburgerMenu,
  );
  const glassTabBar = useNavigationPreferencesStore(state => state.glassTabBar);
  const setGlassTabBar = useNavigationPreferencesStore(state => state.setGlassTabBar);
  const hideGlassTabBarInSubpages = useNavigationPreferencesStore(
    state => state.hideGlassTabBarInSubpages,
  );
  const setHideGlassTabBarInSubpages = useNavigationPreferencesStore(
    state => state.setHideGlassTabBarInSubpages,
  );
  const navigationTabOrder = useNavigationPreferencesStore(
    state => state.navigationTabOrder,
  );
  const hiddenNavigationTabs = useNavigationPreferencesStore(
    state => state.hiddenNavigationTabs,
  );
  const showContinueWatching = useNavigationPreferencesStore(state => state.showContinueWatching);
  const setShowContinueWatching = useNavigationPreferencesStore(state => state.setShowContinueWatching);
  const showFeedHero = useFeedStore(state => state.showHero);
  const setShowFeedHero = useFeedStore(state => state.setShowHero);
  const showFeedSearch = useFeedStore(state => state.showSearch);
  const setShowFeedSearch = useFeedStore(state => state.setShowSearch);

  // Register only while this screen is focused. A hidden screen in a
  // mounted tab or stack must not swallow back presses.
  useFocusEffect(
    useCallback(() => {
      if (!isTV) {
        return;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        navigation.goBack();
        return true;
      });
      return () => sub.remove();
    }, [navigation]),
  );

  return (
    <TVFocusGuide
      autoFocus={true}
      trapFocusRight={true}
      style={{flex: 1, backgroundColor: colors.background}}>
      <ThemeBackdrop />
      <SettingsSearchScrollView
        focusable={false}
        accessible={false}
        searchFallback={glassTabBar ? undefined : glassSettingsSearchFallback}
        style={{backgroundColor: 'transparent'}}
        onScroll={handleTopBlurScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: getLiquidGlassHeaderHeight(insets.top) + 8,
          paddingBottom: 40 + floatingTabBarInset,
        }}
        showsVerticalScrollIndicator={false}>
        <AppearancePreference />
        <SettingsSection title="Navigation">
          {!isTV && (
            <SettingsRow
              title="Bottom bar style"
              description={glassTabBar ? 'Liquid Glass' : 'Standard'}
              onPress={() => setShowBottomBarStyles(true)}
            />
          )}
          {!isTV && glassTabBar && (
            <SettingsSwitchRow
              title="Hide glass bar on subpages"
              description="Hide the floating Glass bar on detail and settings pages"
              value={hideGlassTabBarInSubpages}
              onValueChange={setHideGlassTabBarInSubpages}
            />
          )}
          <SettingsSwitchRow
            title="Tab bar labels"
            description="Show destination names below navigation icons"
            value={showTabBarLabels}
            onValueChange={setShowTabBarLabels}
          />
          <SettingsRow
            title="Navigation tabs"
            description={formatNavigationTabsSummary(
              navigationTabOrder,
              hiddenNavigationTabs,
            )}
            onPress={() => setShowNavigationTabs(true)}
            divider={false}
          />
        </SettingsSection>
        <SettingsSection title="Home">
          <SettingsSwitchRow
            title="Hamburger menu"
            description="Show the provider menu button on Home"
            value={showHamburgerMenu}
            onValueChange={setShowHamburgerMenu}
          />
          <SettingsSwitchRow
            title="Continue watching"
            description="Show the Continue watching row on Home. Playback positions are still saved."
            value={showContinueWatching}
            onValueChange={setShowContinueWatching}
            divider={false}
          />
        </SettingsSection>
        <SettingsSection title="Feed">
          <SettingsSwitchRow
            title="Show hero"
            description="Show a featured hero banner on Feed using metadata API"
            value={showFeedHero}
            onValueChange={setShowFeedHero}
          />
          <SettingsSwitchRow
            title="Show search"
            description="Show a TMDB search bar on Feed"
            value={showFeedSearch}
            onValueChange={setShowFeedSearch}
            divider={false}
          />
        </SettingsSection>
      </SettingsSearchScrollView>
      <LiquidGlassTopBar
        title="Appearance"
        subtitle="Theme accent, backdrop & Liquid Glass"
        hasTVPreferredFocus={isTV}
        onBack={navigation.goBack}
      />
      {showBottomBarStyles && (
        <SettingsChoiceDialog
          title="Bottom bar style"
          choices={bottomBarStyles}
          selected={glassTabBar ? 'glass' : 'material'}
          onSelect={style => {
            setGlassTabBar(style === 'glass');
            setShowBottomBarStyles(false);
          }}
          onDismiss={() => setShowBottomBarStyles(false)}
        />
      )}
      {showNavigationTabs && (
        <NavigationTabsModal
          visible
          onClose={() => setShowNavigationTabs(false)}
        />
      )}
    </TVFocusGuide>
  );
};

export default Appearance;
