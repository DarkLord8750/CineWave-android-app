export const ActivityAction = {
  MANAGE_UNKNOWN_APP_SOURCES: 'android.settings.MANAGE_UNKNOWN_APP_SOURCES',
  APPLICATION_DETAILS_SETTINGS: 'android.settings.APPLICATION_DETAILS_SETTINGS',
} as const;

export const startActivityAsync = async () => ({resultCode: 0});
export default {ActivityAction, startActivityAsync};
