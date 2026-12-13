export const updateId = null;
export const channel = 'web-dev';
export const runtimeVersion = 'web-dev';
export const isEnabled = false;
export const isEmergencyLaunch = false;
export const manifest = {};
export const checkForUpdateAsync = async () => ({isAvailable: false});
export const fetchUpdateAsync = async () => ({isNew: false});
export const reloadAsync = async () => {
  const win = (globalThis as {window?: {location?: {reload?: () => void}}}).window;
  win?.location?.reload?.();
};

export default {
  updateId,
  channel,
  runtimeVersion,
  isEnabled,
  isEmergencyLaunch,
  manifest,
  checkForUpdateAsync,
  fetchUpdateAsync,
  reloadAsync,
};
