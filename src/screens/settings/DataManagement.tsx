import React, {useCallback, useState} from 'react';
import {BackHandler, DevSettings} from 'react-native';
import {Toast} from '../../platform/feedback';
import {useFocusEffect} from '@react-navigation/native';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import * as Updates from 'expo-updates';
import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import type {SettingsStackParamList} from '../../App';
import BackupExportDialog from '../../components/BackupExportDialog';
import {TVFocusGuide} from '../../components/tv';
import LiquidGlassTopBar from '../../components/ui/LiquidGlassTopBar';
import SettingsPage from '../../components/ui/SettingsPage';
import SettingsRow from '../../components/ui/SettingsRow';
import SettingsSection from '../../components/ui/SettingsSection';
import SettingsSwitchRow from '../../components/ui/SettingsSwitchRow';
import {
  exportBackup,
  getBackupSectionLabels,
  pickBackup,
  restoreBackup,
  type BackupSelection,
} from '../../lib/backup';
import {clearAppCache} from '../../lib/clearAppCache';
import {clearWebViewData} from '../../lib/clearWebViewData';
import {
  clearAllMMKVStorage,
  settingsStorage,
} from '../../lib/storage';
import {clearMappings} from '../../lib/tracking/mappings';
import {clearTrackingStorage} from '../../lib/tracking/storage';
import {
  clearSyncedWatchProgress,
  syncFromSharedFolder,
} from '../../lib/sync/syncService';
import {isTV} from '../../lib/tv';
import {showAppDialog} from '../../lib/zustand/appDialogStore';

type Props = NativeStackScreenProps<SettingsStackParamList, 'DataManagement'>;

