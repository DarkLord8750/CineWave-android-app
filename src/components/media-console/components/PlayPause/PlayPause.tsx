// @ts-nocheck
import React, {createRef} from 'react';
import {Platform, TouchableHighlight, View} from 'react-native';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import {controlForegroundColor} from '../../../../lib/player/controlStyle';
import {Control} from '../Control';
import {NullControl} from '../NullControl';
import type {VideoAnimations} from '../../types';
import {styles} from './styles';
import {Loader} from '../Loader';

export const playPauseRef = createRef<TouchableHighlight>();

interface PlayPauseProps {
  animations: VideoAnimations;
  disablePlayPause: boolean;
  paused: boolean;
  buffering: boolean;
  togglePlayPause: () => void;
  resetControlTimeout: () => void;
  showControls: boolean;
  primaryColor: string;
  controlScale?: number;
  controlOpacity?: number;
}

// The rewind/forward buttons live in their own layer (see SeekControls) so the
// double-tap seek animation stays visible while the controls are hidden.
export const PlayPause = ({
  animations: {AnimatedView, ...animations},
  disablePlayPause,
  paused,
  buffering,
  togglePlayPause,
  resetControlTimeout,
  showControls,
  primaryColor,
  controlScale = 1,
  controlOpacity = 1,
}: PlayPauseProps) => {
  const animatedStyles = {
    zIndex: 99999,
  };

  if (disablePlayPause && !buffering) {
    return <NullControl />;
  }

  return (
    <>
      {buffering ? (
        // Keep the buffering spinner independent of controlsOpacity so mid-stream
        // buffering stays visible even when the controls are auto-hidden.
        <View
          pointerEvents="none"
          style={[styles.container, animatedStyles]}>
          <Loader color={primaryColor} />
        </View>
      ) : null}
      {!disablePlayPause ? (
        <AnimatedView
          pointerEvents={showControls ? 'box-none' : 'none'}
          style={[
            styles.container,
            animatedStyles,
            animations.controlsOpacity,
            buffering ? {opacity: 0} : undefined,
          ]}>
          <Control
            disabled={!showControls || buffering}
            callback={togglePlayPause}
            resetControlTimeout={resetControlTimeout}
            style={styles.playContainer}
            controlRef={playPauseRef}
            {...(Platform.isTV ? {hasTVPreferredFocus: showControls} : {})}>
            <View
              style={{
                width: Math.round((Platform.isTV ? 84 : 74) * controlScale),
                height: Math.round((Platform.isTV ? 84 : 74) * controlScale),
                borderRadius: Math.round((Platform.isTV ? 42 : 37) * controlScale),
                backgroundColor: 'rgba(12, 12, 16, 0.54)',
                borderWidth: 1,
                borderColor: 'rgba(255, 255, 255, 0.18)',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <MaterialIcons
                name={paused ? 'play-arrow' : 'pause'}
                size={Math.round(50 * controlScale)}
                color={controlForegroundColor(controlOpacity)}
                style={paused ? {marginLeft: Math.round(3 * controlScale)} : undefined}
              />
            </View>
          </Control>
        </AnimatedView>
      ) : null}
    </>
  );
};
