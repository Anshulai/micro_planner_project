import AsyncStorage from '@react-native-async-storage/async-storage';
import { OptimizedRoute, Milestone } from '@/types';

const KEYS = {
  ROUTES: 'adventure_routes',
  CURRENT_ROUTE: 'current_route',
  MILESTONES: 'saved_milestones',
  USER_PREFERENCES: 'user_preferences'
};

// Route storage
export const saveRoute = async (route: OptimizedRoute): Promise<void> => {
  try {
    const existingRoutes = await getSavedRoutes();
    const updatedRoutes = [route, ...existingRoutes.slice(0, 9)]; // Keep last 10 routes
    await AsyncStorage.setItem(KEYS.ROUTES, JSON.stringify(updatedRoutes));
  } catch (error) {
    console.error('Error saving route:', error);
  }
};

export const getSavedRoutes = async (): Promise<OptimizedRoute[]> => {
  try {
    const routesJson = await AsyncStorage.getItem(KEYS.ROUTES);
    return routesJson ? JSON.parse(routesJson) : [];
  } catch (error) {
    console.error('Error loading routes:', error);
    return [];
  }
};

export const saveCurrentRoute = async (route: OptimizedRoute): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.CURRENT_ROUTE, JSON.stringify(route));
  } catch (error) {
    console.error('Error saving current route:', error);
  }
};

export const getCurrentRoute = async (): Promise<OptimizedRoute | null> => {
  try {
    const routeJson = await AsyncStorage.getItem(KEYS.CURRENT_ROUTE);
    return routeJson ? JSON.parse(routeJson) : null;
  } catch (error) {
    console.error('Error loading current route:', error);
    return null;
  }
};

export const clearCurrentRoute = async (): Promise<void> => {
  try {
    await AsyncStorage.removeItem(KEYS.CURRENT_ROUTE);
  } catch (error) {
    console.error('Error clearing current route:', error);
  }
};

// Milestone storage
export const saveMilestones = async (milestones: Milestone[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.MILESTONES, JSON.stringify(milestones));
  } catch (error) {
    console.error('Error saving milestones:', error);
  }
};

export const getSavedMilestones = async (): Promise<Milestone[]> => {
  try {
    const milestonesJson = await AsyncStorage.getItem(KEYS.MILESTONES);
    return milestonesJson ? JSON.parse(milestonesJson) : [];
  } catch (error) {
    console.error('Error loading milestones:', error);
    return [];
  }
};

// User preferences
export interface UserPreferences {
  defaultEstimatedDuration: number;
  notificationsEnabled: boolean;
  proximityRadius: number;
  walkingSpeed: number; // km/h
}

export const saveUserPreferences = async (preferences: UserPreferences): Promise<void> => {
  try {
    await AsyncStorage.setItem(KEYS.USER_PREFERENCES, JSON.stringify(preferences));
  } catch (error) {
    console.error('Error saving preferences:', error);
  }
};

export const getUserPreferences = async (): Promise<UserPreferences> => {
  try {
    const preferencesJson = await AsyncStorage.getItem(KEYS.USER_PREFERENCES);
    return preferencesJson ? JSON.parse(preferencesJson) : {
      defaultEstimatedDuration: 30,
      notificationsEnabled: true,
      proximityRadius: 75,
      walkingSpeed: 5
    };
  } catch (error) {
    console.error('Error loading preferences:', error);
    return {
      defaultEstimatedDuration: 30,
      notificationsEnabled: true,
      proximityRadius: 75,
      walkingSpeed: 5
    };
  }
};