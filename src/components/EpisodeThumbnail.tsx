import Ionicons from '@expo/vector-icons/Ionicons';
import React, {useEffect, useState} from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {useM3Colors} from '../theme/M3PaletteContext';

export default function EpisodeThumbnail({
  uri,
  accentColor,
  onError,
}: {
  uri?: string;
  accentColor: string;
  onError?: () => void;
}) {
  const colors = useM3Colors();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);

  return uri && !failed ? (
    <Image
      source={{uri}}
      resizeMode="cover"
      resizeMethod="resize"
      onError={() => {
        setFailed(true);
        onError?.();
      }}
      style={{
        borderColor: 'rgba(255, 255, 255, 0.10)',
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        height: 62,
        width: 106,
      }}
    />
  ) : (
    <View
      className="items-center justify-center"
      style={{
        backgroundColor: colors.surfaceContainerHigh,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderCurve: 'continuous',
        borderRadius: 10,
        borderWidth: StyleSheet.hairlineWidth,
        height: 62,
        width: 106,
      }}>
      <Ionicons name="play-circle-outline" size={30} color={accentColor} />
    </View>
  );
}
