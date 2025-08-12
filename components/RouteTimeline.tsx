import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { Clock, MapPin, CircleCheck as CheckCircle, Circle } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { calculateRemainingTime } from '@/utils/routeOptimization';

const { width } = Dimensions.get('window');

export const RouteTimeline: React.FC = () => {
  const { state } = useApp();

  if (!state.optimizedRoute) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No route planned yet</Text>
      </View>
    );
  }

  const route = state.optimizedRoute;
  const currentIndex = state.currentMilestoneIndex;
  const remainingTime = calculateRemainingTime(route, currentIndex);

  const formatTime = (minutes: number): string => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins > 0 ? `${mins}m` : ''}`;
    }
    return `${mins}m`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Adventure Timeline</Text>
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{route.totalDistance}km</Text>
            <Text style={styles.statLabel}>Total Distance</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{formatTime(remainingTime)}</Text>
            <Text style={styles.statLabel}>Remaining Time</Text>
          </View>
        </View>
      </View>

      <ScrollView 
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.timelineContainer}
      >
        {route.milestones.map((milestone, index) => {
          const isCompleted = milestone.completed;
          const isCurrent = index === currentIndex && state.isNavigating;
          const isUpcoming = index > currentIndex && state.isNavigating;

          return (
            <View key={milestone.id} style={styles.timelineItem}>
              {/* Timeline line */}
              {index < route.milestones.length - 1 && (
                <View 
                  style={[
                    styles.timelineLine,
                    isCompleted && styles.timelineLineCompleted
                  ]} 
                />
              )}
              
              {/* Milestone marker */}
              <View style={styles.milestoneContainer}>
                <View 
                  style={[
                    styles.milestoneMarker,
                    isCompleted && styles.milestoneMarkerCompleted,
                    isCurrent && styles.milestoneMarkerCurrent,
                  ]}
                >
                  {isCompleted ? (
                    <CheckCircle size={20} color="#FFFFFF" />
                  ) : (
                    <Text style={[
                      styles.milestoneNumber,
                      isCurrent && styles.milestoneNumberCurrent
                    ]}>
                      {milestone.order}
                    </Text>
                  )}
                </View>
                
                <View style={[
                  styles.milestoneCard,
                  isCompleted && styles.milestoneCardCompleted,
                  isCurrent && styles.milestoneCardCurrent,
                ]}>
                  <Text style={[
                    styles.milestoneName,
                    isCompleted && styles.milestoneNameCompleted,
                    isCurrent && styles.milestoneNameCurrent,
                  ]} numberOfLines={2}>
                    {milestone.name}
                  </Text>
                  
                  <View style={styles.milestoneDetails}>
                    <View style={styles.detailItem}>
                      <Clock size={12} color="#6B7280" />
                      <Text style={styles.detailText}>
                        {formatTime(milestone.estimatedDuration)}
                      </Text>
                    </View>
                    
                    {index < route.routeSegments.length && (
                      <View style={styles.detailItem}>
                        <MapPin size={12} color="#6B7280" />
                        <Text style={styles.detailText}>
                          {route.routeSegments[index].distance}km to next
                        </Text>
                      </View>
                    )}
                  </View>
                  
                  {isCurrent && (
                    <View style={styles.currentBadge}>
                      <Text style={styles.currentBadgeText}>Current</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontFamily: 'Inter-Bold',
    color: '#14B8A6',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
    fontFamily: 'Inter-Regular',
  },
  timelineContainer: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    flexDirection: 'row',
  },
  timelineItem: {
    alignItems: 'center',
    marginRight: 16,
    position: 'relative',
  },
  timelineLine: {
    position: 'absolute',
    top: 20,
    left: '100%',
    width: 40,
    height: 2,
    backgroundColor: '#E5E7EB',
    zIndex: 1,
  },
  timelineLineCompleted: {
    backgroundColor: '#10B981',
  },
  milestoneContainer: {
    alignItems: 'center',
  },
  milestoneMarker: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    zIndex: 2,
  },
  milestoneMarkerCompleted: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  milestoneMarkerCurrent: {
    backgroundColor: '#14B8A6',
    borderColor: '#14B8A6',
    transform: [{ scale: 1.1 }],
  },
  milestoneNumber: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#6B7280',
  },
  milestoneNumberCurrent: {
    color: '#FFFFFF',
  },
  milestoneCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    width: width * 0.4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  milestoneCardCompleted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#10B981',
  },
  milestoneCardCurrent: {
    backgroundColor: '#F0FDFA',
    borderColor: '#14B8A6',
    transform: [{ scale: 1.05 }],
  },
  milestoneName: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  milestoneNameCompleted: {
    color: '#059669',
  },
  milestoneNameCurrent: {
    color: '#0F766E',
  },
  milestoneDetails: {
    gap: 4,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
    fontFamily: 'Inter-Regular',
  },
  currentBadge: {
    backgroundColor: '#14B8A6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  currentBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontFamily: 'Inter-Bold',
  },
});