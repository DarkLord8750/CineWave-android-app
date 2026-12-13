import {mainStorage, settingsStorage} from './storage';

export type ExternalAppKind = 'player' | 'downloader';
export type ExternalApp = {packageName: string; name: string; icon?: string};

export const externalAppKey = (kind: ExternalAppKind) =>
  kind === 'player' ? 'externalPlayerApp' : 'externalDownloaderApp';

export const getExternalApp = (kind: ExternalAppKind) =>
  mainStorage.getString(externalAppKey(kind)) || 'ask';

export const usesExternalApp = (kind: ExternalAppKind) =>
  settingsStorage.getBool(
    kind === 'player' ? 'useExternalPlayer' : 'alwaysExternalDownloader',
    false,
  );

export async function listExternalApps(_kind: ExternalAppKind): Promise<ExternalApp[]> {
  return [{packageName: 'browser', name: 'New browser tab'}];
}

export async function openExternalApp(
  _kind: ExternalAppKind,
  url: string,
): Promise<boolean> {
  if (!/^https?:\/\//i.test(url)) {
    throw new Error('External opening in browser preview supports HTTP/HTTPS links.');
  }
  const win = (globalThis as {window?: {open?: (u: string, target: string, feat: string) => void}}).window;
  win?.open?.(url, '_blank', 'noopener,noreferrer');
  return true;
}
