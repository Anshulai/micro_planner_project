import { PlaceSearchResult, Coordinates } from '@/types';
import Constants from 'expo-constants';

// Google Places API configuration
// Access API key from Expo config or fall back to undefined for mock data
const GOOGLE_PLACES_API_KEY = Constants.expoConfig?.extra?.googlePlacesApiKey;
const PLACES_API_BASE_URL = 'https://maps.googleapis.com/maps/api/place';

// Multi-tier search implementation: Nominatim (free) -> Google Places (paid) -> Mock data
export const searchPlaces = async (
  query: string,
  location?: Coordinates
): Promise<PlaceSearchResult[]> => {
  // First try Nominatim (free OpenStreetMap API)
  try {
    const nominatimResults = await searchPlacesWithNominatim(query, location);
    if (nominatimResults.length > 0) {
      console.log('Using Nominatim (OpenStreetMap) search results');
      return nominatimResults;
    }
  } catch (error) {
    console.warn('Nominatim API failed, trying Google Places:', error);
  }

  // If Nominatim fails or returns no results, try Google Places API (if available)
  if (GOOGLE_PLACES_API_KEY && location) {
    try {
      const googleResults = await searchPlacesWithGoogleAPI(query, location);
      console.log('Using Google Places API search results');
      return googleResults;
    } catch (error) {
      console.warn('Google Places API failed, falling back to mock data:', error);
    }
  }
  
  // Final fallback to mock implementation
  console.log('Using mock search data');
  return await searchPlacesWithMockData(query, location);
};

// Google Places API implementation
const searchPlacesWithGoogleAPI = async (
  query: string,
  location: Coordinates
): Promise<PlaceSearchResult[]> => {
  const radius = 50000; // 50km radius
  const locationParam = `${location.latitude},${location.longitude}`;
  
  // Text search request
  const searchUrl = `${PLACES_API_BASE_URL}/textsearch/json?query=${encodeURIComponent(query)}&location=${locationParam}&radius=${radius}&key=${GOOGLE_PLACES_API_KEY}`;
  
  const response = await fetch(searchUrl);
  const data = await response.json();
  
  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw new Error(`Google Places API error: ${data.status}`);
  }
  
  return data.results.slice(0, 10).map((place: any): PlaceSearchResult => {
    const distance = calculateDistance(location, {
      latitude: place.geometry.location.lat,
      longitude: place.geometry.location.lng
    });
    
    return {
      placeId: place.place_id,
      name: place.name,
      address: place.formatted_address,
      coordinates: {
        latitude: place.geometry.location.lat,
        longitude: place.geometry.location.lng
      },
      rating: place.rating,
      photoUrl: place.photos?.[0] ? 
        `${PLACES_API_BASE_URL}/photo?maxwidth=400&photoreference=${place.photos[0].photo_reference}&key=${GOOGLE_PLACES_API_KEY}` : 
        undefined,
      distance: Math.round(distance * 100) / 100
    };
  }).sort((a: PlaceSearchResult, b: PlaceSearchResult) => (a.distance || 0) - (b.distance || 0));
};

// Nominatim (OpenStreetMap) API implementation - Free alternative
const searchPlacesWithNominatim = async (
  query: string,
  location?: Coordinates
): Promise<PlaceSearchResult[]> => {
  const baseUrl = 'https://nominatim.openstreetmap.org/search';
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    limit: '10',
    addressdetails: '1',
    extratags: '1',
    namedetails: '1'
  });

  // Only apply location bias if we have a location, but don't restrict results (no bounded=1)
  // This allows global search while still preferring nearby results when location is available
  if (location) {
    params.append('lat', location.latitude.toString());
    params.append('lon', location.longitude.toString());
    // Remove bounded and viewbox to allow global search
    // params.append('bounded', '1');
    // params.append('viewbox', `${location.longitude - 0.1},${location.latitude + 0.1},${location.longitude + 0.1},${location.latitude - 0.1}`);
  }

  const response = await fetch(`${baseUrl}?${params}`, {
    headers: {
      'User-Agent': 'MicroAdventureRoutePlanner/1.0'
    }
  });
  
  if (!response.ok) {
    throw new Error(`Nominatim API error: ${response.status}`);
  }
  
  const data = await response.json();
  
  return data.map((place: any): PlaceSearchResult => {
    const coordinates = {
      latitude: parseFloat(place.lat),
      longitude: parseFloat(place.lon)
    };
    
    const distance = location ? calculateDistance(location, coordinates) : undefined;
    
    return {
      placeId: place.place_id?.toString() || place.osm_id?.toString() || Math.random().toString(),
      name: place.display_name.split(',')[0] || place.name || 'Unknown Place',
      address: place.display_name,
      coordinates,
      rating: undefined, // Nominatim doesn't provide ratings
      photoUrl: undefined, // Nominatim doesn't provide photos
      distance: distance ? Math.round(distance * 100) / 100 : undefined
    };
  }).sort((a: PlaceSearchResult, b: PlaceSearchResult) => (a.distance || 0) - (b.distance || 0));
};

