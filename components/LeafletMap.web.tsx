import React, { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { useApp } from '@/context/AppContext';

// Leaflet types for TypeScript
declare global {
  interface Window {
    L: any;
  }
}

export const LeafletMap: React.FC = () => {
  const { state } = useApp();
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const routeLineRef = useRef<any>(null);

  useEffect(() => {
    // Load Leaflet CSS and JS dynamically
    const loadLeaflet = async () => {
      // Check if Leaflet is already loaded
      if (window.L) {
        initializeMap();
        return;
      }

      // Load Leaflet CSS
      const cssLink = document.createElement('link');
      cssLink.rel = 'stylesheet';
      cssLink.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      cssLink.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
      cssLink.crossOrigin = '';
      document.head.appendChild(cssLink);

      // Load Leaflet JS
      const script = document.createElement('script');
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
      script.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
      script.crossOrigin = '';
      script.onload = () => {
        // Load Leaflet Control Geocoder for search
        const geocoderCSS = document.createElement('link');
        geocoderCSS.rel = 'stylesheet';
        geocoderCSS.href = 'https://unpkg.com/leaflet-control-geocoder/dist/Control.Geocoder.css';
        document.head.appendChild(geocoderCSS);

        const geocoderScript = document.createElement('script');
        geocoderScript.src = 'https://unpkg.com/leaflet-control-geocoder/dist/Control.Geocoder.js';
        geocoderScript.onload = () => {
          initializeMap();
        };
        document.body.appendChild(geocoderScript);
      };
      document.body.appendChild(script);
    };

    const initializeMap = () => {
      if (!mapRef.current || leafletMapRef.current) return;

      const L = window.L;
      
      // Initialize map
      const map = L.map(mapRef.current).setView([40.7829, -73.9654], 13); // Default to Central Park

      // Add OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
      }).addTo(map);

      // Add search control
      if (L.Control && L.Control.Geocoder) {
        L.Control.geocoder({
          defaultMarkGeocode: false,
          placeholder: 'Search for places...',
          errorMessage: 'Nothing found.'
        }).on('markgeocode', function(e: any) {
          const bbox = e.geocode.bbox;
          const poly = L.polygon([
            bbox.getSouthEast(),
            bbox.getNorthEast(),
            bbox.getNorthWest(),
            bbox.getSouthWest()
          ]).addTo(map);
          map.fitBounds(poly.getBounds());
        }).addTo(map);
      }

      leafletMapRef.current = map;

      // Set user location if available
      if (state.currentLocation) {
        map.setView([state.currentLocation.latitude, state.currentLocation.longitude], 13);
        
        // Add user location marker
        L.marker([state.currentLocation.latitude, state.currentLocation.longitude])
          .addTo(map)
          .bindPopup('Your Location')
          .openPopup();
      }
    };

    loadLeaflet();

    return () => {
      // Cleanup
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  // Update markers when milestones change
  useEffect(() => {
    if (!leafletMapRef.current || !window.L) return;

    const L = window.L;
    const map = leafletMapRef.current;

    // Clear existing markers
    markersRef.current.forEach(marker => map.removeLayer(marker));
    markersRef.current = [];

    // Clear existing route line
    if (routeLineRef.current) {
      map.removeLayer(routeLineRef.current);
      routeLineRef.current = null;
    }

    // Add milestone markers
    if (state.optimizedRoute) {
      const coordinates: [number, number][] = [];
      
      state.optimizedRoute.milestones.forEach((milestone, index) => {
        const isCompleted = milestone.completed;
        const isCurrent = index === state.currentMilestoneIndex && state.isNavigating;
        
        // Create custom icon based on status
        const iconColor = isCompleted ? '#10B981' : isCurrent ? '#F97316' : '#14B8A6';
        const iconHtml = isCompleted 
          ? '✓' 
          : milestone.order.toString();

        const customIcon = L.divIcon({
          html: `<div style="
            background-color: ${iconColor};
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 3px solid white;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: ${isCompleted ? '16px' : '12px'};
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          ">${iconHtml}</div>`,
          className: 'custom-milestone-marker',
          iconSize: [30, 30],
          iconAnchor: [15, 15]
        });

        const marker = L.marker([milestone.coordinates.latitude, milestone.coordinates.longitude], {
          icon: customIcon
        }).addTo(map);

        marker.bindPopup(`
          <div>
            <h3 style="margin: 0 0 8px 0; color: #1F2937;">${milestone.name}</h3>
            <p style="margin: 0 0 4px 0; color: #6B7280; font-size: 12px;">${milestone.address}</p>
            <p style="margin: 0; color: #14B8A6; font-size: 12px;">
              ${milestone.estimatedDuration} minutes • ${isCompleted ? 'Completed' : isCurrent ? 'Current' : 'Upcoming'}
            </p>
          </div>
        `);

        markersRef.current.push(marker);
        coordinates.push([milestone.coordinates.latitude, milestone.coordinates.longitude]);
      });

      // Draw route line
      if (coordinates.length > 1) {
        routeLineRef.current = L.polyline(coordinates, {
          color: '#14B8A6',
          weight: 4,
          opacity: 0.8,
          dashArray: '10, 5'
        }).addTo(map);

        // Fit map to show all markers
        const group = new L.featureGroup(markersRef.current);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    } else if (state.milestones.length > 0) {
      // Show unoptimized milestones
      state.milestones.forEach((milestone, index) => {
        const customIcon = L.divIcon({
          html: `<div style="
            background-color: #6B7280;
            width: 24px;
            height: 24px;
            border-radius: 50%;
            border: 2px solid white;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-weight: bold;
            font-size: 10px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.3);
          ">${index + 1}</div>`,
          className: 'custom-milestone-marker',
          iconSize: [24, 24],
          iconAnchor: [12, 12]
        });

        const marker = L.marker([milestone.coordinates.latitude, milestone.coordinates.longitude], {
          icon: customIcon
        }).addTo(map);

        marker.bindPopup(`
          <div>
            <h3 style="margin: 0 0 8px 0; color: #1F2937;">${milestone.name}</h3>
            <p style="margin: 0 0 4px 0; color: #6B7280; font-size: 12px;">${milestone.address}</p>
            <p style="margin: 0; color: #6B7280; font-size: 12px;">
              ${milestone.estimatedDuration} minutes • Not optimized
            </p>
          </div>
        `);

        markersRef.current.push(marker);
      });

      if (markersRef.current.length > 0) {
        const group = new L.featureGroup(markersRef.current);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    }
  }, [state.milestones, state.optimizedRoute, state.currentMilestoneIndex, state.isNavigating]);

  return (
    <View style={styles.container}>
      <div
        ref={mapRef}
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 12,
          overflow: 'hidden'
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
});
