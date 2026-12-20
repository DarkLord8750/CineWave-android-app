import React from 'react';
import { StyleSheet, View } from 'react-native';
import StreamLoader from '../../../ui/StreamLoader';
import { styles } from './styles';

interface LoaderProps {
  color?: string;
}

export const Loader = ({ color }: LoaderProps) => {
  return (
    <View style={styles.container} pointerEvents="none">
      <View style={loaderStyles.badge}>
        <StreamLoader color={color || '#FFFFFF'} size={42} strokeWidth={3} />
      </View>
    </View>
  );
};

const loaderStyles = StyleSheet.create({
  badge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 12, 16, 0.62)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
});
