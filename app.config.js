import 'dotenv/config';

export default {
  expo: {
    name: "Micro-Adventure Route Planner",
    slug: "micro-adventure-planner",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#ffffff"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.yourcompany.microadventureplanner",
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "This app needs location access to find nearby places and navigate your adventure route.",
        NSLocationAlwaysAndWhenInUseUsageDescription: "This app needs location access to track your progress during navigation.",
        NSLocationAlwaysUsageDescription: "This app needs location access to track your progress during navigation even when the app is in the background."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FFFFFF"
      },
      package: "com.yourcompany.microadventureplanner",
      permissions: [
        "ACCESS_FINE_LOCATION",
        "ACCESS_COARSE_LOCATION",
        "ACCESS_BACKGROUND_LOCATION"
      ]
    },
    web: {
      favicon: "./assets/favicon.png",
      bundler: "metro"
    },
    plugins: [
      "expo-location",
      "expo-notifications"
    ],
    extra: {
      googlePlacesApiKey: process.env.EXPO_PUBLIC_GOOGLE_PLACES_API_KEY,
      googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY,
      eas: {
        projectId: "your-project-id-here"
      }
    }
  }
};
