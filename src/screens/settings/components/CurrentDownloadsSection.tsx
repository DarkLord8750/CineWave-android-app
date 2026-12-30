import React, {useMemo, useState} from 'react';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {Text, View} from 'react-native';
import {
  cancelDownload,
  pauseDownload,
  resumeDownload,
  retryDownload,
  startQueuedDownloadNow,
  updateDownloadConcurrency,
} from '../../../lib/downloadManager';
import {settingsStorage} from '../../../lib/storage';
import {
  formatDownloadBytes,
  formatDownloadEta,
  formatDownloadSpeed,
} from '../../../lib/downloadFormatting';
import useDownloadsStore, {
  selectCurrentDownloads,
} from '../../../lib/zustand/downloadsStore';
import {useShallow} from 'zustand/react/shallow';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import CurrentDownloadRow from './CurrentDownloadRow';
import {TVFocusable} from '../../../components/tv';
import {useTVFocusBorderColor} from '../../../lib/tv/useTVFocusBorderColor';
import SettingsChoiceDialog from '../../../components/ui/SettingsChoiceDialog';
import {
  pausableDownloadIds,
  pauseQueuedDownload,
  queuedDownloadIds,
  resumableDownloadIds,
} from '../../../lib/downloadBulkActions';
import {
  DOWNLOAD_SORT_OPTIONS,
  type DownloadSortOrder,
  getSavedDownloadSort,
  saveDownloadSort,
  sortDownloads,
} from '../../../lib/downloadSort';

