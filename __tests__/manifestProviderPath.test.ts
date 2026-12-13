import {beforeEach, describe, expect, it, jest} from '@jest/globals';

jest.mock('axios', () => ({get: jest.fn()}));

jest.mock('../src/lib/storage/StorageService', () => ({
  mainStorage: {getString: jest.fn(), delete: jest.fn()},
}));

jest.mock('../src/lib/storage/sourceTokenStorage', () => ({
  getSourceAuthHeaders: () => ({}),
  sourceTokenStorage: {has: () => false},
}));

jest.mock('../src/lib/storage/extensionStorage', () => ({
  extensionStorage: {
    getProviderSources: () => [],
    getProviderSource: () => undefined,
    isManifestCacheExpired: () => true,
    getManifestCache: () => [],
    setManifestCache: jest.fn(),
    setAvailableProviders: jest.fn(),
  },
}));

import axios from 'axios';
import {Platform} from 'react-native';
import {extensionManager} from '../src/lib/services/ExtensionManager';

const mockGet = axios.get as unknown as jest.Mock<any>;
const source = {author: 'foo', url: 'https://example.com/repo'};

const entry = (value: string, extra: Record<string, unknown> = {}) => ({
  value,
  display_name: value,
  version: '1.0.0',
  ...extra,
});

describe('fetchManifest provider path', () => {
  beforeEach(() => {
    mockGet.mockReset();
  });

  it('flags only providers with a boolean adult declaration', async () => {
    mockGet.mockResolvedValue({data: [
      entry('adult', {adult: true}),
      entry('legacy'),
      entry('invalid', {adult: 'true'}),
    ]});
    const providers = await extensionManager.fetchManifest(source, true);
    expect(providers.map(provider => provider.adult)).toEqual([true, false, false]);
  });

  it('keeps entries whose optional path is missing, null or empty', async () => {
    mockGet.mockResolvedValue({
      data: [
        entry('absent'),
        entry('nullPath', {path: null}),
        entry('emptyPath', {path: ''}),
        entry('nested', {path: 'providers/nested'}),
        entry('escape', {path: '../outside'}),
      ],
    });

    const providers = await extensionManager.fetchManifest(source, true);

    expect(providers.map(p => p.value)).toEqual([
      'absent',
      'nullPath',
      'emptyPath',
      'nested',
    ]);
    const byValue = Object.fromEntries(providers.map(p => [p.value, p]));
    expect('path' in byValue.nullPath).toBe(false);
    expect('path' in byValue.emptyPath).toBe(false);
    expect(byValue.nested.path).toBe('providers/nested');
  });

  it('omits forbidden CORS preflight cache headers on web while keeping native no-cache headers', async () => {
    const originalOS = Platform.OS;
    try {
      (Platform as {OS: string}).OS = 'android';
      mockGet.mockResolvedValueOnce({data: [entry('alpha')]});
      await extensionManager.fetchManifest(source, true);
      expect(mockGet.mock.calls[0]?.[1]?.headers).toEqual({
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
      });

      (Platform as {OS: string}).OS = 'web';
      mockGet.mockResolvedValueOnce({data: [entry('beta')]});
      await extensionManager.fetchManifest(source, true);
      expect(mockGet.mock.calls[1]?.[0]).toContain('?t=');
      expect(mockGet.mock.calls[1]?.[1]?.headers).toEqual({});
    } finally {
      (Platform as {OS: string}).OS = originalOS;
    }
  });
});
