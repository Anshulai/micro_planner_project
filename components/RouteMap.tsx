import React, { useRef, useEffect } from 'react';
import { View, StyleSheet, Dimensions, Text, Platform } from 'react-native';
import { MapPin, CircleCheck as CheckCircle, Navigation } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

// Platform-specific imports
let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;
let PROVIDER_GOOGLE: any = null;

if (Platform.OS !== 'web') {
  const Maps = require('react-native-maps');
  MapView = Maps.default;
  Marker = Maps.Marker;
  Polyline = Maps.Polyline;
  PROVIDER_GOOGLE = Maps.PROVIDER_GOOGLE;
}

const { width, height } = Dimensions.get('window');

export const RouteMap: React.FC = () => {
  const { state } = useApp();
  const mapRef = useRef<any>(null);

  // Return web-compatible map for web platform
  if (Platform.OS === 'web') {
    // Use the simple, reliable web map component
    const SimpleWebMap = require('./SimpleWebMap').SimpleWebMap;
    return <SimpleWebMap />;
  }

  useEffect(() => {
    if (state.optimizedRoute && mapRef.current) {
      // Fit the map to show all milestones
      const coordinates = state.optimizedRoute.milestones.map(m => m.coordinates);
      if (state.currentLocation) {
        coordinates.unshift(state.currentLocation);
      }

      mapRef.current.fitToCoordinates(coordinates, {
        edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
        animated: true,
      });
    }
  }, [state.optimizedRoute]);

  if (!state.currentLocation) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  const renderMarkers = () => {
    if (!state.optimizedRoute) return null;

    return state.optimizedRoute.milestones.map((milestone, index) => {
      const isCompleted = milestone.completed;
      const isCurrent = index === state.currentMilestoneIndex && state.isNavigating;

      return (
        <Marker
          key={milestone.id}
          coordinate={milestone.coordinates}
          title={milestone.name}
          description={milestone.address}
        >
          <View style={[
            styles.customMarker,
            isCompleted && styles.completedMarker,
            isCurrent && styles.currentMarker,
          ]}>
            {isCompleted ? (
              <CheckCircle size={24} color="#FFFFFF" />
            ) : (
              <Text style={[
                styles.markerText,
                isCurrent && styles.currentMarkerText
              ]}>
                {milestone.order}
              </Text>
            )}
          </View>
        </Marker>
      );
    });
  };

  const renderPolyline = () => {
    if (!state.optimizedRoute) return null;

    const coordinates = state.optimizedRoute.milestones.map(m => m.coordinates);
    
    return (
      <Polyline
        coordinates={coordinates}
        strokeColor="#14B8A6"
        strokeWidth={3}
        lineDashPattern={[5, 5]}
      />
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={{
          latitude: state.currentLocation.latitude,
          longitude: state.currentLocation.longitude,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
        showsUserLocation={true}
        showsMyLocationButton={true}
        followsUserLocation={state.isNavigating}
      >
        {renderMarkers()}
        {renderPolyline()}
      </MapView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  customMarker: {
    backgroundColor: '#14B8A6',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  completedMarker: {
    backgroundColor: '#10B981',
  },
  currentMarker: {
    backgroundColor: '#F97316',
    transform: [{ scale: 1.2 }],
  },
  markerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
  },
  currentMarkerText: {
    color: '#FFFFFF',
  },
  // Web-specific styles
  webMapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    margin: 16,
    borderRadius: 12,
    padding: 20,
  },
  webPlaceholderTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#374151',
    marginBottom: 8,
  },
  webPlaceholderSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  webRouteInfo: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    minWidth: 250,
    alignItems: 'center',
  },
  webRouteTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  webRouteDetails: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    marginBottom: 4,
  },
  webMilestonesList: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    maxWidth: 400,
    width: '100%',
  },
  webMilestonesTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  webMilestoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  webMilestoneNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#14B8A6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  webMilestoneNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
  webMilestoneInfo: {
    flex: 1,
  },
  webMilestoneName: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  webMilestoneAddress: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
  },
  // Additional web map styles
  webMapContainer: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#E5E7EB',
  },
  webRouteOverlay: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    padding: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minWidth: 200,
  },
  // Web map fallback styles
  webMapFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    margin: 16,
    borderRadius: 12,
    padding: 20,
  },
  webMapFallbackTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'center',
  },
  webMapFallbackSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  webMilestoneDuration: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
    color: '#14B8A6',
    marginTop: 2,
  },
});