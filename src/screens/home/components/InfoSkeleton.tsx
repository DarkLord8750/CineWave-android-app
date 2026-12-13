import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import {View} from 'react-native';
import SkeletonLoader from '../../../components/Skeleton';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv/constants';
import {useM3Colors} from '../../../theme/M3PaletteContext';

const InfoSkeleton = ({onBack}: {onBack: () => void}) => {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  return (
  <View style={{backgroundColor: colors.background, flex: 1}}>
    <SkeletonLoader
      show
      height={340}
      width="100%"
      marginVertical={0}
      style={{borderRadius: 0}}
    />
    <TVFocusable
      accessibilityLabel="Go back"
      accessibilityRole="button"
      hasTVPreferredFocus={isTV}
      borderRadius={24}
      onPress={onBack}
      style={{
        borderRadius: 24,
        alignItems: 'center',
        height: 48,
        justifyContent: 'center',
        left: 10,
        position: 'absolute',
        top: isTV ? 36 : insets.top + 12,
        width: 48,
      }}>
      <MaterialCommunityIcons name="arrow-left" color={colors.onBackground} size={28} />
    </TVFocusable>
    <View style={{gap: 12, paddingHorizontal: 20, paddingTop: 14}}>
      <SkeletonLoader show height={16} width="100%" marginVertical={0} />
      <SkeletonLoader show height={16} width="88%" marginVertical={0} />
      <SkeletonLoader show height={48} width="100%" marginVertical={6} />
      <SkeletonLoader show height={52} width="100%" marginVertical={2} />
      <SkeletonLoader show height={46} width="100%" marginVertical={0} />
    </View>
  </View>
  );
};

export default InfoSkeleton;
