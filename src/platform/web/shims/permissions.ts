export const RESULTS = {
  UNAVAILABLE: 'unavailable',
  DENIED: 'denied',
  BLOCKED: 'blocked',
  GRANTED: 'granted',
  LIMITED: 'limited',
} as const;

export const PERMISSIONS = {
  ANDROID: {
    POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
    CAMERA: 'android.permission.CAMERA',
  },
  IOS: {
    CAMERA: 'ios.permission.CAMERA',
  },
} as const;

export const check = async () => RESULTS.UNAVAILABLE;
export const request = async () => RESULTS.UNAVAILABLE;
export const openSettings = async () => undefined;

export default {
  RESULTS,
  PERMISSIONS,
  check,
  request,
  openSettings,
};
