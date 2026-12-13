import React from 'react';
import renderer, {act} from 'react-test-renderer';
import {Image} from 'react-native';
import BrandLogo from '../src/components/ui/BrandLogo';
import {M3PaletteContext, fallbackPalette} from '../src/theme/M3PaletteContext';

describe('BrandLogo', () => {
  it('selects dark-surface and light-surface assets with preserved aspect ratio', () => {
    let darkTree!: renderer.ReactTestRenderer;
    act(() => {
      darkTree = renderer.create(
        <M3PaletteContext.Provider
          value={{...fallbackPalette, background: '#000000'}}>
          <BrandLogo variant="horizontal" height={30} testID="brand-dark" />
        </M3PaletteContext.Provider>,
      );
    });
    const darkImg = darkTree.root.findByType(Image);
    expect(darkImg.props.style[0]).toEqual({
      height: 30,
      width: Math.round(30 * (1634 / 320)),
    });
    act(() => darkTree.unmount());

    let lightTree!: renderer.ReactTestRenderer;
    act(() => {
      lightTree = renderer.create(
        <M3PaletteContext.Provider
          value={{...fallbackPalette, background: '#FFFFFF'}}>
          <BrandLogo variant="symbol" size={40} testID="brand-light" />
        </M3PaletteContext.Provider>,
      );
    });
    const lightImg = lightTree.root.findByType(Image);
    expect(lightImg.props.style[0]).toEqual({
      height: 40,
      width: Math.round(40 * (450 / 354)),
    });
    act(() => lightTree.unmount());
  });
});
