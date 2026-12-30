jest.mock('react-native', () => ({
  Clipboard: {setString: jest.fn()},
  Share: {share: jest.fn().mockResolvedValue({action: 'sharedAction'})},
}));
jest.mock('../src/platform/feedback', () => ({
  Toast: {show: jest.fn(), SHORT: 0, LONG: 1},
}));

import {Clipboard, Share} from 'react-native';
import {
  buildStreamShareMessage,
  copyDirectStreamLink,
  isShareableStreamUrl,
  shareDirectStreamLink,
} from '../src/lib/player/shareStreamLink';

beforeEach(() => {
  jest.clearAllMocks();
});

describe('shareStreamLink', () => {
  it('validates HTTP(S) stream URLs only', () => {
    expect(isShareableStreamUrl('https://cdn.example.com/movie.m3u8')).toBe(true);
    expect(isShareableStreamUrl('http://cdn.example.com/video.mp4')).toBe(true);
    expect(isShareableStreamUrl('file:///data/local.mp4')).toBe(false);
    expect(isShareableStreamUrl('magnet:?xt=urn:btih:123')).toBe(false);
    expect(isShareableStreamUrl('')).toBe(false);
  });

  it('builds a clean message with optional header notice', () => {
    expect(
      buildStreamShareMessage({
        title: 'Inception',
        subtitle: '1080p',
        url: 'https://cdn.example.com/inception.m3u8',
      }),
    ).toBe('Inception • 1080p\nhttps://cdn.example.com/inception.m3u8');

    expect(
      buildStreamShareMessage({
        title: 'Inception',
        url: 'https://cdn.example.com/inception.m3u8',
        headers: {Referer: 'https://provider.example/'},
      }),
    ).toContain('custom player headers');
  });

  it('shares and copies valid stream links', async () => {
    const shared = await shareDirectStreamLink({
      title: 'Inception',
      url: 'https://cdn.example.com/inception.m3u8',
    });
    expect(shared).toBe(true);
    expect(Share.share).toHaveBeenCalledTimes(1);

    const copied = copyDirectStreamLink('https://cdn.example.com/inception.m3u8');
    expect(copied).toBe(true);
    expect(Clipboard.setString).toHaveBeenCalledWith(
      'https://cdn.example.com/inception.m3u8',
    );
  });
});
