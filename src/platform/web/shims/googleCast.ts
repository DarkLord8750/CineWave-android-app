import React from 'react';
import {View} from 'react-native';

export const CastState = {
  NO_DEVICES_AVAILABLE: 'NO_DEVICES_AVAILABLE',
  NOT_CONNECTED: 'NOT_CONNECTED',
  CONNECTING: 'CONNECTING',
  CONNECTED: 'CONNECTED',
} as const;

export const useCastDevice = () => null;
export const useDevices = () => [] as any[];
export const useRemoteMediaClient = () => null;
export const useCastState = () => CastState.NO_DEVICES_AVAILABLE;
export const CastButton = (_props: Record<string, unknown>) =>
  React.createElement(View, {style: {width: 0, height: 0}});

const CastContext = {
  showCastDialog: async () => false,
  getCastState: async () => CastState.NO_DEVICES_AVAILABLE,
  getSessionManager: () => ({
    getCurrentCastSession: async () => null,
    endCurrentSession: async () => undefined,
    onSessionStarted: () => ({remove: () => undefined}),
    onSessionEnded: () => ({remove: () => undefined}),
  }),
};

const GoogleCast = {
  getCastState: async () => CastState.NO_DEVICES_AVAILABLE,
  getSessionManager: () => CastContext.getSessionManager(),
  getDiscoveryManager: () => ({
    startDiscovery: async () => undefined,
    stopDiscovery: async () => undefined,
    onDevicesUpdated: () => ({remove: () => undefined}),
  }),
  showCastDialog: async () => false,
  showExpandedControls: () => undefined,
};

export {CastContext};
export default GoogleCast;
