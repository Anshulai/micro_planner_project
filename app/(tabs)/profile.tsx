import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { Settings, Bell, MapPin, Clock, Award } from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { getSavedRoutes, getUserPreferences, saveUserPreferences, UserPreferences } from '@/utils/storage';
import { OptimizedRoute } from '@/types';

export default function ProfileTab() {
  const { actions } = useApp();
  const [savedRoutes, setSavedRoutes] = useState<OptimizedRoute[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const routes = await getSavedRoutes();
      const prefs = await getUserPreferences();
      setSavedRoutes(routes);
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const updatePreference = async (key: keyof UserPreferences, value: any) => {
    if (!preferences) return;
    
    const updatedPreferences = { ...preferences, [key]: value };
    setPreferences(updatedPreferences);
    await saveUserPreferences(updatedPreferences);
  };

  const loadRoute = (route: OptimizedRoute) => {
    actions.loadRoute(route);
  };

  const getAdventureStats = () => {
    const totalAdventures = savedRoutes.length;
    const totalMilestones = savedRoutes.reduce((sum, route) => 
      sum + route.milestones.filter(m => m.completed).length, 0
    );
    const totalDistance = savedRoutes.reduce((sum, route) => 
      sum + route.totalDistance, 0
    );

    return { totalAdventures, totalMilestones, totalDistance };
  };

  const stats = getAdventureStats();

  if (!preferences) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Loading profile...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Profile</Text>
        </View>

        {/* Adventure Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Adventure Stats</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Award size={24} color="#14B8A6" />
              <Text style={styles.statValue}>{stats.totalAdventures}</Text>
              <Text style={styles.statLabel}>Adventures</Text>
            </View>
            <View style={styles.statCard}>
              <MapPin size={24} color="#F97316" />
              <Text style={styles.statValue}>{stats.totalMilestones}</Text>
              <Text style={styles.statLabel}>Milestones</Text>
            </View>
            <View style={styles.statCard}>
              <Clock size={24} color="#8B5CF6" />
              <Text style={styles.statValue}>{Math.round(stats.totalDistance)}km</Text>
              <Text style={styles.statLabel}>Distance</Text>
            </View>
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Bell size={20} color="#6B7280" />
              <Text style={styles.settingLabel}>Push Notifications</Text>
            </View>
            <Switch
              value={preferences.notificationsEnabled}
              onValueChange={(value) => updatePreference('notificationsEnabled', value)}
              trackColor={{ false: '#E5E7EB', true: '#A7F3D0' }}
              thumbColor={preferences.notificationsEnabled ? '#14B8A6' : '#9CA3AF'}
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <MapPin size={20} color="#6B7280" />
              <Text style={styles.settingLabel}>Detection Radius</Text>
            </View>
            <Text style={styles.settingValue}>{preferences.proximityRadius}m</Text>
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Clock size={20} color="#6B7280" />
              <Text style={styles.settingLabel}>Default Visit Time</Text>
            </View>
            <Text style={styles.settingValue}>{preferences.defaultEstimatedDuration}min</Text>
          </View>
        </View>

        {/* Saved Routes */}
        {savedRoutes.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Adventures</Text>
            {savedRoutes.slice(0, 5).map((route, index) => (
              <TouchableOpacity
                key={index}
                style={styles.routeCard}
                onPress={() => loadRoute(route)}
              >
                <View style={styles.routeInfo}>
                  <Text style={styles.routeName}>
                    Adventure {savedRoutes.length - index}
                  </Text>
                  <Text style={styles.routeDetails}>
                    {route.milestones.length} milestones • {route.totalDistance}km
                  </Text>
                  <Text style={styles.routeDate}>
                    {new Date(route.createdAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.routeActions}>
                  <Text style={styles.loadRouteText}>Load</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  loadingText: {
    textAlign: 'center',
    fontSize: 16,
    color: '#6B7280',
    marginTop: 40,
    fontFamily: 'Inter-Regular',
  },
  header: {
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
  section: {
    backgroundColor: '#FFFFFF',
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statValue: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontFamily: 'Inter-Regular',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 12,
    fontFamily: 'Inter-Regular',
  },
  settingValue: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'Inter-Medium',
  },
  routeCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  routeInfo: {
    flex: 1,
  },
  routeName: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  routeDetails: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
    fontFamily: 'Inter-Regular',
  },
  routeDate: {
    fontSize: 12,
    color: '#9CA3AF',
    fontFamily: 'Inter-Regular',
  },
  routeActions: {
    paddingLeft: 16,
  },
  loadRouteText: {
    fontSize: 14,
    color: '#14B8A6',
    fontFamily: 'Inter-Bold',
  },
});