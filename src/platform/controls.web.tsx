import React, {createContext, useContext} from 'react';
import {
  ActivityIndicator,
  Switch as NativeSwitch,
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

const HostAccessibilityContext = createContext<string | undefined>(undefined);

type HostProps = ViewProps & {
  matchContents?: boolean | {vertical?: boolean};
  colorScheme?: string;
  seedColor?: string;
};

export const Host = ({
  children,
  style,
  pointerEvents,
  accessibilityLabel,
}: HostProps) => (
  <HostAccessibilityContext.Provider value={accessibilityLabel}>
    <View pointerEvents={pointerEvents} style={style}>
      {children}
    </View>
  </HostAccessibilityContext.Provider>
);

type SwitchProps = {
  value: boolean;
  enabled?: boolean;
  onCheckedChange?: (value: boolean) => void;
  colors?: Record<string, string>;
};

export const Switch = ({
  value,
  enabled = true,
  onCheckedChange,
  colors = {},
}: SwitchProps) => (
  <NativeSwitch
    value={value}
    disabled={!enabled}
    onValueChange={onCheckedChange}
    trackColor={{
      true: colors.checkedTrackColor ?? '#0A84FF',
      false: colors.uncheckedTrackColor ?? 'rgba(148, 163, 184, 0.3)',
    }}
    thumbColor={
      value
        ? colors.checkedThumbColor ?? '#FFFFFF'
        : colors.uncheckedThumbColor ?? '#E2E8F0'
    }
  />
);

export const LoadingIndicator = ({
  color,
  modifiers,
}: {
  color?: string;
  modifiers?: ViewStyle[];
}) => <ActivityIndicator color={color ?? '#0A84FF'} style={modifiers} />;

type SliderProps = {
  value: number;
  min?: number;
  max?: number;
  steps?: number;
  enabled?: boolean;
  colors?: Record<string, string>;
  modifiers?: StyleProp<ViewStyle>[];
  accessibilityLabel?: string;
  onValueChange: (value: number) => void;
  onValueChangeFinished?: (value: number) => void;
};

export function Slider({
  value,
  min = 0,
  max = 1,
  steps = 0,
  enabled = true,
  colors = {},
  modifiers,
  accessibilityLabel,
  onValueChange,
  onValueChangeFinished,
}: SliderProps) {
  const hostLabel = useContext(HostAccessibilityContext);
  const stepValue =
    steps > 0 ? Math.max(0.0001, (max - min) / (steps + 1)) : 'any';

  return (
    <View
      style={[
        {
          minHeight: 36,
          width: '100%',
          justifyContent: 'center',
        },
        modifiers as StyleProp<ViewStyle>,
      ]}>
      {React.createElement('input', {
        type: 'range',
        'aria-label': accessibilityLabel || hostLabel,
        min,
        max,
        step: stepValue,
        value: Number.isFinite(value) ? value : min,
        disabled: !enabled,
        onChange: (e: any) => {
          const next = Number(e?.target?.value);
          if (Number.isFinite(next)) {
            onValueChange(next);
          }
        },
        onMouseUp: (e: any) => {
          const next = Number(e?.currentTarget?.value);
          if (Number.isFinite(next)) {
            onValueChangeFinished?.(next);
          }
        },
        onTouchEnd: (e: any) => {
          const next = Number(e?.currentTarget?.value);
          if (Number.isFinite(next)) {
            onValueChangeFinished?.(next);
          }
        },
        style: {
          width: '100%',
          accentColor: colors.activeTrackColor || '#0A84FF',
          cursor: enabled ? 'pointer' : 'not-allowed',
        },
      })}
    </View>
  );
}
