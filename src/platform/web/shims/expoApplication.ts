import rootPackage from '../../../../package.json';

const appVersion = rootPackage.version || '6.0.1';

export const applicationName = 'CineWave';
export const applicationId = 'com.cinewave';
export const nativeApplicationVersion = appVersion;
export const nativeBuildVersion = '229';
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
