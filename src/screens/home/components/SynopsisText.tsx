import React from 'react';
import {View} from 'react-native';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv';
import {useM3Colors} from '../../../theme/M3PaletteContext';

export default function SynopsisText({synopsis, expanded, onToggle}: {
  synopsis: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const colors = useM3Colors();
  const expandable = synopsis.length > 240;
  const text = expandable && !expanded
    ? `${synopsis.slice(0, 240).trimEnd()}...`
    : synopsis;

  return (
    <View style={{marginTop: 4}}>
      <View
        style={{
          alignItems: 'center',
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginBottom: 2,
        }}>
        <AppText
          role="labelSmallEmphasized"
          style={{
            color: colors.onSurfaceVariant,
            letterSpacing: 0.6,
            textTransform: 'uppercase',
          }}>
          Synopsis
        </AppText>
        {expandable && !isTV ? (
          <AppText
            role="labelMediumEmphasized"
            accessibilityRole="button"
            accessibilityLabel={expanded ? 'Show less synopsis' : 'Read more synopsis'}
            accessibilityState={{expanded}}
            onPress={onToggle}
            style={{color: colors.primary, fontWeight: '700'}}>
            {expanded ? 'Show less' : 'Read more'}
          </AppText>
        ) : null}
      </View>
      {isTV && expandable ? (
        <TVFocusable
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Show less synopsis' : 'Read more synopsis'}
          accessibilityState={{expanded}}>
          <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant, lineHeight: 21}}>
            {text}
            <AppText role="bodyMedium" style={{color: colors.primary, fontWeight: '700', lineHeight: 21}}>
              {expanded ? ' Show less' : ' Read more'}
            </AppText>
          </AppText>
        </TVFocusable>
      ) : (
        <AppText role="bodyMedium" style={{color: colors.onSurfaceVariant, lineHeight: 21}}>
          {text}
        </AppText>
      )}
    </View>
  );
}
