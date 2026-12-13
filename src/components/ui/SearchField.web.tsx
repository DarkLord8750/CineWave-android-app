import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, {forwardRef, useImperativeHandle, useRef} from 'react';
import {Pressable, TextInput, View} from 'react-native';
import {useM3Colors} from '../../theme/M3PaletteContext';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  onSubmit: (value: string) => void;
  onClear?: () => void;
  onFocusChange?: (focused: boolean) => void;
  placeholder?: string;
  nextFocusDown?: number | null;
  nextFocusUp?: number | null;
  nextFocusLeft?: number | null;
  nextFocusRight?: number | null;
  onNodeHandle?: (handle: number | null) => void;
  hasTVPreferredFocus?: boolean;
}

export interface SearchFieldRef {
  focus: () => void;
  blur: () => void;
  getNodeHandle: () => number | null;
}

export default forwardRef<SearchFieldRef, SearchFieldProps>(function SearchField(
  {
    value,
    onChangeText,
    onSubmit,
    onClear,
    onFocusChange,
    placeholder = 'Search',
  },
  ref,
) {
  const input = useRef<TextInput>(null);
  const c = useM3Colors();

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    blur: () => input.current?.blur(),
    getNodeHandle: () => null,
  }));

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        width: '100%',
        borderRadius: 20,
        backgroundColor: c.surfaceContainerHigh,
        paddingHorizontal: 14,
      }}>
      <MaterialCommunityIcons
        name="magnify"
        size={22}
        color={c.onSurfaceVariant}
        style={{marginRight: 10}}
      />
      <TextInput
        ref={input}
        accessibilityLabel={placeholder}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={() => onSubmit(value)}
        onFocus={() => onFocusChange?.(true)}
        onBlur={() => onFocusChange?.(false)}
        placeholder={placeholder}
        placeholderTextColor={c.onSurfaceVariant}
        returnKeyType="search"
        autoCorrect={false}
        autoCapitalize="none"
        selectionColor={c.primary}
        style={[
          {
            flex: 1,
            minHeight: 48,
            fontSize: 16,
            color: c.onSurface,
          },
          {outlineStyle: 'none'} as any,
        ]}
      />
      {!!value && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => {
            onChangeText('');
            onClear?.();
          }}
          style={{
            minHeight: 44,
            minWidth: 44,
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <MaterialCommunityIcons
            name="close"
            size={20}
            color={c.onSurfaceVariant}
          />
        </Pressable>
      )}
    </View>
  );
});
