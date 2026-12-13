const appVersion = '5.7.0';

export const applicationName = 'CineWave';
export const applicationId = 'com.cinewave';
export const nativeApplicationVersion = appVersion;
export const nativeBuildVersion = '226';
export const getAndroidId = () => 'web-dev-browser';
export const getIosIdForVendorAsync = async () => 'web-dev-browser';

export default {
  applicationName,
  applicationId,
  nativeApplicationVersion,
  nativeBuildVersion,
  getAndroidId,
  getIosIdForVendorAsync,
};
