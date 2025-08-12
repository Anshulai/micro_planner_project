# Micro-Adventure Route Planner

A React Native application built with TypeScript that allows users to create milestone-based routes, provides intelligent route optimization, and offers real-time navigation with timeline tracking.

## Features

- **Clean minimalist UI**: Centered layout and clean typography
- **Route Planning**: Add multiple stops between start and destination points
- **Route Optimization**: Intelligent route planning using TSP algorithms
- **Real-time Navigation**: GPS tracking with milestone completion detection
- **Timeline Visualization**: Interactive timeline showing route progress
- **Offline Support**: Local storage for routes and offline functionality
- **Cross-platform**: Works on iOS, Android, and Web

## Tech Stack

- **React Native** with Expo
- **TypeScript** for type safety
- **Zustand** for state management
- **Expo Location** for GPS functionality
- **Expo Notifications** for milestone alerts
- **React Native Maps** for native map integration
- **AsyncStorage** for local data persistence

## Dependencies

This project uses the following key libraries (see package.json for the full list and exact versions):

- Expo SDK (app runtime): expo, expo-router, expo-splash-screen, expo-status-bar, expo-system-ui
- React Native core: react, react-native, react-native-web
- Maps and location: react-native-maps, expo-location
- Notifications: expo-notifications
- UI/UX: @expo/vector-icons, expo-linear-gradient, expo-blur, react-native-gesture-handler, react-native-screens, react-native-safe-area-context, react-native-svg
- State management: zustand
- Storage: @react-native-async-storage/async-storage
- Utilities: react-native-url-polyfill, expo-linking, expo-font, expo-haptics, expo-web-browser, expo-constants

For exact versions, refer to the "dependencies" section in package.json.

## Prerequisites

Before running the application, make sure you have:

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- For mobile testing: Expo Go app on your device

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd micro-adventure-route-planner
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Run on different platforms:
```bash
# Web browser
npm run web

# Mobile (scan QR code with Expo Go app)
npm run dev

# Build for web
npm run build:web
```

## API Configuration

### Google Places API (Optional)

The app uses a multi-tier search system:
1. **Nominatim (OpenStreetMap)** - Free, no API key required
2. **Google Places API** - Enhanced results (optional)
3. **Mock data** - Fallback for development

To enable Google Places API:

1. Get a Google Places API key:
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Create a new project or select existing
   - Enable "Places API" and "Maps JavaScript API"
   - Create credentials (API Key)
   - Restrict the key to your app's bundle ID/domain

2. Add the API key to your app:
   - Create `app.config.js` in the root directory:
   ```javascript
   export default {
     expo: {
       name: "Micro-Adventure Route Planner",
       slug: "micro-adventure-planner",
       extra: {
         googlePlacesApiKey: "YOUR_API_KEY_HERE"
       }
     }
   };
   ```

**Note**: Never commit API keys to version control. Use environment variables in production.

## Project Structure

```
├── app/                    # App screens and navigation
│   ├── (tabs)/            # Tab-based navigation
│   │   ├── index.tsx      # Main route planning screen
│   │   ├── route.tsx      # Route visualization
│   │   ├── navigate.tsx   # Navigation screen
│   │   └── profile.tsx    # Settings/profile
│   └── _layout.tsx        # Root layout
├── components/            # Reusable UI components
│   ├── RouteBuilder.tsx   # Main route planning interface
│   ├── RouteMap.tsx       # Map visualization
│   ├── RouteTimeline.tsx  # Timeline component
│   └── ...
├── context/              # State management
│   └── AppContext.tsx    # Main app state
├── utils/                # Utility functions
│   ├── routeOptimization.ts  # TSP algorithms
│   ├── placesApi.ts         # Location search
│   ├── notifications.ts     # Push notifications
│   └── storage.ts          # Local storage
└── types/                # TypeScript definitions
    └── index.ts
```

## Architecture and Design Decisions

