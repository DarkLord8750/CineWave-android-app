const path = require('path');
const {getDefaultConfig} = require('expo/metro-config');
const {withNativeWind} = require('nativewind/metro');

const baseConfig = getDefaultConfig(__dirname);
const baseGetTransformOptions = baseConfig.transformer?.getTransformOptions;
baseConfig.transformer = {
  ...baseConfig.transformer,
  getTransformOptions: async (entryPoints, options, getDependenciesOf) => {
    const base = baseGetTransformOptions
      ? await baseGetTransformOptions(entryPoints, options, getDependenciesOf)
      : {};
    return {
      ...base,
      transform: {
        ...base?.transform,
        inlineRequires: true,
      },
    };
  },
};
const windConfig = withNativeWind(baseConfig, {input: './src/global.css'});
const prevResolveRequest = windConfig.resolver?.resolveRequest;

const WEB_SHIMS = {
  'react-native-mmkv-storage': 'src/platform/web/shims/mmkvStorage.ts',
  '@notifee/react-native': 'src/platform/web/shims/notifee.ts',
  '@dr.pogodin/react-native-fs': 'src/platform/web/shims/reactNativeFs.ts',
  'react-native-google-cast': 'src/platform/web/shims/googleCast.ts',
  'react-native-webrtc': 'src/platform/web/shims/webrtc.ts',
  'react-native-orientation-locker':
    'src/platform/web/shims/orientationLocker.ts',
  'react-native-fullscreen-chz': 'src/platform/web/shims/fullscreenChz.ts',
  'react-native-volume-manager': 'src/platform/web/shims/volumeManager.ts',
  'react-native-bootsplash': 'src/platform/web/shims/bootsplash.ts',
  'react-native-image-colors': 'src/platform/web/shims/imageColors.ts',
  'react-native-edge-to-edge': 'src/platform/web/shims/edgeToEdge.ts',
  'react-native-permissions': 'src/platform/web/shims/permissions.ts',
  '@preeternal/react-native-cookie-manager':
    'src/platform/web/shims/cookieManager.ts',
  '@himanshu8443/react-native-apk-installer':
    'src/platform/web/shims/apkInstaller.ts',
  '@react-native-firebase/app': 'src/platform/web/shims/firebase.ts',
  '@react-native-firebase/analytics': 'src/platform/web/shims/firebase.ts',
  '@react-native-firebase/crashlytics': 'src/platform/web/shims/firebase.ts',
  '@expo/ui/jetpack-compose': 'src/platform/web/shims/jetpackCompose.ts',
  '@expo/ui/jetpack-compose/modifiers':
    'src/platform/web/shims/jetpackCompose.ts',
  'react-native-linear-gradient':
    'src/platform/web/shims/linearGradient.tsx',
  'react-native-video': 'src/platform/web/shims/video.tsx',
  'react-native-webview': 'src/platform/web/shims/webview.tsx',
  'expo-brightness': 'src/platform/web/shims/expoBrightness.ts',
  'expo-navigation-bar': 'src/platform/web/shims/expoNavigationBar.ts',
  'expo-intent-launcher': 'src/platform/web/shims/expoIntentLauncher.ts',
  'expo-camera': 'src/platform/web/shims/expoCamera.tsx',
  'expo-video-thumbnails': 'src/platform/web/shims/expoVideoThumbnails.ts',
  'expo-document-picker': 'src/platform/web/shims/expoDocumentPicker.ts',
  'expo-updates': 'src/platform/web/shims/expoUpdates.ts',
  'expo-sqlite': 'src/platform/web/shims/expoSqlite.ts',
  'expo-application': 'src/platform/web/shims/expoApplication.ts',
  'lottie-react-native': 'src/platform/web/shims/lottie.tsx',
  'react-native-haptic-feedback': 'src/platform/web/shims/hapticFeedback.ts',
};

const FIND_NODE_HANDLE_SHIM = path.resolve(
  __dirname,
  'src/platform/web/shims/findNodeHandle.ts',
);

windConfig.resolver = {
  ...windConfig.resolver,
  resolveRequest: (context, moduleName, platform) => {
    if (platform === 'web') {
      if (WEB_SHIMS[moduleName]) {
        return {
          filePath: path.resolve(__dirname, WEB_SHIMS[moduleName]),
          type: 'sourceFile',
        };
      }
      if (
        moduleName === 'react-native-web/dist/exports/findNodeHandle' ||
        moduleName === 'react-native-web/dist/cjs/exports/findNodeHandle' ||
        (moduleName.includes('exports/findNodeHandle') &&
          context.originModulePath?.includes('react-native-web'))
      ) {
        return {
          filePath: FIND_NODE_HANDLE_SHIM,
          type: 'sourceFile',
        };
      }
    }
    if (prevResolveRequest) {
      return prevResolveRequest(context, moduleName, platform);
    }
    return context.resolveRequest(context, moduleName, platform);
  },
};

module.exports = windConfig;