export default function DataManagement({navigation}: Props) {
  const [backupOptionsVisible, setBackupOptionsVisible] = useState(false);
  const [syncEnabled, setSyncEnabled] = useState(() => settingsStorage.isSyncEnabled());

  useFocusEffect(
    useCallback(() => {
      if (!isTV) return;
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        if (navigation.canGoBack()) {
          navigation.goBack();
          return true;
        }
        return false;
      });
      return () => sub.remove();
    }, [navigation]),
  );

  const handleSyncToggle = useCallback((next: boolean) => {
    settingsStorage.setSyncEnabled(next);
    setSyncEnabled(next);
    if (next) {
      syncFromSharedFolder().catch(error =>
        console.warn('[VegaSync] Sync on toggle failed:', error),
      );
    }
  }, []);

  const confirmClearWatchProgress = useCallback(() => {
    showAppDialog({
      title: 'Clear watch progress?',
      message:
        'This clears saved episode and video playback positions on this device and, when sync is on, on other devices running the latest version. Watchlist, downloads, providers, and Continue watching will not be cleared.',
      actions: [
        {label: 'Cancel'},
        {
          label: 'Clear',
          variant: 'destructive',
          onPress: () => {
            clearSyncedWatchProgress();
            Toast.show('Watch progress cleared', Toast.SHORT);
          },
        },
      ],
    });
  }, []);

  const clearCacheHandler = useCallback(async () => {
    if (settingsStorage.isHapticFeedbackEnabled()) {
      ReactNativeHapticFeedback.trigger('virtualKey', {
        enableVibrateFallback: true,
        ignoreAndroidSystemSettings: false,
      });
    }
    await clearAppCache();
    Toast.show('App cache cleared', Toast.SHORT);
  }, []);

  const confirmClearWebViewData = useCallback(() => {
    showAppDialog({
      title: 'Clear WebView data?',
      message:
        'This clears cached pages, cookies, and site storage from the built-in WebView. You may need to re-verify or sign in to some providers again.',
      actions: [
        {label: 'Cancel'},
        {
          label: 'Clear',
          variant: 'destructive',
          onPress: async () => {
            try {
              await clearWebViewData();
              Toast.show('WebView data cleared', Toast.SHORT);
            } catch (error) {
              console.error('Failed to clear WebView data:', error);
              Toast.show(
                'Failed to clear WebView data',
                Toast.SHORT,
              );
            }
          },
        },
      ],
    });
  }, []);

  const reloadApp = useCallback(async (reason: string) => {
    if (Updates.isEnabled) {
      await Updates.reloadAsync();
      return;
    }
    DevSettings.reload(reason);
  }, []);

  const eraseAllLocalData = useCallback(async () => {
    // The database filename depends on the digest stored in MMKV.
    clearMappings();
    clearAllMMKVStorage();
    clearTrackingStorage();
    await reloadApp('All MMKV storage erased');
  }, [reloadApp]);

  const confirmEraseAllLocalData = useCallback(() => {
    showAppDialog({
      title: 'Erase all local data?',
      message:
        'This permanently erases every CineWave MMKV store, including settings, installed provider data, Library, Continue watching, download records, and cached state. This cannot be undone. Downloaded media files on disk are not deleted.',
      variant: 'error',
      actions: [
        {label: 'Cancel'},
        {
          label: 'Erase everything',
          variant: 'destructive',
          onPress: eraseAllLocalData,
        },
      ],
    });
  }, [eraseAllLocalData]);

  const exportBackupHandler = useCallback(async (selection: BackupSelection) => {
    setBackupOptionsVisible(false);
    try {
      if (await exportBackup(selection)) {
        Toast.show('Backup saved', Toast.SHORT);
      }
    } catch (error) {
      console.error('Failed to export backup:', error);
      Toast.show('Failed to save backup', Toast.SHORT);
    }
  }, []);

  const importBackupHandler = useCallback(async () => {
    try {
      const backup = await pickBackup();
      if (!backup) {
        return;
      }
      showAppDialog({
        title: 'Restore backup?',
        message:
          `This restores ${getBackupSectionLabels(backup).join(', ')}. Sections absent from the backup stay unchanged. CineWave will restart after restoring.`,
        actions: [
          {label: 'Cancel'},
          {
            label: 'Restore',
            variant: 'primary',
            onPress: async () => {
              restoreBackup(backup);
              await reloadApp('Backup restored');
            },
          },
        ],
      });
    } catch (error) {
      showAppDialog({
        title: 'Could not restore backup',
        message:
          error instanceof Error ? error.message : 'Failed to read the file',
        variant: 'error',
        actions: [{label: 'OK'}],
      });
    }
  }, [reloadApp]);

  return (
    <TVFocusGuide
      autoFocus={true}
      trapFocusRight={true}
      trapFocusDown={true}
      style={{flex: 1}}>
      <SettingsPage
        header={
          <LiquidGlassTopBar
            title="Data management"
            subtitle="Backups, cache, watch progress, and sync"
            hasTVPreferredFocus={isTV}
            onBack={() => navigation.goBack()}
          />
        }>

        <SettingsSection title="Sync">
          <SettingsSwitchRow
            title="Sync"
            description="Sync watch history, watchlist, and downloads across devices via the download folder"
            value={syncEnabled}
            divider={false}
            onValueChange={handleSyncToggle}
          />
        </SettingsSection>

        <SettingsSection title="Watch Progress">
          <SettingsRow
            title="Clear watch progress"
            description="Reset playback progress for all episodes and videos"
            icon="history"
            divider={false}
            onPress={confirmClearWatchProgress}
          />
        </SettingsSection>

        <SettingsSection title="Backup & Cache">
          <SettingsRow
            title="Clear Cache"
            description="Clear temporary cache and images"
            icon="delete-outline"
            onPress={clearCacheHandler}
          />
          <SettingsRow
            title="Clear WebView data"
            description="Clear WebView cache, cookies, and site storage"
            icon="web-remove"
            onPress={confirmClearWebViewData}
          />
          <SettingsRow
            title="Export backup"
            description="Save settings, providers, library, and followed shows to a file"
            icon="content-save-outline"
            onPress={() => setBackupOptionsVisible(true)}
          />
          <SettingsRow
            title="Import backup"
            description="Restore settings, providers, library, and followed shows from a file"
            icon="backup-restore"
            onPress={importBackupHandler}
          />
          <SettingsRow
            title="Erase all local data"
            description="Erase all local data"
            icon="delete-alert-outline"
            divider={false}
            onPress={confirmEraseAllLocalData}
          />
        </SettingsSection>
      </SettingsPage>
      {backupOptionsVisible && (
        <BackupExportDialog
          onClose={() => setBackupOptionsVisible(false)}
          onExport={exportBackupHandler}
        />
      )}
    </TVFocusGuide>
  );
}
