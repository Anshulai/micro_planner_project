import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { RouteTimeline } from '@/components/RouteTimeline';
import { RouteMap } from '@/components/RouteMap';
import { Zap, Save, Share2 } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';

export default function RouteTab() {
  const { state, actions } = useApp();

  const handleOptimizeRoute = async () => {
    if (state.milestones.length < 3) {
      Alert.alert(
        'Insufficient Milestones',
        'You need at least 3 milestones to create a route.'
      );
      return;
    }

    try {
      await actions.optimizeAndSetRoute();
      Alert.alert('Route Optimized!', 'Your adventure route has been optimized for the shortest distance.');
    } catch (error) {
      Alert.alert('Optimization Failed', 'There was an error optimizing your route. Please try again.');
    }
  };

  const handleShareRoute = () => {
    if (!state.optimizedRoute) return;
    
    // Implement sharing functionality
    Alert.alert('Coming Soon', 'Route sharing feature will be available soon!');
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Your Route</Text>
        <View style={styles.headerActions}>
          {state.milestones.length >= 3 && !state.optimizedRoute && (
            <TouchableOpacity
              style={styles.optimizeButton}
              onPress={handleOptimizeRoute}
            >
              <Zap size={16} color="#FFFFFF" />
              <Text style={styles.optimizeButtonText}>Optimize</Text>
            </TouchableOpacity>
          )}
          
          {state.optimizedRoute && (
            <TouchableOpacity
              style={styles.shareButton}
              onPress={handleShareRoute}
            >
              <Share2 size={16} color="#14B8A6" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.mapContainer}>
          <RouteMap />
        </View>
        
        <View style={styles.timelineContainer}>
          <RouteTimeline />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  optimizeButton: {
    backgroundColor: '#14B8A6',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  optimizeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    marginLeft: 4,
  },
  shareButton: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#14B8A6',
  },
  content: {
    flex: 1,
  },
  mapContainer: {
    flex: 0.6,
  },
  timelineContainer: {
    flex: 0.4,
  },
});