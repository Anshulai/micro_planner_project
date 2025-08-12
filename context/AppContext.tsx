import React, { createContext, useContext, useReducer, useEffect } from 'react';
import * as Location from 'expo-location';
import { AppState, Milestone, OptimizedRoute, PlaceSearchResult, Coordinates } from '@/types';
import { optimizeRoute, isWithinMilestoneRadius } from '@/utils/routeOptimization';
import { saveRoute, saveCurrentRoute, getCurrentRoute, clearCurrentRoute } from '@/utils/storage';
import { 
  showMilestoneReachedNotification, 
  showRouteCompletedNotification,
  requestNotificationPermissions 
} from '@/utils/notifications';

type AppAction =
  | { type: 'SET_CURRENT_LOCATION'; payload: Coordinates }
  | { type: 'ADD_MILESTONE'; payload: Milestone }
  | { type: 'REMOVE_MILESTONE'; payload: string }
  | { type: 'REORDER_MILESTONES'; payload: Milestone[] }
  | { type: 'UPDATE_MILESTONE'; payload: { id: string; updates: Partial<Milestone> } }
  | { type: 'SET_SEARCH_RESULTS'; payload: PlaceSearchResult[] }
  | { type: 'SET_SEARCHING'; payload: boolean }
  | { type: 'SET_OPTIMIZED_ROUTE'; payload: OptimizedRoute | null }
  | { type: 'START_NAVIGATION'; payload: OptimizedRoute }
  | { type: 'STOP_NAVIGATION' }
  | { type: 'COMPLETE_MILESTONE'; payload: string }
  | { type: 'SET_CURRENT_MILESTONE_INDEX'; payload: number }
  | { type: 'CLEAR_MILESTONES' }
  | { type: 'LOAD_ROUTE'; payload: OptimizedRoute };

const initialState: AppState = {
  currentLocation: null,
  milestones: [],
  optimizedRoute: null,
  isNavigating: false,
  currentMilestoneIndex: 0,
  searchResults: [],
  isSearching: false,
};

const appReducer = (state: AppState, action: AppAction): AppState => {
  switch (action.type) {
    case 'SET_CURRENT_LOCATION':
      return { ...state, currentLocation: action.payload };
    
    case 'ADD_MILESTONE':
      const newMilestone = {
        ...action.payload,
        order: state.milestones.length + 1
      };
      return { ...state, milestones: [...state.milestones, newMilestone] };
    
    case 'REMOVE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones
          .filter(m => m.id !== action.payload)
          .map((m, index) => ({ ...m, order: index + 1 }))
      };
    
    case 'REORDER_MILESTONES':
      return {
        ...state,
        milestones: action.payload.map((m, index) => ({ ...m, order: index + 1 }))
      };
    
    case 'UPDATE_MILESTONE':
      return {
        ...state,
        milestones: state.milestones.map(m =>
          m.id === action.payload.id ? { ...m, ...action.payload.updates } : m
        )
      };
    
    case 'SET_SEARCH_RESULTS':
      return { ...state, searchResults: action.payload };
    
    case 'SET_SEARCHING':
      return { ...state, isSearching: action.payload };
    
    case 'SET_OPTIMIZED_ROUTE':
      return { ...state, optimizedRoute: action.payload };
    
    case 'START_NAVIGATION':
      return {
        ...state,
        isNavigating: true,
        optimizedRoute: { ...action.payload, isActive: true },
        currentMilestoneIndex: 0
      };
    
    case 'STOP_NAVIGATION':
      return {
        ...state,
        isNavigating: false,
        optimizedRoute: state.optimizedRoute ? { ...state.optimizedRoute, isActive: false } : null,
        currentMilestoneIndex: 0
      };
    
    case 'COMPLETE_MILESTONE':
      const updatedRoute = state.optimizedRoute ? {
        ...state.optimizedRoute,
        milestones: state.optimizedRoute.milestones.map(m =>
          m.id === action.payload ? { ...m, completed: true } : m
        )
      } : null;
      
      return {
        ...state,
        optimizedRoute: updatedRoute
      };
    
    case 'SET_CURRENT_MILESTONE_INDEX':
      return { ...state, currentMilestoneIndex: action.payload };
    
    case 'CLEAR_MILESTONES':
      return { ...state, milestones: [] };
    
    case 'LOAD_ROUTE':
      return {
        ...state,
        optimizedRoute: action.payload,
        milestones: action.payload.milestones.map(m => ({ ...m, completed: false }))
      };
    
    default:
      return state;
  }
};

