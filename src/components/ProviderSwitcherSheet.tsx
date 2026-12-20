import React, {useCallback, useEffect} from 'react';
import {
  isProviderHomeCached,
  recordRecentProvider,
  scheduleBackgroundProviderPrefetch,
} from '../lib/services/providerPrefetchService';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {
  useBrowsingProvider,
  useVisibleInstalledProviders,
} from '../lib/hooks/useVisibleProviders';
import {useResponsiveLayout} from '../lib/layout/responsive';
import {providerOrderKey} from '../lib/providerOrder';
import {settingsStorage} from '../lib/storage';
import type {ProviderExtension} from '../lib/storage/extensionStorage';
import useContentStore from '../lib/zustand/contentStore';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import ProviderAdultBadge from './ProviderAdultBadge';
import ProviderIcon from './ProviderIcon';
import AppText from './ui/Text';

interface ProviderSwitcherSheetProps {
  visible: boolean;
  onClose: () => void;
  onSelectProvider?: (provider: ProviderExtension) => void;
  onManageExtensions?: () => void;
}

/**
 * Monochrome Apple TV-inspired mobile bottom sheet modeled after
 * vega-desktop-main's mobile ProviderSwitcher, allowing instant source
 * switching without a slide-out sidebar.
 */
const ProviderSwitcherSheet = ({
  visible,
  onClose,
  onSelectProvider,
  onManageExtensions,
}: ProviderSwitcherSheetProps) => {
  const colors = useM3Colors();
  const insets = useSafeAreaInsets();
  const layout = useResponsiveLayout();
  const activeProvider = useBrowsingProvider();
  const visibleProviders = useVisibleInstalledProviders();
  const setProvider = useContentStore(state => state.setProvider);
  const isLight = isLightHex(colors.background);

  useEffect(() => {
    if (!visible || visibleProviders.length <= 1) return;
    return scheduleBackgroundProviderPrefetch({
      activeProviderValue: activeProvider.value,
      providers: visibleProviders,
      delayMs: 250,
    });
  }, [activeProvider.value, visible, visibleProviders]);

  const selectedKey = providerOrderKey(activeProvider);

  const handleSelect = useCallback(
    (item: ProviderExtension) => {
      recordRecentProvider(item.value);
      if (settingsStorage.isHapticFeedbackEnabled()) {
        ReactNativeHapticFeedback.trigger('effectTick', {
          enableVibrateFallback: true,
          ignoreAndroidSystemSettings: false,
        });
      }
      if (onSelectProvider) {
        onSelectProvider(item);
      } else {
        setProvider(item);
        onClose();
      }
    },
    [onClose, onSelectProvider, setProvider],
  );

  const sheetSurface = isLight ? colors.surfaceContainerLowest : '#0A0A0C';
  const cardSurface = isLight ? colors.surfaceContainer : '#141416';
  const activeCardSurface = isLight ? colors.surfaceContainerHigh : '#222226';
  const borderHairline = isLight
    ? colors.outlineVariant
    : 'rgba(255, 255, 255, 0.10)';
  const activeBorder = isLight
    ? colors.outline
    : 'rgba(255, 255, 255, 0.24)';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.82)',
          flex: 1,
          justifyContent: 'flex-end',
        }}>
        <Pressable
          accessibilityLabel="Close sources list backdrop"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />

        <View
          style={{
            alignSelf: 'center',
            backgroundColor: sheetSurface,
            borderColor: borderHairline,
            borderCurve: 'continuous',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            borderTopWidth: 1,
            borderLeftWidth: layout.isTablet ? 1 : 0,
            borderRightWidth: layout.isTablet ? 1 : 0,
            maxHeight: Math.round(layout.height * 0.82),
            maxWidth: layout.isTablet ? 520 : '100%',
            paddingBottom: Math.max(20, insets.bottom + 12),
            paddingHorizontal: 16,
            paddingTop: 12,
            width: '100%',
            shadowColor: '#000000',
            shadowOffset: {width: 0, height: -10},
            shadowOpacity: 0.55,
            shadowRadius: 28,
            elevation: 24,
          }}>
          {/* Sheet handle */}
          <View
            style={{
              alignSelf: 'center',
              backgroundColor: isLight
                ? 'rgba(0, 0, 0, 0.16)'
                : 'rgba(255, 255, 255, 0.20)',
              borderRadius: 999,
              height: 4,
              marginBottom: 14,
              width: 36,
            }}
          />

          {/* Sheet Header */}
          <View
            style={{
              alignItems: 'center',
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: 14,
            }}>
            <View style={{flex: 1, paddingRight: 12}}>
              <AppText
                role="titleLargeEmphasized"
                style={{color: colors.onSurface, letterSpacing: -0.3}}>
                Streaming Sources
              </AppText>
              <AppText
                role="bodySmall"
                style={{color: colors.onSurfaceVariant, marginTop: 2}}>
                {`${visibleProviders.length} active source${visibleProviders.length === 1 ? '' : 's'}`}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sources list"
              onPress={onClose}>
              {({pressed}) => (
                <View
                  style={{
                    alignItems: 'center',
                    backgroundColor: pressed ? activeCardSurface : cardSurface,
                    borderColor: borderHairline,
                    borderCurve: 'continuous',
                    borderRadius: 22,
                    borderWidth: 1,
                    height: 44,
                    justifyContent: 'center',
                    width: 44,
                  }}>
                  <MaterialCommunityIcons
                    name="close"
                    size={20}
                    color={colors.onSurface}
                  />
                </View>
              )}
            </Pressable>
          </View>

          {/* Scrollable Provider Cards */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{maxHeight: Math.round(layout.height * 0.52)}}
            contentContainerStyle={{gap: 8, paddingBottom: 4}}>
            {visibleProviders.map(item => {
              const isActive = providerOrderKey(item) === selectedKey;
              return (
                <Pressable
                  key={`${item.source?.author || 'local'}:${item.value}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch source to ${item.display_name}`}
                  accessibilityState={{selected: isActive}}
                  onPress={() => handleSelect(item)}>
                  {({pressed}) => (
                    <View
                      style={{
                        alignItems: 'center',
                        backgroundColor: isActive
                          ? activeCardSurface
                          : pressed
                            ? activeCardSurface
                            : cardSurface,
                        borderColor: isActive ? activeBorder : borderHairline,
                        borderCurve: 'continuous',
                        borderRadius: 14,
                        borderWidth: 1,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        minHeight: 60,
                        paddingHorizontal: 14,
                        paddingVertical: 10,
                      }}>
                      <View
                        style={{
                          alignItems: 'center',
                          flex: 1,
                          flexDirection: 'row',
                          gap: 12,
                          minWidth: 0,
                        }}>
                        <ProviderIcon
                          uri={item.icon}
                          name={item.display_name}
                          size={30}
                          background={colors.surfaceContainerHighest}
                          color={
                            isActive ? colors.primary : colors.onSurfaceVariant
                          }
                        />
                        <View style={{flex: 1, minWidth: 0}}>
                          <View
                            style={{
                              alignItems: 'center',
                              flexDirection: 'row',
                              gap: 6,
                            }}>
                            <AppText
                              role="bodyLarge"
                              numberOfLines={1}
                              style={{
                                color: colors.onSurface,
                                flexShrink: 1,
                                fontWeight: isActive ? '700' : '600',
                                letterSpacing: -0.1,
                              }}>
                              {item.display_name}
                            </AppText>
                            {item.adult === true && <ProviderAdultBadge />}
                          </View>
                          {item.source?.author ? (
                            <AppText
                              role="labelSmall"
                              numberOfLines={1}
                              style={{
                                color: colors.onSurfaceVariant,
                                marginTop: 1,
                              }}>
                              {`by ${item.source.author}`}
                            </AppText>
                          ) : null}
                        </View>
                      </View>

                      {isActive ? (
                        <View
                          style={{
                            alignItems: 'center',
                            backgroundColor: isLight ? '#111113' : '#000000',
                            borderColor: activeBorder,
                            borderCurve: 'continuous',
                            borderRadius: 999,
                            borderWidth: 1,
                            flexDirection: 'row',
                            gap: 4,
                            marginLeft: 10,
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                          }}>
                          <MaterialCommunityIcons
                            name="check"
                            size={13}
                            color="#FFFFFF"
                          />
                          <AppText
                            role="labelSmallEmphasized"
                            style={{color: '#FFFFFF', fontSize: 11}}>
                            Active
                          </AppText>
                        </View>
                      ) : (
                        <View
                          style={{
                            alignItems: 'center',
                            borderColor: isLight
                              ? 'rgba(0, 0, 0, 0.24)'
                              : 'rgba(255, 255, 255, 0.24)',
                            borderRadius: 9,
                            borderWidth: 1.5,
                            height: 18,
                            justifyContent: 'center',
                            marginLeft: 10,
                            width: 18,
                          }}>
                          {isProviderHomeCached(item) ? (
                            <View
                              accessibilityLabel="Ready for instant switch"
                              style={{
                                backgroundColor: isLight
                                  ? 'rgba(0, 0, 0, 0.55)'
                                  : 'rgba(255, 255, 255, 0.72)',
                                borderRadius: 3.5,
                                height: 7,
                                width: 7,
                              }}
                            />
                          ) : null}
                        </View>
                      )}
                    </View>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Sheet Footer */}
          {onManageExtensions ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Manage Sources and Extensions"
              onPress={onManageExtensions}>
              {({pressed}) => (
                <View
                  style={{
                    alignItems: 'center',
                    backgroundColor: pressed ? activeCardSurface : cardSurface,
                    borderColor: borderHairline,
                    borderCurve: 'continuous',
                    borderRadius: 14,
                    borderWidth: 1,
                    flexDirection: 'row',
                    gap: 8,
                    justifyContent: 'center',
                    marginTop: 14,
                    minHeight: 48,
                    paddingHorizontal: 16,
                  }}>
                  <MaterialCommunityIcons
                    name="puzzle-outline"
                    size={18}
                    color={colors.onSurface}
                  />
                  <AppText
                    role="labelLargeEmphasized"
                    style={{color: colors.onSurface}}>
                    Manage Sources & Extensions
                  </AppText>
                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={17}
                    color={colors.onSurfaceVariant}
                  />
                </View>
              )}
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

export default ProviderSwitcherSheet;
