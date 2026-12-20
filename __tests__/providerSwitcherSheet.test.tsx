import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {beforeEach, describe, expect, it, jest} from '@jest/globals';
import ProviderSwitcherSheet from '../src/components/ProviderSwitcherSheet';
import type {ProviderExtension} from '../src/lib/storage/extensionStorage';

const mockProviders: ProviderExtension[] = [
  {
    value: 'castle',
    display_name: 'Castle TV',
    version: '1.0',
    icon: '',
    type: 'global',
    disabled: false,
    installed: true,
    source: {author: 'Zenda-Cross', url: 'https://example.test'},
  },
  {
    value: 'hdhub4u',
    display_name: 'HdHub4u',
    version: '2.27',
    icon: '',
    type: 'global',
    disabled: false,
    installed: true,
    source: {author: 'Zenda-Cross', url: 'https://example.test'},
  },
];

let mockActive: ProviderExtension = mockProviders[0];
const mockSetProvider = jest.fn();

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({top: 24, bottom: 20, left: 0, right: 0}),
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));
jest.mock('../src/lib/hooks/useVisibleProviders', () => ({
  useBrowsingProvider: () => mockActive,
  useVisibleInstalledProviders: () => mockProviders,
}));
jest.mock('../src/lib/zustand/contentStore', () => ({
  __esModule: true,
  default: (select: (state: {setProvider: typeof mockSetProvider}) => unknown) =>
    select({setProvider: mockSetProvider}),
}));
jest.mock('../src/lib/storage', () => ({
  cacheStorage: {getString: () => undefined, setString: () => {}},
  settingsStorage: {isHapticFeedbackEnabled: () => false},
}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    background: '#000000',
    onSurface: '#F5F5F7',
    onSurfaceVariant: '#98989F',
    outline: '#636366',
    outlineVariant: '#2C2C2E',
    primary: '#FFFFFF',
    surfaceContainer: '#18181B',
    surfaceContainerHigh: '#222226',
    surfaceContainerHighest: '#2C2C30',
    surfaceContainerLow: '#111113',
    surfaceContainerLowest: '#000000',
  }),
}));

describe('ProviderSwitcherSheet', () => {
  beforeEach(() => {
    mockActive = mockProviders[0];
    mockSetProvider.mockClear();
  });

  it('lists installed sources with an Active badge and switches source on tap', () => {
    const onClose = jest.fn();
    const onSelectProvider = jest.fn();
    const onManageExtensions = jest.fn();

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <ProviderSwitcherSheet
          visible
          onClose={onClose}
          onSelectProvider={onSelectProvider}
          onManageExtensions={onManageExtensions}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Streaming Sources');
    expect(json).toContain('2 active sources');
    expect(json).toContain('Castle TV');
    expect(json).toContain('HdHub4u');
    expect(json).toContain('Active');

    const hdhubBtn = tree.root.find(
      node => node.props.accessibilityLabel === 'Switch source to HdHub4u',
    );
    act(() => {
      hdhubBtn.props.onPress();
    });
    expect(onSelectProvider).toHaveBeenCalledWith(mockProviders[1]);

    const manageBtn = tree.root.find(
      node =>
        node.props.accessibilityLabel === 'Manage Sources and Extensions',
    );
    act(() => {
      manageBtn.props.onPress();
    });
    expect(onManageExtensions).toHaveBeenCalledTimes(1);

    act(() => tree.unmount());
  });
});
