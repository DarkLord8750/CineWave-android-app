export const EventType = {
  UNKNOWN: -1,
  DISMISSED: 0,
  PRESS: 1,
  ACTION_PRESS: 2,
  DELIVERED: 3,
  APP_BLOCKED: 4,
  CHANNEL_BLOCKED: 5,
  CHANNEL_GROUP_BLOCKED: 6,
  TRIGGER_NOTIFICATION_CREATED: 7,
  FG_ALREADY_EXIST: 8,
} as const;

export const AndroidImportance = {
  NONE: 0,
  MIN: 1,
  LOW: 2,
  DEFAULT: 3,
  HIGH: 4,
} as const;

export const AndroidGroupAlertBehavior = {
  ALL: 0,
  SUMMARY: 1,
  CHILDREN: 2,
} as const;

export const AndroidForegroundServiceType = {
  FOREGROUND_SERVICE_TYPE_DATA_SYNC: 1,
  FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK: 2,
} as const;

export const AndroidLaunchActivityFlag = {
  SINGLE_TOP: 0,
} as const;

export const AndroidStyle = {
  BIGPICTURE: 0,
  BIGTEXT: 1,
  INBOX: 2,
  MESSAGING: 3,
} as const;

export const AuthorizationStatus = {
  NOT_DETERMINED: -1,
  DENIED: 0,
  AUTHORIZED: 1,
  PROVISIONAL: 2,
} as const;

export const AndroidColor = {
  BLUE: '#0A84FF',
} as const;

const notifeeStub = {
  requestPermission: async () => ({
    authorizationStatus: AuthorizationStatus.DENIED,
  }),
  getNotificationSettings: async () => ({
    authorizationStatus: AuthorizationStatus.DENIED,
  }),
  createChannel: async (channel: {id: string}) => channel.id,
  displayNotification: async (options?: {id?: string}) =>
    options?.id || 'web-notification',
  cancelNotification: async () => undefined,
  onForegroundEvent: () => () => undefined,
  onBackgroundEvent: () => undefined,
  registerForegroundService: () => undefined,
  stopForegroundService: async () => undefined,
  openBatteryOptimizationSettings: async () => undefined,
  isBatteryOptimizationEnabled: async () => false,
  openNotificationSettings: async () => undefined,
  getInitialNotification: async () => null,
};

export default notifeeStub;
