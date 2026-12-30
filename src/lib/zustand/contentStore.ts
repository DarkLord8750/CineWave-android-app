import {create} from 'zustand';
import {persist, createJSONStorage} from 'zustand/middleware';
import {MMKVLoader} from 'react-native-mmkv-storage';
import {extensionStorage, ProviderExtension} from '../storage/extensionStorage';
import {settingsStorage} from '../storage/SettingsStorage';
import {sortInstalledProviders} from '../providerOrder';
import {
  pickPreferredInitialProvider,
  seedDefaultProviders,
} from '../services/defaultProviders';

const storage = new MMKVLoader().initialize();

let didMigrateDefaultProviders = false;
try {
  didMigrateDefaultProviders = seedDefaultProviders();
} catch (error) {
  console.warn('Failed to seed default providers at contentStore init:', error);
}

const initialInstalled = sortInstalledProviders(
  extensionStorage.getInstalledProviders(),
  settingsStorage.getProviderOrder(),
);
const initialProvider = pickPreferredInitialProvider(initialInstalled);

export interface Content {
  provider: ProviderExtension;
  setProvider: (type: ProviderExtension) => void;
  // Extension-based provider management
  installedProviders: ProviderExtension[];
  availableProviders: ProviderExtension[];
  setInstalledProviders: (providers: ProviderExtension[]) => void;
  setAvailableProviders: (providers: ProviderExtension[]) => void;
  activeExtensionProvider: ProviderExtension | null;
  setActiveExtensionProvider: (provider: ProviderExtension | null) => void;
}

const useContentStore = create<Content>()(
  persist(
    (set, get) => ({
      provider: initialProvider,
      installedProviders: initialInstalled,
      availableProviders: [],
      activeExtensionProvider: null,

      setProvider: (provider: ProviderExtension) => set({provider}),

      // Kept in the order the user dragged them to in the provider drawer.
      setInstalledProviders: (providers: ProviderExtension[]) => {
        const sorted = sortInstalledProviders(
          providers,
          settingsStorage.getProviderOrder(),
        );
        const current = get().provider;
        const stillInstalled =
          Boolean(current?.value) &&
          sorted.some(p => p.value === current.value);
        set({
          installedProviders: sorted,
          ...(stillInstalled
            ? {}
            : {provider: pickPreferredInitialProvider(sorted)}),
        });
      },

      setAvailableProviders: (providers: ProviderExtension[]) =>
        set({availableProviders: providers}),

      setActiveExtensionProvider: (provider: ProviderExtension | null) =>
        set({activeExtensionProvider: provider}),
    }),
    {
      name: 'content-storage',
      storage: createJSONStorage(() => storage as any), // Only persist certain fields
      partialize: state => ({
        provider: state.provider,
        activeExtensionProvider: state.activeExtensionProvider,
      }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<Content> | undefined;
        const savedProvider = persisted?.provider;
        const installed = currentState.installedProviders;
        if (didMigrateDefaultProviders) {
          return {
            ...currentState,
            ...persisted,
            provider: pickPreferredInitialProvider(installed),
            activeExtensionProvider: null,
          };
        }
        const matched = savedProvider?.value
          ? installed.find(p => p.value === savedProvider.value && !p.disabled)
          : undefined;
        return {
          ...currentState,
          ...persisted,
          provider: matched || pickPreferredInitialProvider(installed),
          activeExtensionProvider: matched
            ? persisted?.activeExtensionProvider?.value === matched.value
              ? matched
              : null
            : null,
        };
      },
    },
  ),
);

export default useContentStore;
