import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {View} from 'react-native';
import * as babel from '@babel/core';
import fs from 'node:fs';
import path from 'node:path';
import {SafeAreaInsetsContext} from 'react-native-safe-area-context';
import LiquidGlassTopBar from '../src/components/ui/LiquidGlassTopBar';
import {useSettingsTopBlur} from '../src/components/ui/SettingsTopBlur';

jest.mock('../src/lib/tv', () => ({isTV: false}));
jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: () => '#0A84FF',
}));
jest.mock('../src/theme/M3PaletteContext', () => ({
  useM3Colors: () => ({
    background: '#05070D',
    onSurface: '#F8FAFC',
    onSurfaceVariant: '#94A3B8',
    secondaryContainer: '#1E293B',
    onSecondaryContainer: '#E2E8F0',
    surfaceContainerHigh: '#141B2D',
    outlineVariant: '#334155',
  }),
}));
jest.mock('expo-blur', () => ({
  BlurView: 'BlurView',
}));
jest.mock('react-native-linear-gradient', () => 'LinearGradient');
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => 'Icon');
jest.mock('../src/components/tv', () => ({
  TVFocusable: require('react-native').View,
}));
jest.mock('../src/components/ui/Text', () => require('react-native').Text);

const mockThemeState = {blurEnabled: true, blurStrength: 72};
jest.mock('../src/lib/zustand/themeStore', () => ({
  __esModule: true,
  default: (selector: (s: typeof mockThemeState) => unknown) =>
    selector(mockThemeState),
}));

describe('React Compiler hook safety for top chrome', () => {
  it.each([
    'src/components/ui/SettingsTopBlur.tsx',
    'src/components/ui/LiquidGlassTopBar.tsx',
  ])(
    'does not memoize hook calls inside React Compiler cache blocks in %s',
    relativePath => {
      const fullPath = path.resolve(__dirname, '..', relativePath);
      const source = fs.readFileSync(fullPath, 'utf8');
      const compiled = babel.transformSync(source, {
        filename: fullPath,
        caller: {
          name: 'metro',
          platform: 'android',
          supportsReactCompiler: true,
        },
        presets: [['babel-preset-expo', {jsxImportSource: 'nativewind'}]],
      });

      const code = compiled?.code ?? '';
      const sentinelSegments = code.split('react.memo_cache_sentinel');
      for (let i = 1; i < sentinelSegments.length; i++) {
        const blockPreview = sentinelSegments[i].slice(0, 220);
        expect(blockPreview).not.toMatch(
          /useOptionalThemeStore|useOptionalTVFocusBorderColor|optionalThemeStore|optionalUseTVFocusBorderColor/,
        );
      }
    },
  );

  it('re-renders useSettingsTopBlur across scroll and inset updates without hook queue errors', () => {
    let latestState: ReturnType<typeof useSettingsTopBlur> | undefined;
    const Harness = ({top}: {top: number}) => {
      const state = useSettingsTopBlur();
      latestState = state;
      return <View testID={`blur-${top}`}>{state.blurElement}</View>;
    };

    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SafeAreaInsetsContext.Provider value={{top: 32, right: 0, bottom: 0, left: 0}}>
          <Harness top={32} />
        </SafeAreaInsetsContext.Provider>,
      );
    });
    expect(latestState?.blurElement).toBeNull();

    act(() => {
      latestState?.onScroll?.({nativeEvent: {contentOffset: {y: 24}}} as any);
    });
    expect(latestState?.blurElement).not.toBeNull();

    act(() => {
      tree.update(
        <SafeAreaInsetsContext.Provider value={{top: 44, right: 0, bottom: 0, left: 0}}>
          <Harness top={44} />
        </SafeAreaInsetsContext.Provider>,
      );
    });
    expect(latestState?.blurElement).not.toBeNull();

    act(() => {
      latestState?.onScroll?.({nativeEvent: {contentOffset: {y: 0}}} as any);
    });
    expect(latestState?.blurElement).toBeNull();
    act(() => tree.unmount());
  });

  it('re-renders LiquidGlassTopBar across title/back updates without hook queue errors', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <SafeAreaInsetsContext.Provider value={{top: 24, right: 0, bottom: 0, left: 0}}>
          <LiquidGlassTopBar title="Settings" subtitle="Preferences" onBack={() => {}} />
        </SafeAreaInsetsContext.Provider>,
      );
    });
    act(() => {
      tree.update(
        <SafeAreaInsetsContext.Provider value={{top: 24, right: 0, bottom: 0, left: 0}}>
          <LiquidGlassTopBar title="About" subtitle="App info" badge="5.7.0" onBack={() => {}} />
        </SafeAreaInsetsContext.Provider>,
      );
    });
    act(() => tree.unmount());
  });
});
