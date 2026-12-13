import React from 'react';
import {View} from 'react-native';

export const CameraView = ({style}: {style?: any}) =>
  React.createElement(View, {style});

export const useCameraPermissions = () => [
  {granted: false, canAskAgain: false, status: 'denied'},
  async () => ({granted: false, canAskAgain: false, status: 'denied'}),
] as const;

export default {CameraView, useCameraPermissions};
