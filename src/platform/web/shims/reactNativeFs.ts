export const DocumentDirectoryPath = '/web-documents';
export const CachesDirectoryPath = '/web-caches';
export const DownloadDirectoryPath = '/web-downloads';
export const ExternalDirectoryPath = '/web-external';
export const TemporaryDirectoryPath = '/web-tmp';

export const exists = async (): Promise<boolean> => false;
export const mkdir = async (): Promise<void> => undefined;
export const readDir = async (): Promise<Array<{name: string; path: string; isDirectory: () => boolean; size: number}>> => [];
export const readFile = async (): Promise<string> => '';
export const writeFile = async (): Promise<void> => undefined;
export const unlink = async (): Promise<void> => undefined;
export const stat = async () => ({
  size: 0,
  isFile: () => false,
  isDirectory: () => false,
});
export const copyFile = async (): Promise<void> => undefined;
export const moveFile = async (): Promise<void> => undefined;
export const getFSInfo = async () => ({freeSpace: 0, totalSpace: 0});
export const stopDownload = () => undefined;
export const downloadFile = () => ({
  jobId: 0,
  promise: Promise.reject(new Error('Native file downloads are unavailable in browser dev preview')),
});

export default {
  DocumentDirectoryPath,
  CachesDirectoryPath,
  DownloadDirectoryPath,
  ExternalDirectoryPath,
  TemporaryDirectoryPath,
  exists,
  mkdir,
  readDir,
  readFile,
  writeFile,
  unlink,
  stat,
  copyFile,
  moveFile,
  getFSInfo,
  stopDownload,
  downloadFile,
};
