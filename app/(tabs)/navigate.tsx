import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import * as Location from 'expo-location';
import { RouteMap } from '@/components/RouteMap';
import { useApp } from '@/context/AppContext';
import { isWithinMilestoneRadius } from '@/utils/routeOptimization';
import { showMilestoneReachedNotification } from '@/utils/notifications';

const { height } = Dimensions.get('window');

export default function NavigateTab() {
  const { state, actions } = useApp();
  const [locationSubscription, setLocationSubscription] = useState<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;

    const startLocationTracking = async () => {
      if (state.isNavigating && state.optimizedRoute) {
        try {
          subscription = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.High,
              timeInterval: 5000,
              distanceInterval: 10,
            },
            (location) => {
              const userLocation = {
                latitude: location.coords.latitude,
                longitude: location.coords.longitude,
              };

              // Update current location
              actions.getCurrentLocation();

              // Check if user reached current milestone
              const currentMilestone = state.optimizedRoute?.milestones[state.currentMilestoneIndex];
              if (currentMilestone && !currentMilestone.completed) {
                if (isWithinMilestoneRadius(userLocation, currentMilestone, 75)) {
                  actions.completeMilestone(currentMilestone.id);
                }
              }
            }
          );
          
          setLocationSubscription(subscription);
        } catch (error) {
          console.error('Error starting location tracking:', error);
        }
      }
    };

    if (state.isNavigating) {
      startLocationTracking();
    }

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, [state.isNavigating, state.currentMilestoneIndex]);

  // Cleanup location tracking when component unmounts
  useEffect(() => {
    return () => {
      if (locationSubscription) {
        locationSubscription.remove();
      }
    };
  }, [locationSubscription]);

  const getNavigationStatus = () => {
    if (!state.optimizedRoute) {
      return {
        title: 'No Active Route',
        subtitle: 'Create a route in the Search tab to start navigating',
        color: '#6B7280'
      };
    }

    if (!state.isNavigating) {
      return {
        title: 'Route Ready',
        subtitle: 'Tap "Start Adventure" below to begin navigation',
        color: '#14B8A6'
      };
    }

    const completedCount = state.optimizedRoute.milestones.filter(m => m.completed).length;
    const totalCount = state.optimizedRoute.milestones.length;

    if (completedCount === totalCount) {
      return {
        title: 'Adventure Complete! 🎉',
        subtitle: `You've visited all ${totalCount} milestones`,
        color: '#10B981'
      };
    }

    return {
      title: 'Adventure in Progress',
      subtitle: `${completedCount}/${totalCount} milestones completed`,
      color: '#F97316'
    };
  };

  const status = getNavigationStatus();

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Navigation</Text>
        <View style={styles.statusContainer}>
          <Text style={[styles.statusTitle, { color: status.color }]}>
            {status.title}
          </Text>
          <Text style={styles.statusSubtitle}>
            {status.subtitle}
          </Text>
        </View>
      </View>

      <View style={styles.mapContainer}>
        <RouteMap />
      </View>

      {/* Bottom navigation controls removed per user request */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  statusContainer: {
    alignItems: 'flex-start',
  },
  statusTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    marginBottom: 2,
  },
  statusSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  mapContainer: {
    flex: 1,
  },
});