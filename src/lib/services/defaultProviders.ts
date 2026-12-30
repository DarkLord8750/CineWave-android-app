import {
  ProviderExtension,
  ProviderModule,
  ProviderSource,
  extensionStorage,
} from '../storage/extensionStorage';
import {mainStorage} from '../storage/StorageService';
import {settingsStorage} from '../storage/SettingsStorage';
import {SettingsKeys} from '../storage/settingsKeys';
import defaultModulesData from '../providers/defaultProviderModules.json';

export const DEFAULT_PROVIDER_SEEDED_KEY = 'has_seeded_default_providers_v2';

export const DEFAULT_PROVIDER_SOURCE: ProviderSource = {
  author: 'DarkLord8750',
  url: 'https://raw.githubusercontent.com/DarkLord8750/cinewave-providers/refs/heads/main',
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
    display_name: '4khdHub',
    value: '4khdhub',
    version: '2.23',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/4khdhub.png',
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
    display_name: 'Castle TV',
    value: 'castle',
    version: '1.3',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/castle.png',
    type: 'global',
    disabled: false,
    installed: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'HdHub4u',
    value: 'hdhub4u',
    version: '2.32',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/hdhub4u.png',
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
    display_name: 'MovieBox V2',
    value: 'movieBoxV2',
    version: '1.5',
    icon: 'https://github.com/NivinCNC/CNCVerse-Cloud-Stream-Extension/raw/refs/heads/master/Logos/MovieBoxProvider/icon.png',
    type: 'india',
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
    version: '2.18',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/movieBoxWeb.png',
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
    display_name: 'MX Player',
    value: 'mxplayer',
    version: '1.5',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/mxplayer.png',
    type: 'india',
    disabled: false,
    installed: true,
    source: {
      author: DEFAULT_PROVIDER_SOURCE.author,
      url: DEFAULT_PROVIDER_SOURCE.url,
    },
  },
  {
    display_name: 'NetmirrorV2',
    value: 'netmirrorV2',
    version: '1.4',
    icon: 'https://cdn.jsdelivr.net/gh/DarkLord8750/cinewave-providers@main/assets/netmirrorV2.png',
    type: 'global',
    disabled: false,
    installed: true,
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
  installed.find(p => p.value === 'netmirrorV2') ||
  installed.find(p => p.value === 'movieBoxWeb') ||
  installed.find(p => p.value === 'castle') ||
  installed.find(p => p.value === 'hdhub4u') ||
  installed[0] ||
  EMPTY_PROVIDER;

/**
 * One-time v2 migration for both fresh installs and upgrades from older versions:
 * - Removes previous provider sources/plugins and saved order
 * - Configures DarkLord8750/cinewave-providers as the default source
 * - Preinstalls 4khdHub, Castle TV, HdHub4u, MovieBox V2, MovieBox Web,
 *   MX Player, and NetmirrorV2 sorted alphabetically
 * - Disables Cloudflare WARP mode by default
 */
export function seedDefaultProviders(): boolean {
  if (mainStorage.getBool(DEFAULT_PROVIDER_SEEDED_KEY)) {
    return false;
  }

  // Replace previous provider repository, installed plugins, caches, and order.
  extensionStorage.clearAll();
  settingsStorage.setProviderOrder([]);
  mainStorage.setBool(SettingsKeys.WARP_ENABLED, false);

  extensionStorage.addProviderSources(
    DEFAULT_PROVIDER_SOURCE.author,
    DEFAULT_PROVIDER_SOURCE.url,
  );
  extensionStorage.setDefaultProviderSource(DEFAULT_PROVIDER_SOURCE.author);

  const modulesMap = defaultModulesData as Record<string, BundledModuleSet>;

  let seededAny = false;
  for (const provider of DEFAULT_PROVIDER_EXTENSIONS) {
    const modFiles = modulesMap[provider.value];

    if (
      modFiles &&
      modFiles.posts &&
      modFiles.meta &&
      modFiles.stream &&
      modFiles.catalog
    ) {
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
      extensionStorage.installProvider(provider);
      seededAny = true;
    }
  }

  mainStorage.setBool(DEFAULT_PROVIDER_SEEDED_KEY, true);
  return seededAny;
}
