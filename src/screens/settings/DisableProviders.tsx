import {useFocusEffect} from '@react-navigation/native';
import {View, ScrollView, BackHandler} from 'react-native';
import React, {useState, useCallback} from 'react';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import LiquidGlassTopBar, {getLiquidGlassHeaderHeight} from '../../components/ui/LiquidGlassTopBar';
import {extensionStorage, providersStorage} from '../../lib/storage';
import {SvgUri} from 'react-native-svg';
import AppText from '../../components/ui/Text';
import SettingsSwitchRow from '../../components/ui/SettingsSwitchRow';
import Surface from '../../components/ui/Surface';
import {useM3Colors} from '../../theme/M3PaletteContext';
import {TVFocusable, TVFocusGuide} from '../../components/tv';
import {isTV} from '../../lib/tv';

const DisableProviders = ({navigation}: any) => {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  const providersList = extensionStorage.getInstalledProviders();
  const [disabledProviders, setDisabledProviders] = useState<string[]>(
    providersStorage.getDisabledProviders(),
  );

  // Register only while this screen is focused. A hidden screen in a
  // mounted tab or stack must not swallow back presses.
  useFocusEffect(
    useCallback(() => {
      if (!isTV) {
        return;
      }
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (navigation?.canGoBack?.()) {
          navigation.goBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [navigation]),
  );

  const toggleProvider = (providerId: string) => {
    const newDisabled = providersStorage.toggleProvider(providerId);
    setDisabledProviders(newDisabled);
  };

  const enableAll = () => {
    providersStorage.enableAllProviders();
    setDisabledProviders([]);
  };

  return (
    <TVFocusGuide autoFocus={true} trapFocusRight={true} style={{flex: 1}}>
      <ScrollView
        focusable={false}
        accessible={false}
        className="h-full w-full bg-m3-background"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: 40,
          paddingTop: getLiquidGlassHeaderHeight(insets.top) + 10,
        }}>
        <View className="px-5">
          <AppText role="bodyLarge" className="mb-6 text-m3-on-surface-variant">
            Choose which built-in sources can appear in discovery results
          </AppText>

        <Surface level="low" className="overflow-hidden">
          {providersList.map((provider, index) => (
            <View
              key={provider.value}
              className="flex-row items-center"
              style={{
                borderBottomColor: colors.outlineVariant,
                borderBottomWidth: index !== providersList.length - 1 ? 1 : 0,
              }}>
              <View className="ml-4 flex-row items-center">
                <View
                  className="mr-1 h-11 w-11 items-center justify-center rounded-2xl"
                  style={{backgroundColor: colors.secondaryContainer}}>
                  <SvgUri width={24} height={24} uri={provider.icon} />
                </View>
              </View>
              <View className="flex-1">
                <SettingsSwitchRow
                  title={provider.display_name}
                  description={provider.type || 'Content provider'}
                  value={!disabledProviders.includes(provider.value)}
                  onValueChange={() => toggleProvider(provider.value)}
                  divider={false}
                />
              </View>
            </View>
          ))}
        </Surface>

        <AppText
          role="bodySmall"
          className="mt-4 text-center text-m3-on-surface-variant">
          Changes will apply to new searches
        </AppText>
      </View>
    </ScrollView>
    <LiquidGlassTopBar
      title="Disable Providers"
      subtitle="Control active discovery sources"
      hasTVPreferredFocus={isTV}
      onBack={navigation?.canGoBack?.() ? () => navigation.goBack() : undefined}
      rightAccessory={
        <TVFocusable
          onPress={enableAll}
          borderRadius={999}
          focusScale={1.05}
          accessibilityRole="button"
          accessibilityLabel="Enable all providers"
          style={{
            backgroundColor: colors.surfaceContainerHigh,
            borderColor: colors.outlineVariant,
            borderRadius: 999,
            borderWidth: 1,
            paddingHorizontal: 14,
            paddingVertical: 8,
          }}>
          <AppText
            role="labelLargeEmphasized"
            style={{color: colors.primary}}>
            Enable all
          </AppText>
        </TVFocusable>
      }
    />
  </TVFocusGuide>
  );
};

export default DisableProviders;
