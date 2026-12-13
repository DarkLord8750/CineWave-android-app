import React, {useState} from 'react';
import {Image, StyleSheet, Text, View} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useM3Colors} from '../../../theme/M3PaletteContext';
import {isTV} from '../../../lib/tv';
import {TVFocusable} from '../../../components/tv';
import {useTVFocusBorderColor} from '../../../lib/tv/useTVFocusBorderColor';

export interface DetailsHeroProps {
  title: string;
  backgroundImage: string;
  posterLike: boolean;
  backdropReady: boolean;
  hasArtwork: boolean;
  synopsis?: string;
  subtitleRow?: React.ReactNode;
  onBack: () => void;
  onTitleLayout?: (height: number) => void;
}

export default function DetailsHero({
  title,
  backgroundImage,
  backdropReady,
  hasArtwork,
  synopsis,
  subtitleRow,
  onBack,
  onTitleLayout,
}: DetailsHeroProps) {
  const insets = useSafeAreaInsets();
  const colors = useM3Colors();
  const focusBorderColor = useTVFocusBorderColor();
  const [readMore, setReadMore] = useState(false);

  return (
    <>
      <View className="absolute h-[340px] w-full">
        {(backdropReady || !hasArtwork) && !!backgroundImage ? (
          <Image
            source={{uri: backgroundImage}}
            className="h-[340px] w-full"
            resizeMode="cover"
            resizeMethod="resize"
          />
        ) : null}
      </View>
      <View className="relative h-[340px] w-full">
        <LinearGradient
          colors={['rgba(0,0,0,0.44)', 'rgba(0,0,0,0.10)', 'rgba(0,0,0,0.62)', colors.background]}
          locations={[0, 0.28, 0.68, 1]}
          className="absolute h-full w-full"
        />
        <TVFocusable
          hasTVPreferredFocus={isTV}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          borderRadius={22}
          focusScale={1.1}
          focusBorderColor={focusBorderColor}
          onPress={onBack}
          style={{
            alignItems: 'center',
            backgroundColor: 'rgba(20, 20, 22, 0.74)',
            borderColor: 'rgba(255, 255, 255, 0.18)',
            borderCurve: 'continuous',
            borderRadius: 22,
            borderWidth: StyleSheet.hairlineWidth,
            height: 44,
            justifyContent: 'center',
            marginLeft: isTV ? 24 : 18,
            marginTop: isTV ? 24 : insets.top + 10,
            width: 44,
          }}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color="#FFFFFF"
          />
        </TVFocusable>
        <View
          className="absolute bottom-3 right-0 w-full px-5"
          onLayout={event => {
            onTitleLayout?.(event.nativeEvent.layout.height);
          }}>
          <Text
            style={{
              color: colors.onSurfaceVariant,
              fontSize: 10.5,
              fontWeight: '700',
              letterSpacing: 1.8,
              marginBottom: 4,
              textTransform: 'uppercase',
            }}>
            Offline Library
          </Text>
          <Text
            className="text-3xl font-bold capitalize"
            style={{color: colors.onBackground}}>
            {title}
          </Text>
          {subtitleRow}
        </View>
      </View>

      {synopsis ? (
        <View className="px-5 pt-2 pb-4" style={{backgroundColor: colors.background}}>
          <View>
            <Text
              className="text-sm leading-5"
              style={{color: colors.onSurfaceVariant}}>
              {synopsis.length > 240 && !readMore
                ? `${synopsis.slice(0, 240)}...`
                : synopsis}
            </Text>
            {synopsis.length > 240 ? (
              <TVFocusable
                accessibilityRole="button"
                accessibilityLabel={
                  readMore ? 'Show less synopsis' : 'Read more synopsis'
                }
                onPress={() => setReadMore(value => !value)}
                borderRadius={8}
                focusScale={1.05}
                focusBorderColor={focusBorderColor}
                style={{
                  paddingVertical: 6,
                  paddingHorizontal: 4,
                  alignSelf: 'flex-start',
                }}>
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: 14,
                    fontWeight: '700',
                  }}>
                  {readMore ? 'Show less' : 'Read more'}
                </Text>
              </TVFocusable>
            ) : null}
          </View>
        </View>
      ) : null}
    </>
  );
}
