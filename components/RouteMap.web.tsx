import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import { useApp } from '@/context/AppContext';

const { width, height } = Dimensions.get('window');

export const RouteMap: React.FC = () => {
  const { state } = useApp();

  return (
    <View style={styles.container}>
      <View style={styles.mapPlaceholder}>
        <Text style={styles.placeholderTitle}>Interactive Map</Text>
        <Text style={styles.placeholderSubtitle}>
          Web version - Map functionality available on mobile
        </Text>
        
        {state.optimizedRoute && (
          <View style={styles.routeInfo}>
            <Text style={styles.routeTitle}>Current Route</Text>
            <Text style={styles.routeDetails}>
              {state.optimizedRoute.milestones.length} milestones
            </Text>
            <Text style={styles.routeDetails}>
              Total distance: {state.optimizedRoute.totalDistance}km
            </Text>
            <Text style={styles.routeDetails}>
              Estimated time: {Math.round(state.optimizedRoute.estimatedTotalTime / 60)}h {state.optimizedRoute.estimatedTotalTime % 60}m
            </Text>
          </View>
        )}

        {state.milestones.length > 0 && (
          <View style={styles.milestonesList}>
            <Text style={styles.milestonesTitle}>Milestones:</Text>
            {state.milestones.map((milestone, index) => (
              <View key={milestone.id} style={styles.milestoneItem}>
                <View style={styles.milestoneNumber}>
                  <Text style={styles.milestoneNumberText}>{index + 1}</Text>
                </View>
                <View style={styles.milestoneInfo}>
                  <Text style={styles.milestoneName}>{milestone.name}</Text>
                  <Text style={styles.milestoneAddress}>{milestone.address}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  mapPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    margin: 16,
    borderRadius: 12,
    padding: 20,
  },
  placeholderTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#374151',
    marginBottom: 8,
  },
  placeholderSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  routeInfo: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    minWidth: 250,
    alignItems: 'center',
  },
  routeTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  routeDetails: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    marginBottom: 4,
  },
  milestonesList: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 8,
    maxWidth: 400,
    width: '100%',
  },
  milestonesTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  milestoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  milestoneNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#14B8A6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  milestoneNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
  milestoneInfo: {
    flex: 1,
  },
  milestoneName: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  milestoneAddress: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
  },
});
