export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Milestone {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  estimatedDuration: number; // in minutes
  order: number;
  completed: boolean;
  placeId?: string;
  rating?: number;
  photoUrl?: string;
}

export interface RouteSegment {
  from: Coordinates;
  to: Coordinates;
  distance: number;
  duration: number;
}

export interface OptimizedRoute {
  milestones: Milestone[];
  totalDistance: number;
  estimatedTotalTime: number;
  startingPoint: Coordinates;
  routeSegments: RouteSegment[];
  createdAt: Date;
  isActive: boolean;
}

export interface PlaceSearchResult {
  placeId: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  rating?: number;
  photoUrl?: string;
  distance?: number;
}

export interface AppState {
  currentLocation: Coordinates | null;
  milestones: Milestone[];
  optimizedRoute: OptimizedRoute | null;
  isNavigating: boolean;
  currentMilestoneIndex: number;
  searchResults: PlaceSearchResult[];
  isSearching: boolean;
}