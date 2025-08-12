import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { useApp } from '@/context/AppContext';

declare global {
  interface Window {
    L: any;
  }
}

type OsrmProfile = 'driving' | 'cycling' | 'foot';

interface SimpleWebMapProps {
  osrmProfile?: OsrmProfile;
  userLocation?: { latitude: number; longitude: number } | null;
  follow?: boolean;
}

export const SimpleWebMap: React.FC<SimpleWebMapProps> = ({ osrmProfile = 'driving', userLocation, follow = false }) => {
  const { state } = useApp();
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || !mapRef.current) return;

    const initializeMap = async () => {
      try {
        // Load Leaflet CSS
        if (!document.querySelector('link[href*="leaflet.css"]')) {
          const cssLink = document.createElement('link');
          cssLink.rel = 'stylesheet';
          cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
          cssLink.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
          cssLink.crossOrigin = '';
          document.head.appendChild(cssLink);
        }

        // Load Leaflet JS
        if (!window.L) {
          await new Promise<void>((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
            script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
            script.crossOrigin = '';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Leaflet'));
            document.body.appendChild(script);
          });
        }

        // Wait for Leaflet to be ready
        await new Promise(resolve => setTimeout(resolve, 100));

        if (!window.L || !mapRef.current || mapInstanceRef.current) return;

        // Initialize the map
        const defaultCenter = state.milestones.length > 0 
          ? [state.milestones[0].coordinates.latitude, state.milestones[0].coordinates.longitude]
          : [40.7829, -73.9654]; // Default to NYC

        const map = window.L.map(mapRef.current).setView(defaultCenter, 12);
        
        // Add tile layer
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19
        }).addTo(map);

        mapInstanceRef.current = map;
        setMapLoaded(true);
        setLoadError(false);

        // Add milestone markers
        if (state.milestones.length > 0) {
          const markers: any[] = [];
          
          state.milestones.forEach((milestone, index) => {
            const marker = window.L.marker([milestone.coordinates.latitude, milestone.coordinates.longitude])
              .addTo(map)
              .bindPopup(`
                <div style="font-family: Arial, sans-serif;">
                  <strong style="color: #1F2937; font-size: 14px;">${milestone.name}</strong><br/>
                  <small style="color: #6B7280; font-size: 12px;">${milestone.address}</small><br/>
                  <em style="color: #14B8A6; font-size: 11px;">${milestone.estimatedDuration} minutes</em>
                </div>
              `);
            markers.push(marker);
          });

          // Fit map to show all markers
          if (markers.length > 1) {
            const group = new window.L.featureGroup(markers);
            map.fitBounds(group.getBounds().pad(0.1));
          }
          
          // Draw road-following route using OSRM between milestones
          const drawOsrmRoute = async () => {
            try {
              if (state.milestones.length < 2) return;

              // Build OSRM coordinates string: lon,lat;lon,lat;...
              const coordsStr = state.milestones
                .map(m => `${m.coordinates.longitude},${m.coordinates.latitude}`)
                .join(';');

              const profile = osrmProfile || 'driving';
              const url = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=full&geometries=geojson`;

              const res = await fetch(url);
              if (!res.ok) throw new Error('OSRM request failed');
              const data = await res.json();
              if (!data.routes || !data.routes[0] || !data.routes[0].geometry) {
                throw new Error('No route geometry');
              }

              // Remove previous route layer if any
              if (routeLayerRef.current) {
                try { routeLayerRef.current.remove(); } catch {}
                routeLayerRef.current = null;
              }

              const geojson = data.routes[0].geometry; // GeoJSON LineString
              const layer = window.L.geoJSON(geojson, {
                style: {
                  color: '#14B8A6',
                  weight: 5,
                  opacity: 0.9
                }
              }).addTo(map);
              routeLayerRef.current = layer;

              // Fit to route bounds for better framing
              try {
                const bounds = (layer as any).getBounds?.();
                if (bounds) map.fitBounds(bounds.pad(0.1));
              } catch {}
            } catch (e) {
              console.warn('OSRM routing failed, falling back to straight line:', e);
              // Fallback: simple straight polyline connecting milestones
              try {
                const routeCoords = state.milestones.map(m => [
                  m.coordinates.latitude,
                  m.coordinates.longitude
                ]);
                if (routeLayerRef.current) {
                  try { routeLayerRef.current.remove(); } catch {}
                  routeLayerRef.current = null;
                }
                routeLayerRef.current = window.L.polyline(routeCoords, {
                  color: '#14B8A6',
                  weight: 4,
                  opacity: 0.8,
                  dashArray: '10, 5'
                }).addTo(map);
              } catch {}
            }
          };

          drawOsrmRoute();
        }

      } catch (error) {
        console.error('Failed to initialize map:', error);
        setLoadError(true);
        setMapLoaded(false);
      }
    };

    initializeMap();

    return () => {
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Error removing map:', e);
        }
        mapInstanceRef.current = null;
      }
      if (routeLayerRef.current) {
        try { routeLayerRef.current.remove(); } catch {}
        routeLayerRef.current = null;
      }
    };
  }, [state.milestones, state.optimizedRoute, osrmProfile]);

  // Update user location marker and optionally recenter
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const map = mapInstanceRef.current;
    if (!map || !window.L) return;
    if (userLocation) {
      const latlng: [number, number] = [userLocation.latitude, userLocation.longitude];
      // Create or move marker
      if (!userMarkerRef.current) {
        userMarkerRef.current = window.L.circleMarker(latlng, {
          radius: 8,
          color: '#2563EB',
          fillColor: '#3B82F6',
          fillOpacity: 0.9,
          weight: 2,
        }).addTo(map);
      } else {
        userMarkerRef.current.setLatLng(latlng);
      }
      if (follow) {
        try { map.setView(latlng, map.getZoom() || 14, { animate: true }); } catch {}
      }
    } else {
      if (userMarkerRef.current) {
        try { userMarkerRef.current.remove(); } catch {}
        userMarkerRef.current = null;
      }
    }
    return () => {};
  }, [userLocation, follow]);

  // Fallback for non-web platforms or loading states
  if (Platform.OS !== 'web' || loadError) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.fallbackTitle}>🗺️ Map View</Text>
        <Text style={styles.fallbackSubtitle}>
          {loadError ? 'Map failed to load' : 'Map available on web platform'}
        </Text>
        {state.milestones.length > 0 && (
          <View style={styles.milestonesList}>
            <Text style={styles.milestonesTitle}>Your Route:</Text>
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
    );
  }

  // Return the map container for web
  return (
    <View style={styles.container}>
      <div
        ref={mapRef}
        style={{
          width: '100%',
          height: '100%',
          minHeight: '400px',
          borderRadius: '12px',
          overflow: 'hidden',
          backgroundColor: '#E5E7EB'
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    margin: 16,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  fallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    margin: 16,
    borderRadius: 12,
    padding: 20,
  },
  fallbackTitle: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#374151',
    marginBottom: 8,
    textAlign: 'center',
  },
  fallbackSubtitle: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  milestonesList: {
    width: '100%',
    maxWidth: 400,
  },
  milestonesTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#374151',
    marginBottom: 16,
    textAlign: 'center',
  },
  milestoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  milestoneNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#14B8A6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  milestoneNumberText: {
    color: '#FFFFFF',
    fontSize: 14,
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
