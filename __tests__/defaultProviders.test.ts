import {beforeEach, describe, expect, it, jest} from '@jest/globals';

const mockValues = new Map<string, unknown>();

jest.mock('react-native-mmkv-storage', () => ({
  MMKVLoader: class {
    withInstanceID() {
      return this;
    }
    initialize() {
      return {
        getString: (key: string) => mockValues.get(key),
        setString: (key: string, value: string) => mockValues.set(key, value),
        getBool: (key: string) => mockValues.get(key),
        setBool: (key: string, value: boolean) => mockValues.set(key, value),
        getInt: (key: string) => mockValues.get(key),
        setInt: (key: string, value: number) => mockValues.set(key, value),
        getItem: (key: string) => mockValues.get(key) ?? null,
        setItem: (key: string, value: string) => mockValues.set(key, value),
        removeItem: (key: string) => mockValues.delete(key),
        clearStore: () => mockValues.clear(),
      };
    }
  },
}));

jest.mock('../src/lib/storage/sourceTokenStorage', () => ({
  sourceTokenStorage: {delete: jest.fn()},
}));

jest.mock('../src/lib/downloadLocation', () => ({
  getDownloadLocationDisplayValue: () => 'Not selected',
  parseDownloadLocation: () => null,
  serializeDownloadLocation: () => '',
}));

describe('preinstalled Zenda-Cross repository and plugins', () => {
  beforeEach(() => {
    mockValues.clear();
  });

  it('seeds Zenda-Cross repo and all 7 preinstalled providers with cached modules', () => {
    jest.isolateModules(() => {
      const {
        DEFAULT_PROVIDER_EXTENSIONS,
        DEFAULT_PROVIDER_SOURCE,
        seedDefaultProviders,
      } = require('../src/lib/services/defaultProviders') as typeof import('../src/lib/services/defaultProviders');
      const {
        extensionStorage,
      } = require('../src/lib/storage/extensionStorage') as typeof import('../src/lib/storage/extensionStorage');

      expect(seedDefaultProviders()).toBe(true);

      const sources = extensionStorage.getProviderSources();
      expect(sources).toEqual([
        expect.objectContaining({
          author: DEFAULT_PROVIDER_SOURCE.author,
          url: DEFAULT_PROVIDER_SOURCE.url,
          isDefault: true,
        }),
      ]);

      const installed = extensionStorage.getInstalledProviders();
      expect(installed.map(p => p.value)).toEqual([
        'castle',
        'movieBoxWeb',
        'netflixMirror',
        'disneyMirror',
        'primeMirror',
        'hdhub4u',
        '4khdhub',
      ]);

      for (const expected of DEFAULT_PROVIDER_EXTENSIONS) {
        const mod = extensionStorage.getProviderModules(
          expected.value,
          DEFAULT_PROVIDER_SOURCE.author,
        );
        expect(mod?.modules.posts).toBeTruthy();
        expect(mod?.modules.meta).toBeTruthy();
        expect(mod?.modules.stream).toBeTruthy();
        expect(mod?.modules.catalog).toBeTruthy();
      }
    });
  });

  it('auto-seeds on contentStore initialization and respects subsequent removals', () => {
    jest.isolateModules(() => {
      const useContentStore = (
        require('../src/lib/zustand/contentStore') as typeof import('../src/lib/zustand/contentStore')
      ).default;
      const {
        seedDefaultProviders,
      } = require('../src/lib/services/defaultProviders') as typeof import('../src/lib/services/defaultProviders');
      const {
        extensionStorage,
      } = require('../src/lib/storage/extensionStorage') as typeof import('../src/lib/storage/extensionStorage');

      const state = useContentStore.getState();
      expect(state.installedProviders).toHaveLength(7);
      expect(state.provider.value).toBe('movieBoxWeb');

      extensionStorage.uninstallProvider('movieBoxWeb', 'Zenda-Cross');
      expect(seedDefaultProviders()).toBe(false);
      expect(
        extensionStorage.getInstalledProviders().some(p => p.value === 'movieBoxWeb'),
      ).toBe(false);
    });
  });
});
