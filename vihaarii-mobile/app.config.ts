import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_ENV = process.env.APP_ENV ?? 'development';
const IS_PROD = APP_ENV === 'production';
const IS_PREVIEW = APP_ENV === 'preview';

const appName = IS_PROD ? 'Vihaarii' : IS_PREVIEW ? 'Vihaarii (Preview)' : 'Vihaarii (Dev)';
const bundleIdentifier = IS_PROD
  ? 'com.vihaarii.mobile'
  : IS_PREVIEW
  ? 'com.vihaarii.mobile.preview'
  : 'com.vihaarii.mobile.dev';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: appName,
  slug: 'vihaarii-mobile',
  version: '1.0.0',
  scheme: 'vihaarii',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier,
    infoPlist: {
      NSLocationWhenInUseUsageDescription:
        'Vihaarii uses your location only while you explore nearby places on screen.',
    },
  },
  android: {
    package: bundleIdentifier,
    adaptiveIcon: {
      backgroundColor: '#EEF9F1',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: true,
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  plugins: [
    'expo-router',
    'expo-image',
    'expo-font',
    'expo-sqlite',
    'expo-secure-store',
    [
      'expo-location',
      {
        locationWhenInUsePermission:
          'Vihaarii uses your location only while you explore nearby places on screen.',
      },
    ],
    [
      'expo-notifications',
      {
        color: '#0D3B2E',
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appEnv: APP_ENV,
    demoModeEnabled: !IS_PROD,
  },
});
