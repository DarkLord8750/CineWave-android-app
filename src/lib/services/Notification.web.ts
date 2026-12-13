import type {DownloadSourceType} from '../zustand/downloadsStore';

class WebNotificationService {
  async initialize(): Promise<void> {}
  async requestPermission(): Promise<boolean> {
    return false;
  }
  async ensureDownloadPermission(): Promise<boolean> {
    return false;
  }
  async displayNotification(_options: Record<string, unknown>): Promise<string> {
    return 'web-dev-notification';
  }
  async displayDownloadNotification(_options: Record<string, unknown>): Promise<string> {
    return 'web-dev-download';
  }
  async displayUpdateNotification(_options: Record<string, unknown>): Promise<string> {
    return 'web-dev-update';
  }
  async startForegroundTask(_downloadId: string): Promise<void> {}
  async stopForegroundTask(_downloadId: string): Promise<void> {}
  async resetDownloadForegroundState(): Promise<void> {}
  async showDownloadStarting(
    _title: string,
    _downloadId: string,
    _sourceType: DownloadSourceType,
  ): Promise<void> {}
  async showDownloadQueued(
    _title: string,
    _downloadId: string,
    _sourceType: DownloadSourceType,
  ): Promise<void> {}
  async showDownloadProgress(
    _title: string,
    _downloadId: string,
    _progress: number,
    _max?: number,
    _detail?: string,
    _sourceType?: DownloadSourceType,
  ): Promise<void> {}
  async updateDownloadProgress(_options: Record<string, unknown>): Promise<void> {}
  async showDownloadComplete(
    _title: string,
    _fileUri: string,
    _downloadId: string,
    _sourceType?: DownloadSourceType,
  ): Promise<void> {}
  async showDownloadFailed(
    _title: string,
    _downloadId: string,
    _sourceType?: DownloadSourceType,
  ): Promise<void> {}
  async showDownloadCanceled(_downloadId: string): Promise<void> {}
  async showUpdateProgress(_title: string, _progress: number): Promise<void> {}
  async cancelNotification(_id: string): Promise<void> {}
  async displayEpisodeNotification(_payload: unknown): Promise<string> {
    return 'web-dev-episode';
  }
  async hasUnknownAppSourcesPermission(): Promise<boolean> {
    return false;
  }
  async requestUnknownAppSourcesPermission(): Promise<boolean> {
    return false;
  }
  async launchApkInstaller(_filePath: string): Promise<void> {
    console.info('[CineWave Web] APK installer is unavailable in browser preview.');
  }
  async actionHandler(_event: unknown): Promise<void> {}
  getDownloadChannelId(): string {
    return 'download';
  }
  getUpdateChannelId(): string {
    return 'update';
  }
  getDefaultChannelId(): string {
    return 'default';
  }
}

export const notificationService = new WebNotificationService();
export default notificationService;