const CurrentDownloadsSection = ({
  primary,
  firstActionRef,
  onFirstActionLayout,
}: {
  primary: string;
  firstActionRef?: React.RefObject<View | null>;
  onFirstActionLayout?: () => void;
}) => {
  const colors = useM3Colors();
  const focusBorderColor = useTVFocusBorderColor();
  const downloads = useDownloadsStore(useShallow(selectCurrentDownloads));
  const [sortBy, setSortBy] = useState<DownloadSortOrder>(getSavedDownloadSort);
  const [showSortPicker, setShowSortPicker] = useState(false);
  const [connections, setConnections] = useState(() =>
    settingsStorage.getDownloadConnections(),
  );
  const [showConnectionsPicker, setShowConnectionsPicker] = useState(false);
  const [concurrency, setConcurrency] = useState(() =>
    settingsStorage.getDownloadConcurrency(),
  );
  const [showConcurrencyPicker, setShowConcurrencyPicker] = useState(false);

  const sortedDownloads = useMemo(
    () => sortDownloads(downloads, sortBy),
    [downloads, sortBy],
  );

  if (downloads.length === 0) {
    return null;
  }

  // Pause all acts on queued downloads (paused in place) first, then live
  // downloads (via pauseDownload), so freeing slots does not refill them.
  const pausableIds = pausableDownloadIds(sortedDownloads);
  const queuedIds = queuedDownloadIds(sortedDownloads);
  const resumableIds = resumableDownloadIds(sortedDownloads);
  const failedIds = sortedDownloads
    .filter(item => item.status === 'error' || item.status === 'interrupted')
    .map(item => item.id);

  // Aggregate IDM-style metrics across all active downloads.
  let activeCount = 0;
  let totalSpeed = 0;
  let totalDownloadedBytes = 0;
  let totalExpectedBytes = 0;
  for (const item of sortedDownloads) {
    totalDownloadedBytes += Math.max(0, item.downloadedBytes || 0);
    if (item.totalBytes > 0) {
      totalExpectedBytes += item.totalBytes;
    }
    if (item.status === 'downloading' || item.status === 'starting') {
      activeCount += 1;
      if (Number.isFinite(item.speed) && item.speed > 0) {
        totalSpeed += item.speed;
      }
    }
  }
  const remainingBytes = Math.max(0, totalExpectedBytes - totalDownloadedBytes);
  const overallProgress =
    totalExpectedBytes > 0
      ? Math.min(1, totalDownloadedBytes / totalExpectedBytes)
      : 0;
  const overallEta =
    totalSpeed > 0 && remainingBytes > 0
      ? formatDownloadEta(remainingBytes, totalSpeed)
      : '';

  const runBulkRetry = async () => {
    for (const id of failedIds) {
      try {
        await retryDownload(id);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleSelectConnections = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      settingsStorage.setDownloadConnections(parsed);
      setConnections(parsed);
    }
    setShowConnectionsPicker(false);
  };

  const handleSelectConcurrency = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isFinite(parsed)) {
      settingsStorage.setDownloadConcurrency(parsed);
      updateDownloadConcurrency(parsed);
      setConcurrency(parsed);
    }
    setShowConcurrencyPicker(false);
  };

  const runBulkPause = () => {
    queuedIds.forEach(id => {
      pauseQueuedDownload(id).catch(console.error);
    });
    pausableIds.forEach(id => {
      pauseDownload(id).catch(console.error);
    });
  };

  const runBulkResume = async () => {
    for (const id of resumableIds) {
      try {
        await resumeDownload(id);
      } catch (error) {
        console.error(error);
      }
    }
  };

  const handleSelectSort = (nextSort: DownloadSortOrder) => {
    setSortBy(nextSort);
    saveDownloadSort(nextSort);
    setShowSortPicker(false);
  };

  const currentSortOption =
    DOWNLOAD_SORT_OPTIONS.find(opt => opt.value === sortBy) ||
    DOWNLOAD_SORT_OPTIONS[0];

  const pillStyle = {
    alignItems: 'center' as const,
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: 18,
    flexDirection: 'row' as const,
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
  };

  return (
    <View className="mb-5">
      <View className="mb-3">
        <View className="flex-row items-center justify-between">
          <Text
            className="text-xl font-bold"
            style={{color: colors.onBackground}}>
            Current Downloads
          </Text>
          <View
            className="min-w-8 items-center px-2 py-1"
            style={{
              backgroundColor: colors.secondaryContainer,
              borderRadius: 12,
            }}>
            <Text
              className="text-xs font-bold"
              style={{color: colors.onSecondaryContainer}}>
              {sortedDownloads.length}
            </Text>
          </View>
        </View>
        {/* IDM-style live aggregate speed, progress & ETA summary */}
        <View
          style={{
            marginTop: 10,
            padding: 12,
            borderRadius: 16,
            backgroundColor: colors.surfaceContainer,
            borderWidth: 1,
            borderColor: colors.outlineVariant,
          }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 6}}>
              <MaterialCommunityIcons
                name={activeCount > 0 ? 'speedometer' : 'download-multiple'}
                size={16}
                color={colors.primary}
              />
              <Text
                style={{
                  color: colors.onSurface,
                  fontSize: 13,
                  fontWeight: '700',
                }}>
                {activeCount > 0
                  ? `${formatDownloadSpeed(totalSpeed)} · ${activeCount} active`
                  : queuedIds.length > 0
                    ? `${queuedIds.length} queued`
                    : `${sortedDownloads.length} paused or waiting`}
              </Text>
            </View>
            <Text
              style={{
                color: colors.onSurfaceVariant,
                fontSize: 12,
                fontWeight: '600',
              }}>
              {totalExpectedBytes > 0
                ? `${Math.round(overallProgress * 100)}%${overallEta ? ` · ${overallEta}` : ''}`
                : formatDownloadBytes(totalDownloadedBytes)}
            </Text>
          </View>
          {totalExpectedBytes > 0 ? (
            <View
              style={{
                marginTop: 8,
                height: 4,
                borderRadius: 2,
                backgroundColor: colors.surfaceContainerHighest,
                overflow: 'hidden',
              }}>
              <View
                style={{
                  height: '100%',
                  width: `${Math.max(2, Math.round(overallProgress * 100))}%`,
                  backgroundColor: primary || colors.primary,
                  borderRadius: 2,
                }}
              />
            </View>
          ) : null}
          {totalExpectedBytes > 0 ? (
            <Text
              style={{
                color: colors.onSurfaceVariant,
                fontSize: 11,
                marginTop: 5,
              }}>
              {`${formatDownloadBytes(totalDownloadedBytes)} of ${formatDownloadBytes(totalExpectedBytes)}`}
              {failedIds.length > 0 ? ` · ${failedIds.length} failed` : ''}
            </Text>
          ) : null}
        </View>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 8,
            marginTop: 10,
          }}>
          {resumableIds.length > 0 ? (
            <TVFocusable
              accessibilityRole="button"
              accessibilityLabel={`Resume ${resumableIds.length} ${
                resumableIds.length === 1 ? 'download' : 'downloads'
              }`}
              onPress={runBulkResume}
              borderRadius={18}
              focusScale={1.05}
              focusBorderColor={focusBorderColor}
              style={pillStyle}>
              <MaterialCommunityIcons
                name="play"
                size={16}
                color={colors.primary}
              />
              <Text
                className="text-sm font-medium"
                numberOfLines={1}
                style={{color: colors.onSurface}}>
                Resume all
              </Text>
            </TVFocusable>
          ) : null}
          {pausableIds.length > 0 || queuedIds.length > 0 ? (
            <TVFocusable
              accessibilityRole="button"
              accessibilityLabel={`Pause ${pausableIds.length + queuedIds.length} ${
                pausableIds.length + queuedIds.length === 1
                  ? 'download'
                  : 'downloads'
              }`}
              onPress={runBulkPause}
              borderRadius={18}
              focusScale={1.05}
              focusBorderColor={focusBorderColor}
              style={pillStyle}>
              <MaterialCommunityIcons
                name="pause"
                size={16}
                color={colors.primary}
              />
              <Text
                className="text-sm font-medium"
                numberOfLines={1}
                style={{color: colors.onSurface}}>
                Pause all
              </Text>
            </TVFocusable>
          ) : null}
          {failedIds.length > 0 ? (
            <TVFocusable
              accessibilityRole="button"
              accessibilityLabel={`Retry ${failedIds.length} failed ${
                failedIds.length === 1 ? 'download' : 'downloads'
              }`}
              onPress={runBulkRetry}
              borderRadius={18}
              focusScale={1.05}
              focusBorderColor={focusBorderColor}
              style={pillStyle}>
              <MaterialCommunityIcons
                name="refresh"
                size={16}
                color={colors.primary}
              />
              <Text
                className="text-sm font-medium"
                numberOfLines={1}
                style={{color: colors.onSurface}}>
                {`Retry failed (${failedIds.length})`}
              </Text>
            </TVFocusable>
          ) : null}
          <TVFocusable
            accessibilityRole="button"
            accessibilityLabel={`Connections per download, currently ${connections}`}
            onPress={() => setShowConnectionsPicker(true)}
            borderRadius={18}
            focusScale={1.05}
            focusBorderColor={focusBorderColor}
            style={pillStyle}>
            <MaterialCommunityIcons
              name="call-split"
              size={16}
              color={colors.primary}
            />
            <Text
              className="text-sm font-medium"
              numberOfLines={1}
              style={{color: colors.onSurface}}>
              {`${connections} threads`}
            </Text>
            <MaterialCommunityIcons
              name="chevron-down"
              size={16}
              color={colors.onSurfaceVariant}
            />
          </TVFocusable>
          <TVFocusable
            accessibilityRole="button"
            accessibilityLabel={`Parallel downloads, currently ${concurrency}`}
            onPress={() => setShowConcurrencyPicker(true)}
            borderRadius={18}
            focusScale={1.05}
            focusBorderColor={focusBorderColor}
            style={pillStyle}>
            <MaterialCommunityIcons
              name="layers-outline"
              size={16}
              color={colors.primary}
            />
            <Text
              className="text-sm font-medium"
              numberOfLines={1}
              style={{color: colors.onSurface}}>
              {`Queue: ${concurrency}`}
            </Text>
            <MaterialCommunityIcons
              name="chevron-down"
              size={16}
              color={colors.onSurfaceVariant}
            />
          </TVFocusable>
          <TVFocusable
            accessibilityRole="button"
            accessibilityLabel={`Sort downloads, currently ${currentSortOption.label}`}
            onPress={() => setShowSortPicker(true)}
            borderRadius={18}
            focusScale={1.05}
            focusBorderColor={focusBorderColor}
            style={pillStyle}>
            <MaterialCommunityIcons
              name="sort"
              size={16}
              color={colors.primary}
            />
            <Text
              className="text-sm font-medium"
              numberOfLines={1}
              style={{color: colors.onSurface}}>
              {currentSortOption.label}
            </Text>
            <MaterialCommunityIcons
              name="chevron-down"
              size={16}
              color={colors.onSurfaceVariant}
            />
          </TVFocusable>
        </View>
      </View>

      {showSortPicker ? (
        <SettingsChoiceDialog
          title="Sort downloads by"
          scrollable
          choices={DOWNLOAD_SORT_OPTIONS}
          selected={sortBy}
          onSelect={handleSelectSort}
          onDismiss={() => setShowSortPicker(false)}
        />
      ) : null}

      {showConnectionsPicker ? (
        <SettingsChoiceDialog
          title="Connections per download (IDM threads)"
          scrollable
          choices={[
            {label: '1 thread', value: '1', description: 'Single connection (safest for strict servers)'},
            {label: '2 threads', value: '2', description: 'Light parallel downloading'},
            {label: '4 threads (default)', value: '4', description: 'Balanced speed and reliability'},
            {label: '8 threads', value: '8', description: 'High speed for large files'},
            {label: '12 threads', value: '12', description: 'Very fast when supported by server'},
            {label: '16 threads (max)', value: '16', description: 'Maximum parallel segments'},
          ]}
          selected={String(connections)}
          onSelect={handleSelectConnections}
          onDismiss={() => setShowConnectionsPicker(false)}
        />
      ) : null}

      {showConcurrencyPicker ? (
        <SettingsChoiceDialog
          title="Simultaneous downloads"
          choices={[
            {label: '1 at a time', value: '1', description: 'Full bandwidth on one file'},
            {label: '2 at a time (default)', value: '2', description: 'Balanced queue throughput'},
            {label: '3 at a time', value: '3', description: 'Download three episodes together'},
            {label: '4 at a time', value: '4', description: 'Best on fast Wi-Fi connections'},
            {label: '5 at a time (max)', value: '5', description: 'Maximum active queue slots'},
          ]}
          selected={String(concurrency)}
          onSelect={handleSelectConcurrency}
          onDismiss={() => setShowConcurrencyPicker(false)}
        />
      ) : null}

      {sortedDownloads.map((item, index) => (
        <CurrentDownloadRow
          key={item.id}
          item={item}
          primary={primary}
          firstActionRef={index === 0 ? firstActionRef : undefined}
          onFirstActionLayout={index === 0 ? onFirstActionLayout : undefined}
          onCancel={() => cancelDownload(item.id).catch(console.error)}
          onPause={() => pauseDownload(item.id).catch(console.error)}
          onResume={() => resumeDownload(item.id).catch(console.error)}
          onRetry={() => retryDownload(item.id).catch(console.error)}
          onStartNow={() =>
            startQueuedDownloadNow(item.id).catch(console.error)
          }
        />
      ))}
    </View>
  );
};

export default CurrentDownloadsSection;
