import React from 'react';
import {ScrollView, View} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import {useM3Colors} from '../theme/M3PaletteContext';
import {isLightHex} from '../theme/seeds';
import {useTVFocusBorderColor} from '../lib/tv/useTVFocusBorderColor';
import {EpisodeRange} from '../lib/utils/episodeRanges';
import {TVFocusable} from './tv';
import Text from './ui/Text';

export interface ResumeTarget {
  mode: 'resume' | 'next' | 'start';
  title: string;
  /** Season label shown before the title, when it differs from the open one. */
  seasonTitle?: string;
  /** Watched fraction, 0 to 1. */
  progress?: number;
  /** Seconds left, for the "left" label. */
  remainingSeconds?: number;
}

const HEADINGS: Record<ResumeTarget['mode'], string> = {
  resume: 'Resume',
  next: 'Up next',
  start: 'Start watching',
};

const formatRemaining = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes}m left`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m left` : `${hours}h left`;
};

/** Wide primary button at the top of the episode list. */
export const EpisodeResumeCard = React.forwardRef<
  View,
  {target: ResumeTarget; onPress: () => void}
>(({target, onPress}, ref) => {
  const colors = useM3Colors();
  const isLight = isLightHex(colors.background);
  const focusBorderColor = useTVFocusBorderColor();
  const cardBg = isLight ? '#141418' : 'rgba(255, 255, 255, 0.96)';
  const cardFg = isLight ? '#FFFFFF' : '#000000';
  const cardMuted = isLight ? 'rgba(255, 255, 255, 0.68)' : 'rgba(0, 0, 0, 0.62)';
  const cardDivider = isLight ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.14)';
  const details = [
    target.seasonTitle,
    target.title,
    target.mode === 'resume' && target.remainingSeconds
      ? formatRemaining(target.remainingSeconds)
      : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <TVFocusable
      ref={ref}
      accessibilityRole="button"
      accessibilityLabel={`${HEADINGS[target.mode]} ${details}`}
      borderRadius={999}
      focusScale={1.02}
      focusBorderColor={focusBorderColor}
      onPress={onPress}
      style={{
        backgroundColor: cardBg,
        borderCurve: 'continuous',
        borderRadius: 999,
        elevation: 10,
        marginBottom: 14,
        overflow: 'hidden',
        shadowColor: '#000000',
        shadowOffset: {width: 0, height: 8},
        shadowOpacity: isLight ? 0.18 : 0.32,
        shadowRadius: 16,
      }}>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          gap: 14,
          minHeight: 62,
          paddingHorizontal: 22,
          paddingVertical: 12,
        }}>
        <MaterialCommunityIcons
          name={target.mode === 'next' ? 'skip-next' : 'play'}
          size={26}
          color={cardFg}
        />
        <View
          style={{
            backgroundColor: cardDivider,
            height: 28,
            width: 1,
          }}
        />
        <View style={{flex: 1}}>
          <Text
            role="titleMedium"
            style={{
              color: cardFg,
              fontSize: 17,
              fontWeight: '700',
              letterSpacing: -0.2,
            }}>
            {HEADINGS[target.mode]}
          </Text>
          {details ? (
            <Text
              role="bodySmall"
              numberOfLines={1}
              style={{
                color: cardMuted,
                fontSize: 13.5,
                marginTop: 1,
              }}>
              {details}
            </Text>
          ) : null}
        </View>
      </View>
      {target.mode === 'resume' && target.progress !== undefined && (
        <View
          style={{
            backgroundColor: isLight
              ? 'rgba(255, 255, 255, 0.22)'
              : 'rgba(0, 0, 0, 0.08)',
            height: 3,
          }}>
          <View
            style={{
              backgroundColor: isLight
                ? 'rgba(255, 255, 255, 0.88)'
                : 'rgba(0, 0, 0, 0.38)',
              height: 3,
              width: `${Math.min(100, Math.max(2, target.progress * 100))}%`,
            }}
          />
        </View>
      )}
    </TVFocusable>
  );
});

/** Row of chips that picks which block of 50 episodes the list shows. */
export const EpisodeRangeChips: React.FC<{
  ranges: EpisodeRange[];
  selectedStart: number;
  onSelect: (range: EpisodeRange) => void;
}> = ({ranges, selectedStart, onSelect}) => {
  const colors = useM3Colors();
  const focusBorderColor = useTVFocusBorderColor();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{gap: 8, paddingVertical: 4}}
      style={{marginTop: 8}}>
      {ranges.map(range => {
        const selected = range.start === selectedStart;
        const label = `${range.start + 1}–${range.end}`;
        return (
          <TVFocusable
            key={range.start}
            accessibilityRole="button"
            accessibilityLabel={`Episodes ${label}`}
            accessibilityState={{selected}}
            borderRadius={999}
            focusScale={1}
            focusBorderColor={focusBorderColor}
            onPress={() => onSelect(range)}
            style={{
              backgroundColor: selected
                ? colors.primary
                : colors.surfaceContainerHigh,
              borderColor: selected ? 'transparent' : colors.outlineVariant,
              borderCurve: 'continuous',
              borderRadius: 999,
              borderWidth: 1,
              paddingHorizontal: 16,
              paddingVertical: 8,
            }}>
            <Text
              role="labelLarge"
              style={{
                color: selected
                  ? colors.onPrimary
                  : colors.onSurfaceVariant,
                fontWeight: selected ? '600' : '400',
              }}>
              {label}
            </Text>
          </TVFocusable>
        );
      })}
    </ScrollView>
  );
};