- Navigation: Expo Router for file‑system based routing and simple deep linking.
- State Management: Zustand for lightweight, predictable global state without boilerplate.
- Mapping: React Native Maps for native map rendering on iOS/Android and graceful web fallback.
- Data Model: Strong TypeScript types for Milestones, Coordinates, and OptimizedRoute.
- Route Optimization: Heuristic TSP using Nearest Neighbor + 2‑opt to balance performance and quality on device.
- Offline First: AsyncStorage for route persistence and mock search fallback when network is unavailable.
- Background Tasks: Expo Location for tracking; Notifications for milestone events.
- Separation of Concerns: `utils/` for APIs, optimization, notifications, and storage; `components/` for UI.

## Usage

### Planning a Route

1. **Start Planning**: Open the app and tap the "Plan" tab
2. **Enter Locations**: 
   - Add your starting location in "From"
   - Add your destination in "To"
   - Optionally add stops between start and end
3. **Set Departure**: Choose your departure time
4. **Optimize Route**: Tap "SHOW MY FASTEST ROUTE!" to optimize

### Viewing Your Route

1. **Route Tab**: View your optimized route with map and timeline
2. **Interactive Map**: See all milestones with numbered markers
3. **Timeline**: Track progress and estimated times

### Navigation

1. **Navigate Tab**: Start real-time navigation
2. **GPS Tracking**: App tracks your location and progress
3. **Milestone Detection**: Automatic completion when you reach stops
4. **Notifications**: Get alerts for milestone achievements

## Screenshots

Below are actual screenshots of the app provided by the user:

![Planning screen](./Screenshot_20250812_160116.png)

![Route results](./Screenshot_20250812_160249.png)

![Navigation screen](./Screenshot_20250812_160301.png)

## Development

### Running Tests

```bash
npm run lint
```

### Building for Production

```bash
# Web build
npm run build:web

# Mobile builds (requires EAS CLI)
npx eas build --platform ios
npx eas build --platform android
```

### Key Components

- **RouteBuilder**: Main interface for planning routes
- **RouteMap**: Map visualization with markers and polylines
- **AppContext**: Centralized state management with Zustand
- **Route Optimization**: TSP solver using nearest neighbor + 2-opt

## Permissions

The app requires the following permissions:

- **Location**: For GPS tracking and current position
- **Notifications**: For milestone and route completion alerts
- **Storage**: For saving routes and app data

## Troubleshooting

### Common Issues

1. **Location not working**: 
   - Ensure location permissions are granted
   - Check if GPS is enabled on device

2. **Maps not displaying**:
   - Web version shows simplified map visualization
   - Mobile version requires Google Maps API key for enhanced features

3. **Search not working**:
   - App falls back to mock data if APIs are unavailable
   - Check internet connection for live search

### Debug Mode

Enable debug logging by setting:
```javascript
console.log('Debug mode enabled');
```

## Demo Video (2–3 minutes)

A short demo covering:
1) Creating milestones and reordering
2) Running optimization and viewing the route/timeline
3) Starting navigation and milestone completion/notifications

You can record using Expo Web or a device screen recorder. See `docs/DEMO.md` for a suggested script. Link your uploaded video here:

- Demo video: [Add link to video hosting (e.g., Google Drive, YouTube)](https://example.com)

## Known Limitations and Assumptions

- Distances use Haversine great‑circle approximation; may differ from road distances.
- Traffic, one‑way streets, elevation, and time‑dependent constraints are not modeled.
- Location accuracy varies by device and environment.
- Google Places is optional; app falls back to Nominatim and mock data.
- Background tracking behavior may vary by platform power‑saving settings.

## Technical Documentation

Detailed explanation of the route optimization approach is available in:

- docs/ROUTE_OPTIMIZATION.md

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- Inspired by a micro-adventure route planning interface
- Uses OpenStreetMap data via Nominatim API
- Built with Expo and React Native ecosystem