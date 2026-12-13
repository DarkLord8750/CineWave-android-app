import type {DownloadLocationConfig} from '../downloadLocation';

export type CanOverwriteSyncManifest = boolean;
export type MobileSyncLocation = DownloadLocationConfig;

export const isSupportedSyncLocation = (
  _location: DownloadLocationConfig | null | undefined,
): _location is MobileSyncLocation => false;

export const readMobileSyncManifests = async () => [];
export const writeMobileSyncManifest = async () => undefined;
export const resolveMobileSyncFile = async () => null;
export const resolveMobileSyncFileWithLegacyFallback = async () => null;
