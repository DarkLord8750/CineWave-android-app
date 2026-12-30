import {Clipboard, Share} from 'react-native';
import {Toast} from '../../platform/feedback';

export interface ShareStreamLinkParams {
  url: string;
  title?: string;
  subtitle?: string;
  headers?: Record<string, string>;
}

const REQUIRED_HEADER_KEYS = ['referer', 'cookie', 'origin', 'authorization'];

export const isShareableStreamUrl = (url?: string | null): boolean =>
  typeof url === 'string' && /^https?:\/\//i.test(url.trim());

export const hasRequiredStreamHeaders = (
  headers?: Record<string, string>,
): boolean => {
  if (!headers) {
    return false;
  }
  return Object.keys(headers).some(
    key =>
      REQUIRED_HEADER_KEYS.includes(key.toLowerCase()) &&
      Boolean(headers[key]?.trim()),
  );
};

export const buildStreamShareMessage = ({
  url,
  title,
  subtitle,
  headers,
}: ShareStreamLinkParams): string => {
  const cleanUrl = url.trim();
  const heading = [title?.trim(), subtitle?.trim()].filter(Boolean).join(' • ');
  const lines: string[] = [];
  if (heading) {
    lines.push(heading);
  }
  lines.push(cleanUrl);
  if (hasRequiredStreamHeaders(headers)) {
    lines.push('Note: This source may require custom player headers.');
  }
  return lines.join('\n');
};

export const shareDirectStreamLink = async (
  params: ShareStreamLinkParams,
): Promise<boolean> => {
  if (!isShareableStreamUrl(params.url)) {
    Toast.show('No shareable stream link available', Toast.SHORT);
    return false;
  }
  try {
    await Share.share({
      title: params.title?.trim() || 'Direct stream link',
      message: buildStreamShareMessage(params),
    });
    return true;
  } catch (error) {
    console.warn('Failed to share stream link:', error);
    return false;
  }
};

export const copyDirectStreamLink = (url?: string | null): boolean => {
  if (!isShareableStreamUrl(url)) {
    Toast.show('No copyable stream link available', Toast.SHORT);
    return false;
  }
  Clipboard.setString(url!.trim());
  Toast.show('Stream link copied', Toast.SHORT);
  return true;
};
