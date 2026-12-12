import React from 'react';
import {Text} from 'react-native';
import renderer, {act} from 'react-test-renderer';

let mockReducedMotion = false;
const mockWithTiming = jest.fn((value: number) => value);

jest.mock('@react-navigation/native', () => {
  const react = require('react');
  return {
    NavigationContext: react.createContext(undefined),
  };
});

jest.mock('react-native-reanimated', () => {
  const react = require('react');
  const {View, Pressable: RNPressable} = require('react-native');
  return {
    __esModule: true,
    default: {
      View,
      createAnimatedComponent: (Comp: any) =>
        react.forwardRef((props: any, ref: any) =>
          react.createElement(Comp || RNPressable, {...props, ref}),
        ),
    },
    Easing: {
      out: (fn: any) => fn,
      ease: (v: number) => v,
    },
    useReducedMotion: () => mockReducedMotion,
    useSharedValue: (initial: number) => ({
      value: initial,
      get() {
        return this.value;
      },
      set(next: number) {
        this.value = next;
      },
    }),
    useAnimatedStyle: (fn: () => any) => fn(),
    withTiming: (...args: [number, any]) => mockWithTiming(...args),
  };
});

jest.mock('../src/lib/tv/constants', () => ({
  isTV: true,
  TV_FOCUS_BORDER_WIDTH: 3,
  TV_FOCUS_ANIMATION_DURATION: 150,
}));

jest.mock('../src/lib/tv/useTVFocusBorderColor', () => ({
  useTVFocusBorderColor: (override?: string) => override || '#7C9CFF',
}));

jest.mock('../src/lib/tv/useTVNavFocusMemory', () => ({
  useSafeIsNavFocused: () => true,
  useTVNavFocusMemory: ({hasTVPreferredFocus}: {hasTVPreferredFocus?: boolean}) => ({
    preferredFocus: Boolean(hasTVPreferredFocus),
    onFocus: jest.fn(),
    onBlur: jest.fn(),
  }),
}));

import {TVFocusable} from '../src/components/tv/TVFocusable';

describe('TVFocusable', () => {
  beforeEach(() => {
    mockReducedMotion = false;
    mockWithTiming.mockClear();
  });

  it('applies focusScale and shows focus ring on D-pad focus', () => {
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TVFocusable focusScale={1.08} borderRadius={16}>
          {({focused}) => <Text>{focused ? 'focused' : 'idle'}</Text>}
        </TVFocusable>,
      );
    });

    const focusableNode = tree.root.find(
      node => typeof node.props.onFocus === 'function' && 'isTVSelectable' in node.props,
    );
    expect(tree.root.findByType(Text).props.children).toBe('idle');

    act(() => {
      focusableNode.props.onFocus();
    });

    expect(tree.root.findByType(Text).props.children).toBe('focused');
    expect(mockWithTiming).toHaveBeenCalledWith(1.08, expect.any(Object));

    act(() => {
      focusableNode.props.onBlur();
    });
    expect(tree.root.findByType(Text).props.children).toBe('idle');
    act(() => tree.unmount());
  });

  it('clamps extreme focusScale and disables scale animation when Reduce Motion is active', () => {
    mockReducedMotion = true;
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TVFocusable focusScale={1.5}>
          <Text>Card</Text>
        </TVFocusable>,
      );
    });

    const focusableNode = tree.root.find(
      node => typeof node.props.onFocus === 'function' && 'isTVSelectable' in node.props,
    );
    act(() => {
      focusableNode.props.onFocus();
    });

    expect(mockWithTiming).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });

  it('keeps a focused control focusable if disabled while focused while blocking presses', () => {
    const onPress = jest.fn();
    let tree!: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(
        <TVFocusable onPress={onPress}>
          <Text>Action</Text>
        </TVFocusable>,
      );
    });

    act(() => {
      tree.root
        .find(node => typeof node.props.onFocus === 'function' && 'isTVSelectable' in node.props)
        .props.onFocus();
    });

    act(() => {
      tree.update(
        <TVFocusable disabled onPress={onPress}>
          <Text>Action</Text>
        </TVFocusable>,
      );
    });

    const focusableNode = tree.root.find(
      node => typeof node.props.onFocus === 'function' && 'isTVSelectable' in node.props,
    );
    expect(focusableNode.props.focusable).toBe(true);
    expect(focusableNode.props.isTVSelectable).toBe(true);
    expect(focusableNode.props.onPress).toBeUndefined();
    expect(onPress).not.toHaveBeenCalled();
    act(() => tree.unmount());
  });
});