interface AppContextType {
  state: AppState;
  actions: {
    addMilestone: (milestone: Milestone) => void;
    removeMilestone: (id: string) => void;
    reorderMilestones: (milestones: Milestone[]) => void;
    updateMilestone: (id: string, updates: Partial<Milestone>) => void;
    setSearchResults: (results: PlaceSearchResult[]) => void;
    setSearching: (searching: boolean) => void;
    optimizeAndSetRoute: () => Promise<void>;
    startNavigation: () => Promise<void>;
    stopNavigation: () => Promise<void>;
    completeMilestone: (id: string) => Promise<void>;
    clearMilestones: () => void;
    loadRoute: (route: OptimizedRoute) => void;
    getCurrentLocation: () => Promise<void>;
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Initialize location permissions and load saved route
  useEffect(() => {
    const initialize = async () => {
      await requestLocationPermissions();
      await requestNotificationPermissions();
      await getCurrentLocation();
      await loadSavedRoute();
    };
    
    initialize();
  }, []);

  const requestLocationPermissions = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const { status: backgroundStatus } = await Location.requestBackgroundPermissionsAsync();
        return backgroundStatus === 'granted';
      }
      return false;
    } catch (error) {
      console.error('Error requesting location permissions:', error);
      return false;
    }
  };

  const getCurrentLocation = async () => {
    try {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      dispatch({
        type: 'SET_CURRENT_LOCATION',
        payload: {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }
      });
    } catch (error) {
      console.error('Error getting current location:', error);
      // Fallback to NYC coordinates
      dispatch({
        type: 'SET_CURRENT_LOCATION',
        payload: { latitude: 40.7589, longitude: -73.9851 }
      });
    }
  };

  const loadSavedRoute = async () => {
    try {
      const savedRoute = await getCurrentRoute();
      if (savedRoute) {
        dispatch({ type: 'LOAD_ROUTE', payload: savedRoute });
      }
    } catch (error) {
      console.error('Error loading saved route:', error);
    }
  };

  const addMilestone = (milestone: Milestone) => {
    if (state.milestones.length >= 10) {
      return; // Max 10 milestones
    }
    dispatch({ type: 'ADD_MILESTONE', payload: milestone });
  };

  const removeMilestone = (id: string) => {
    dispatch({ type: 'REMOVE_MILESTONE', payload: id });
  };

  const reorderMilestones = (milestones: Milestone[]) => {
    dispatch({ type: 'REORDER_MILESTONES', payload: milestones });
  };

  const updateMilestone = (id: string, updates: Partial<Milestone>) => {
    dispatch({ type: 'UPDATE_MILESTONE', payload: { id, updates } });
  };

  const setSearchResults = (results: PlaceSearchResult[]) => {
    dispatch({ type: 'SET_SEARCH_RESULTS', payload: results });
  };

  const setSearching = (searching: boolean) => {
    dispatch({ type: 'SET_SEARCHING', payload: searching });
  };

  const optimizeAndSetRoute = async () => {
    if (state.milestones.length < 2) {
      throw new Error('Need at least 2 milestones to create a route');
    }

    try {
      // Use current location or default to first milestone location if not available
      const startLocation = state.currentLocation || state.milestones[0].coordinates;
      
      const optimizedRoute = optimizeRoute(state.milestones, startLocation);
      dispatch({ type: 'SET_OPTIMIZED_ROUTE', payload: optimizedRoute });
      await saveRoute(optimizedRoute);
    } catch (error) {
      console.error('Error optimizing route:', error);
      throw error;
    }
  };

  const startNavigation = async () => {
    if (!state.optimizedRoute) return;

    try {
      const activeRoute = { ...state.optimizedRoute, isActive: true };
      dispatch({ type: 'START_NAVIGATION', payload: activeRoute });
      await saveCurrentRoute(activeRoute);
      
      // Start background location tracking
      await Location.startLocationUpdatesAsync('adventureTracking', {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 10,
      });
    } catch (error) {
      console.error('Error starting navigation:', error);
    }
  };

  const stopNavigation = async () => {
    try {
      dispatch({ type: 'STOP_NAVIGATION' });
      await clearCurrentRoute();
      
      // Stop background location tracking
      await Location.stopLocationUpdatesAsync('adventureTracking');
    } catch (error) {
      console.error('Error stopping navigation:', error);
    }
  };

  const completeMilestone = async (id: string) => {
    if (!state.optimizedRoute) return;

    try {
      dispatch({ type: 'COMPLETE_MILESTONE', payload: id });
      
      const milestone = state.optimizedRoute.milestones.find(m => m.id === id);
      if (milestone) {
        await showMilestoneReachedNotification(milestone);
      }

      // Check if all milestones completed
      const allCompleted = state.optimizedRoute.milestones.every(m => 
        m.id === id || m.completed
      );
      
      if (allCompleted) {
        await showRouteCompletedNotification(state.optimizedRoute.milestones.length);
        setTimeout(() => stopNavigation(), 2000);
      } else {
        // Move to next milestone
        const nextIndex = state.currentMilestoneIndex + 1;
        dispatch({ type: 'SET_CURRENT_MILESTONE_INDEX', payload: nextIndex });
      }
    } catch (error) {
      console.error('Error completing milestone:', error);
    }
  };

  const clearMilestones = () => {
    dispatch({ type: 'CLEAR_MILESTONES' });
    dispatch({ type: 'SET_OPTIMIZED_ROUTE', payload: null });
  };

  const loadRoute = (route: OptimizedRoute) => {
    dispatch({ type: 'LOAD_ROUTE', payload: route });
  };

  const actions = {
    addMilestone,
    removeMilestone,
    reorderMilestones,
    updateMilestone,
    setSearchResults,
    setSearching,
    optimizeAndSetRoute,
    startNavigation,
    stopNavigation,
    completeMilestone,
    clearMilestones,
    loadRoute,
    getCurrentLocation,
  };

  return (
    <AppContext.Provider value={{ state, actions }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};