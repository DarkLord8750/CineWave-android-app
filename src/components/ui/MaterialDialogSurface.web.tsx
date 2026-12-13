import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useM3Colors} from '../../theme/M3PaletteContext';

interface MaterialDialogSurfaceProps {
  visible: boolean;
  children: React.ReactNode;
  dismissible?: boolean;
  onDismiss: () => void;
  style?: ViewStyle;
}

export default function MaterialDialogSurface({
  visible,
  children,
  dismissible = true,
  onDismiss,
  style,
}: MaterialDialogSurfaceProps) {
  const c = useM3Colors();
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (dismissible) onDismiss();
      }}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0, 0, 0, 0.72)',
          justifyContent: 'center',
          alignItems: 'center',
          paddingHorizontal: 20,
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 12,
        }}>
        <Pressable
          accessible={false}
          style={StyleSheet.absoluteFill}
          onPress={() => {
            if (dismissible) onDismiss();
          }}
        />
        <View
          accessibilityViewIsModal
          style={[
            {
              backgroundColor: c.surfaceContainerHigh,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: c.outlineVariant,
              padding: 24,
              width: '100%',
              maxWidth: 440,
              maxHeight: '90%',
            },
            style,
          ]}>
          {children}
        </View>
      </View>
    </Modal>
  );
}
