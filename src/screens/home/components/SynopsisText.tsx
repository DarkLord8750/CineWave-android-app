import React from 'react';
import {StyleSheet, View} from 'react-native';
import AppText from '../../../components/ui/Text';
import {TVFocusable} from '../../../components/tv';
import {isTV} from '../../../lib/tv';

export default function SynopsisText({synopsis, expanded, onToggle}: {
  synopsis: string;
  expanded: boolean;
  onToggle: () => void;
}) {
  const expandable = synopsis.length > 240;
  const text = expandable && !expanded
    ? `${synopsis.slice(0, 240).trimEnd()}...`
    : synopsis;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <AppText role="labelSmallEmphasized" style={styles.eyebrow}>
          Synopsis
        </AppText>
        {expandable && !isTV ? (
          <AppText
            role="labelMediumEmphasized"
            accessibilityRole="button"
            accessibilityLabel={expanded ? 'Show less synopsis' : 'Read more synopsis'}
            accessibilityState={{expanded}}
            onPress={onToggle}
            style={styles.toggle}>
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
          <AppText role="bodyMedium" style={styles.body}>
            {text}
            <AppText role="bodyMedium" style={[styles.body, styles.inlineToggle]}>
              {expanded ? ' Show less' : ' Read more'}
            </AppText>
          </AppText>
        </TVFocusable>
      ) : (
        <AppText role="bodyMedium" style={styles.body}>
          {text}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderColor: 'rgba(255, 255, 255, 0.24)',
    borderCurve: 'continuous',
    borderRadius: 20,
    borderWidth: 1,
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 15,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  eyebrow: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  toggle: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  body: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 14.5,
    lineHeight: 22,
  },
  inlineToggle: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
