import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "WinterLink",
  slug: "sheltergraph",
  scheme: "sheltergraph",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/icon.png",
  userInterfaceStyle: "automatic",
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.crunchhack.sheltergraph",
  },
  android: {
    package: "com.crunchhack.sheltergraph",
    permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
    blockedPermissions: [
      "android.permission.ACCESS_BACKGROUND_LOCATION",
      "android.permission.FOREGROUND_SERVICE_LOCATION",
      "android.permission.RECORD_AUDIO",
      "android.permission.SYSTEM_ALERT_WINDOW",
    ],
    adaptiveIcon: {
      backgroundColor: "#F5EFE4",
      foregroundImage: "./assets/android-icon-foreground.png",
      backgroundImage: "./assets/android-icon-background.png",
      monochromeImage: "./assets/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/favicon.png",
  },
  plugins: [
    "expo-router",
    "expo-web-browser",
    "expo-secure-store",
    "expo-font",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#F5EFE4",
        image: "./assets/splash-icon.png",
      },
    ],
    [
      "expo-location",
      {
        locationWhenInUsePermission:
          "WinterLink uses your location only while the app is open, to find nearby shelters.",
        isAndroidBackgroundLocationEnabled: false,
      },
    ],
    "expo-localization",
    "@maplibre/maplibre-react-native",
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    ...config.extra,
    nativeMapsConfigured: true,
    useMocks: process.env.EXPO_PUBLIC_USE_MOCKS ?? "true",
    enableDevPanel: process.env.EXPO_PUBLIC_ENABLE_DEV_PANEL ?? "true",
    enableMap: process.env.EXPO_PUBLIC_ENABLE_MAP ?? "true",
    mapProvider: process.env.EXPO_PUBLIC_MAP_PROVIDER ?? "maplibre",
    mapStyleUrl:
      process.env.EXPO_PUBLIC_MAP_STYLE_URL ?? "https://tiles.openfreemap.org/styles/liberty",
    defaultRegion: process.env.EXPO_PUBLIC_DEFAULT_REGION ?? "28.6448,77.2167,0.08,0.08",
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? "4d7e0311-9197-4829-9873-ba83dc0735d1",
    },
  },
});
