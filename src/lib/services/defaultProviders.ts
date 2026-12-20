import {
  ProviderExtension,
  ProviderModule,
  ProviderSource,
  extensionStorage,
} from '../storage/extensionStorage';
import {mainStorage} from '../storage/StorageService';
import defaultModulesData from '../providers/defaultProviderModules.json';

export const DEFAULT_PROVIDER_SEEDED_KEY = 'has_seeded_default_providers_v1';

export const DEFAULT_PROVIDER_SOURCE: ProviderSource = {
  author: 'Zenda-Cross',
  url: 'https://raw.githubusercontent.com/Zenda-Cross/vega-providers/refs/heads/main',
  isDefault: true,
};

const EMPTY_PROVIDER: ProviderExtension = {
  value: '',
  display_name: '',
  type: 'global',
  installed: false,
  disabled: false,
  version: '0.0.1',
  icon: '',
  source: {author: '', url: ''},
  installedAt: 0,
  lastUpdated: 0,
};

export const DEFAULT_PROVIDER_EXTENSIONS: ProviderExtension[] = [
  {
    display_name: 'Castle TV',
    value: 'castle',
    version: '1.2',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/castle.png',
    type: 'global',
    disabled: false,
    installed: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'MovieBox Web',
    value: 'movieBoxWeb',
    version: '2.15',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/movieBoxWeb.png',
    type: 'global',
    disabled: false,
    installed: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'NetflixMirror',
    value: 'netflixMirror',
    version: '2.13',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/netflixMirror.webp',
    type: 'global',
    disabled: false,
    installed: true,
    hasSettings: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'DisneyMirror',
    value: 'disneyMirror',
    version: '2.4',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/disneyMirror.webp',
    type: 'global',
    disabled: false,
    installed: true,
    hasSettings: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'PrimeMirror',
    value: 'primeMirror',
    version: '2.12',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/primeMirror.webp',
    type: 'global',
    disabled: false,
    installed: true,
    hasSettings: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'HdHub4u',
    value: 'hdhub4u',
    version: '2.30',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/hdhub4u.png',
    type: 'global',
    disabled: false,
    installed: true,
    hasSettings: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: '4khdHub',
    value: '4khdhub',
    version: '2.21',
    icon: 'https://cdn.jsdelivr.net/gh/Zenda-Cross/vega-providers@main/assets/4khdhub.png',
    type: 'global',
    disabled: false,
    installed: true,
    hasSettings: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
];

type BundledModuleSet = {
  posts?: string;
  meta?: string;
  stream?: string;
  catalog?: string;
  episodes?: string;
  settings?: string;
};

/** Picks the first ready streaming source when no active provider is selected yet. */
export const pickPreferredInitialProvider = (
  installed: ProviderExtension[],
): ProviderExtension =>
  installed.find(p => p.value === 'movieBoxWeb') ||
  installed.find(p => p.value === 'castle') ||
  installed.find(p => p.value === 'netflixMirror') ||
  installed[0] ||
  EMPTY_PROVIDER;

/**
 * Seeds the default Zenda-Cross repository and preinstalled streaming plugins
 * (Castle TV, MovieBox Web, NetflixMirror, DisneyMirror, PrimeMirror,
 * HdHub4u, 4khdHub) once on initial boot so the app is ready immediately.
 */
export function seedDefaultProviders(): boolean {
  if (mainStorage.getBool(DEFAULT_PROVIDER_SEEDED_KEY)) {
    return false;
  }

  const sources = extensionStorage.getProviderSources();
  const hasDefaultRepo = sources.some(
    s => s.author.toLowerCase() === DEFAULT_PROVIDER_SOURCE.author.toLowerCase(),
  );
  if (!hasDefaultRepo) {
    extensionStorage.addProviderSources(
      DEFAULT_PROVIDER_SOURCE.author,
      DEFAULT_PROVIDER_SOURCE.url,
    );
    if (sources.length === 0) {
      extensionStorage.setDefaultProviderSource(DEFAULT_PROVIDER_SOURCE.author);
    }
  }

  const installed = extensionStorage.getInstalledProviders();
  const installedSet = new Set(installed.map(p => p.value));
  const modulesMap = defaultModulesData as Record<string, BundledModuleSet>;

  let seededAny = false;
  for (const provider of DEFAULT_PROVIDER_EXTENSIONS) {
    const isInstalled = installedSet.has(provider.value);
    const modFiles = modulesMap[provider.value];

    if (
      !isInstalled &&
      modFiles &&
      modFiles.posts &&
      modFiles.meta &&
      modFiles.stream &&
      modFiles.catalog
    ) {
      const existingModules = extensionStorage.getProviderModules(
        provider.value,
        DEFAULT_PROVIDER_SOURCE.author,
      );
      if (!existingModules) {
        const providerModule: ProviderModule = {
          value: provider.value,
          sourceAuthor: DEFAULT_PROVIDER_SOURCE.author,
          version: provider.version,
          modules: {
            posts: modFiles.posts,
            meta: modFiles.meta,
            stream: modFiles.stream,
            catalog: modFiles.catalog,
            episodes: modFiles.episodes,
            settings: modFiles.settings,
          },
          cachedAt: Date.now(),
        };
        extensionStorage.cacheProviderModules(providerModule);
      }
      extensionStorage.installProvider(provider);
      seededAny = true;
    }
  }

  mainStorage.setBool(DEFAULT_PROVIDER_SEEDED_KEY, true);
  return seededAny;
}
