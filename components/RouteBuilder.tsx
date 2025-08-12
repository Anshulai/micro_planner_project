import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { Plus, X, Navigation, Clock } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { Milestone } from '@/types';
import { RouteResultsPage } from './RouteResultsPage';
import { PlaceSearchBar } from './PlaceSearchBar';
import { SearchResults } from './SearchResults';

interface RouteStop {
  id: string;
  location: string;
  isFrom?: boolean;
  isTo?: boolean;
}

export const RouteBuilder: React.FC = () => {
  const { state, actions } = useApp();
  const [fromLocation, setFromLocation] = useState('');
  const [toLocation, setToLocation] = useState('');
  const [stops, setStops] = useState<RouteStop[]>([]);
  const [departureTime, setDepartureTime] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);

  const addStop = () => {
    if (stops.length >= 8) {
      Alert.alert('Maximum Stops', 'You can add up to 8 stops between your start and end points.');
      return;
    }

    const newStop: RouteStop = {
      id: `stop_${Date.now()}`,
      location: '',
    };
    setStops([...stops, newStop]);
  };

  const removeStop = (id: string) => {
    setStops(stops.filter(stop => stop.id !== id));
  };

  const updateStop = (id: string, location: string) => {
    setStops(stops.map(stop => 
      stop.id === id ? { ...stop, location } : stop
    ));
  };

  const loadDemoRoute = () => {
    setFromLocation('California Polytechnic State University');
    setToLocation('San Luis Obispo County Regional Airport');
    setStops([
      { id: 'demo1', location: 'Irish Hills Natural Reserve, Prefumo Canyon' },
      { id: 'demo2', location: 'Madonna Inn, 100 Madonna Rd, San Luis Obispo' },
      { id: 'demo3', location: 'Costco Gasoline, 1540 Froom Ranch Way' }
    ]);
    setDepartureTime('12/08/2025, 08:15 AM');
  };

  const buildRoute = async () => {
    // Check if we have at least 2 milestones (minimum for a route)
    if (state.milestones.length < 2) {
      Alert.alert('Need More Places', 'Please select at least 2 places to create a route.');
      return;
    }

    try {
      // Use the existing milestones that were added via search
      // No need to clear or recreate them - they already have correct coordinates
      
      // Optimize the route using the existing milestones
      await actions.optimizeAndSetRoute();
      
      // Show results page with map
      setShowResults(true);
    } catch (error) {
      console.error('Route building failed:', error);
      Alert.alert('Route Creation Failed', 'There was an error creating your route. Please try again.');
    }
  };

  // Show results page if route is created
  if (showResults && state.optimizedRoute) {
    return (
      <RouteResultsPage 
        onBack={() => setShowResults(false)}
      />
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <View style={styles.logo}>
            <Navigation size={32} color="#FFFFFF" />
          </View>
        </View>
        <Text style={styles.appName}>Micro-Adventure Route Planner</Text>
        <Text style={styles.tagline}>Mapped solution — no sweat</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.questionText}>where do you plan to go?</Text>
        
        {/* Search Interface */}
        <PlaceSearchBar 
          onSearchFocus={() => setShowSearchResults(true)}
          onSearchBlur={() => {
            // Keep search results visible for a moment to allow selection
            setTimeout(() => setShowSearchResults(false), 200);
          }}
        />
        
        {/* Search Results */}
        {(showSearchResults || state.searchResults.length > 0) && (
          <View style={styles.searchResultsContainer}>
            <SearchResults />
          </View>
        )}
        
        {/* Current Milestones */}
        {state.milestones.length > 0 && (
          <View style={styles.milestonesContainer}>
            <Text style={styles.milestonesTitle}>Selected Places ({state.milestones.length}):</Text>
            {state.milestones.map((milestone, index) => (
              <View key={milestone.id} style={styles.milestoneItem}>
                <View style={styles.milestoneContent}>
                  <Text style={styles.milestoneName}>{milestone.name}</Text>
                  <Text style={styles.milestoneAddress}>{milestone.address}</Text>
                </View>
                <TouchableOpacity
                  style={styles.removeMilestoneButton}
                  onPress={() => actions.removeMilestone(milestone.id)}
                >
                  <X size={16} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        {/* Departure Time */}
        <View style={styles.departureSection}>
          <Text style={styles.departureTitle}>Depart at?</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Time</Text>
            <TextInput
              style={styles.timeInput}
              value={departureTime}
              onChangeText={setDepartureTime}
              placeholder="12/01/2019, 08:15 PM"
              placeholderTextColor="#B0B0B0"
            />
          </View>
        </View>

        {/* Quick Demo Button */}
        <TouchableOpacity 
          style={styles.demoButton}
          onPress={loadDemoRoute}
        >
          <Text style={styles.demoButtonText}>Try Demo Route</Text>
        </TouchableOpacity>

        {/* Build Route Button */}
        <TouchableOpacity 
          style={styles.routeButton}
          onPress={buildRoute}
        >
          <Text style={styles.routeButtonText}>SHOW MY FASTEST ROUTE!</Text>
        </TouchableOpacity>

        {/* Current Route Info */}
        {state.optimizedRoute && (
          <View style={styles.routeInfo}>
            <Text style={styles.routeInfoTitle}>Current Route</Text>
            <Text style={styles.routeInfoText}>
              {state.optimizedRoute.milestones.length} stops • {state.optimizedRoute.totalDistance.toFixed(1)}km • {Math.floor(state.optimizedRoute.estimatedTotalTime / 60)}h {state.optimizedRoute.estimatedTotalTime % 60}m
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  logoContainer: {
    marginBottom: 16,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#5EBBAA',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  appName: {
    fontSize: 48,
    fontFamily: 'Inter-Bold',
    color: '#5EBBAA',
    letterSpacing: 8,
    marginBottom: 8,
  },
  tagline: {
    fontSize: 16,
    color: '#9CA3AF',
    fontFamily: 'Inter-Regular',
  },
  content: {
    paddingHorizontal: 32,
    paddingBottom: 40,
  },
  questionText: {
    fontSize: 24,
    color: '#5EBBAA',
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 40,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 16,
    color: '#374151',
    fontFamily: 'Inter-Medium',
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  stopContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 24,
  },
  stopInputContainer: {
    flex: 1,
  },
  removeStopButton: {
    marginLeft: 12,
    padding: 8,
    marginBottom: 8,
  },
  addStopContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  addStopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  addStopText: {
    fontSize: 16,
    color: '#5EBBAA',
    fontFamily: 'Inter-Medium',
    marginLeft: 8,
  },
  departureSection: {
    marginBottom: 40,
  },
  departureTitle: {
    fontSize: 24,
    color: '#5EBBAA',
    fontFamily: 'Inter-Regular',
    textAlign: 'center',
    marginBottom: 24,
  },
  timeInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 16,
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
  },
  routeButton: {
    backgroundColor: '#5EBBAA',
    paddingVertical: 18,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#5EBBAA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  routeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    letterSpacing: 1,
  },
  demoButton: {
    backgroundColor: '#F3F4F6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  demoButtonText: {
    color: '#6B7280',
    fontSize: 14,
    fontFamily: 'Inter-Medium',
  },
  routeInfo: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  routeInfoTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#065F46',
    marginBottom: 4,
  },
  routeInfoText: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#047857',
  },
  searchResultsContainer: {
    maxHeight: 300,
    marginBottom: 20,
  },
  milestonesContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  milestoneContent: {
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
  removeMilestoneButton: {
    padding: 4,
    marginLeft: 8,
  },
});