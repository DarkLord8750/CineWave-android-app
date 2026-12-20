import {useSafeAreaInsets} from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import {StyleSheet, View} from 'react-native';
import SkeletonLoader from '../../../components/Skeleton';
import {TVFocusable} from '../../../components/tv';
import {useResponsiveLayout} from '../../../lib/layout/responsive';
import {isTV} from '../../../lib/tv/constants';
import {useM3Colors} from '../../../theme/M3PaletteContext';

const InfoSkeleton = ({onBack}: {onBack: () => void}) => {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  const layout = useResponsiveLayout();
  const twoColumn = layout.isTablet || isTV;
  const paddingX = layout.horizontalPadding;
  const backdropHeight = layout.backdropHeight;

  return (
    <View style={{backgroundColor: colors.background, flex: 1}}>
      <SkeletonLoader
        show
        height={backdropHeight}
        width="100%"
        marginVertical={0}
        style={{borderRadius: 0}}
      />

      <TVFocusable
        accessibilityLabel="Go back"
        accessibilityRole="button"
        hasTVPreferredFocus={isTV}
        borderRadius={22}
        onPress={onBack}
        style={[
          styles.backButton,
          {
            left: isTV ? paddingX : 16,
            top: isTV ? 28 : insets.top + 10,
          },
        ]}>
        <MaterialCommunityIcons
          name="arrow-left"
          color="#FFFFFF"
          size={22}
        />
      </TVFocusable>

      <View
        style={{
          alignSelf: 'center',
          width: '100%',
          maxWidth: isTV ? layout.tvContentMaxWidth : layout.detailMaxWidth,
          paddingHorizontal: paddingX,
          paddingTop: twoColumn ? 24 : 18,
          gap: 16,
        }}>
        <View
          style={{
            flexDirection: twoColumn ? 'row' : 'column',
            gap: twoColumn ? 28 : 16,
          }}>
          <View style={{flex: twoColumn ? 1.05 : undefined, gap: 12}}>
            <SkeletonLoader
              show
              height={32}
              width="68%"
              marginVertical={0}
              style={{borderRadius: 10}}
            />
            <View style={{flexDirection: 'row', gap: 8}}>
              <SkeletonLoader show height={22} width={64} marginVertical={0} style={{borderRadius: 999}} />
              <SkeletonLoader show height={22} width={52} marginVertical={0} style={{borderRadius: 999}} />
              <SkeletonLoader show height={22} width={78} marginVertical={0} style={{borderRadius: 999}} />
            </View>
            <SkeletonLoader show height={14} width="100%" marginVertical={0} style={{borderRadius: 6}} />
            <SkeletonLoader show height={14} width="92%" marginVertical={0} style={{borderRadius: 6}} />
            <SkeletonLoader show height={14} width="74%" marginVertical={0} style={{borderRadius: 6}} />
            <View style={{flexDirection: 'row', gap: 10, marginTop: 6}}>
              <SkeletonLoader show height={46} width={156} marginVertical={0} style={{borderRadius: 999}} />
              <SkeletonLoader show height={46} width={46} marginVertical={0} style={{borderRadius: 23}} />
              <SkeletonLoader show height={46} width={46} marginVertical={0} style={{borderRadius: 23}} />
            </View>
          </View>

          <View style={{flex: twoColumn ? 0.95 : undefined, gap: 10}}>
            <SkeletonLoader show height={20} width={132} marginVertical={0} style={{borderRadius: 6}} />
            <SkeletonLoader show height={72} width="100%" marginVertical={0} style={{borderRadius: 14}} />
            <SkeletonLoader show height={72} width="100%" marginVertical={0} style={{borderRadius: 14}} />
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  backButton: {
    alignItems: 'center',
    backgroundColor: 'rgba(14, 14, 18, 0.72)',
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    height: 44,
    justifyContent: 'center',
    position: 'absolute',
    width: 44,
  },
});

export default InfoSkeleton;