// Mock Places API implementation for development/fallback
const searchPlacesWithMockData = async (
  query: string,
  location?: Coordinates
): Promise<PlaceSearchResult[]> => {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 800));
  
  // Mock data for demonstration - includes both international and Indian locations
  const mockPlaces: PlaceSearchResult[] = [
    // Indian locations
    {
      placeId: '1',
      name: 'Victoria Memorial',
      address: 'Victoria Memorial Hall, 1, Queens Way, Maidan, Kolkata, West Bengal 700071, India',
      coordinates: { latitude: 22.5448, longitude: 88.3426 },
      rating: 4.5,
      photoUrl: 'https://images.pexels.com/photos/3573382/pexels-photo-3573382.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    {
      placeId: '2',
      name: 'Howrah Bridge',
      address: 'Howrah Bridge, Kolkata, West Bengal, India',
      coordinates: { latitude: 22.5851, longitude: 88.3467 },
      rating: 4.3,
      photoUrl: 'https://images.pexels.com/photos/789750/pexels-photo-789750.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    {
      placeId: '3',
      name: 'Dakshineswar Kali Temple',
      address: 'Dakshineswar, Kolkata, West Bengal 700076, India',
      coordinates: { latitude: 22.6555, longitude: 88.3575 },
      rating: 4.6,
      photoUrl: 'https://images.pexels.com/photos/1007025/pexels-photo-1007025.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    {
      placeId: '4',
      name: 'Rishra',
      address: 'Rishra, Hooghly, West Bengal, India',
      coordinates: { latitude: 22.7167, longitude: 88.3500 },
      rating: 4.0,
      photoUrl: 'https://images.pexels.com/photos/1007025/pexels-photo-1007025.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    {
      placeId: '5',
      name: 'Kolkata',
      address: 'Kolkata, West Bengal, India',
      coordinates: { latitude: 22.5726, longitude: 88.3639 },
      rating: 4.2,
      photoUrl: 'https://images.pexels.com/photos/789750/pexels-photo-789750.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    // International locations for variety
    {
      placeId: '6',
      name: 'Central Park',
      address: '5th Ave, New York, NY 10028',
      coordinates: { latitude: 40.7829, longitude: -73.9654 },
      rating: 4.5,
      photoUrl: 'https://images.pexels.com/photos/208701/pexels-photo-208701.jpeg?auto=compress&cs=tinysrgb&w=800'
    },
    {
      placeId: '7',
      name: 'Eiffel Tower',
      address: 'Champ de Mars, 5 Avenue Anatole France, 75007 Paris, France',
      coordinates: { latitude: 48.8584, longitude: 2.2945 },
      rating: 4.6,
      photoUrl: 'https://images.pexels.com/photos/338515/pexels-photo-338515.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  ];
  
  // Filter places based on query
  const filteredPlaces = mockPlaces.filter(place =>
    place.name.toLowerCase().includes(query.toLowerCase()) ||
    place.address.toLowerCase().includes(query.toLowerCase())
  );
  
  // Calculate distances if location provided
  if (location) {
    filteredPlaces.forEach(place => {
      const distance = calculateDistance(location, place.coordinates);
      place.distance = Math.round(distance * 100) / 100;
    });
    
    // Sort by distance
    filteredPlaces.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }
  
  return filteredPlaces;
};

const calculateDistance = (coord1: Coordinates, coord2: Coordinates): number => {
  const R = 6371;
  const dLat = toRadians(coord2.latitude - coord1.latitude);
  const dLon = toRadians(coord2.longitude - coord1.longitude);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.latitude)) * Math.cos(toRadians(coord2.latitude)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

// Get place details by ID
export const getPlaceDetails = async (placeId: string): Promise<PlaceSearchResult | null> => {
  await new Promise(resolve => setTimeout(resolve, 500));
  
  const mockPlaces: PlaceSearchResult[] = [
    {
      placeId: '1',
      name: 'Central Park',
      address: '5th Ave, New York, NY 10028',
      coordinates: { latitude: 40.7829, longitude: -73.9654 },
      rating: 4.5,
      photoUrl: 'https://images.pexels.com/photos/208701/pexels-photo-208701.jpeg?auto=compress&cs=tinysrgb&w=800'
    }
  ];
  
  return mockPlaces.find(place => place.placeId === placeId) || null;
};