import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  Linking,
} from 'react-native';
import { 
  ArrowLeft, 
  X,
  ExternalLink,
  Car,
  Bus,
  Train,
  Bike,
  Plane,
  Footprints,
} from 'lucide-react-native';
import { useApp } from '@/context/AppContext';
import { SimpleWebMap } from './SimpleWebMap';
import * as Location from 'expo-location';
// @ts-ignore - types may be missing in some environments
import * as Speech from 'expo-speech';

const { width } = Dimensions.get('window');

interface RouteResultsPageProps {
  onBack: () => void;
}

// Removed transport modes and navigation controls per request

export const RouteResultsPage: React.FC<RouteResultsPageProps> = ({ onBack }) => {
  const { state } = useApp();
  const [selectedTransport, setSelectedTransport] = useState<'car' | 'bus' | 'train' | 'bike' | 'plane' | 'walk'>('car');
  const [summaries, setSummaries] = useState<{ car?: { distanceKm: number; durationMin: number }; bus?: { distanceKm: number; durationMin: number }; bike?: { distanceKm: number; durationMin: number } }>({});
  const [navigating, setNavigating] = useState(false);
  const [navSteps, setNavSteps] = useState<Array<{ text: string; distance: number; duration: number; lon?: number; lat?: number; type?: string; modifier?: string }>>([]);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const locationSubRef = useRef<Location.LocationSubscription | null>(null);
  const [popularPlaces, setPopularPlaces] = useState<Array<{ id: string; name: string; lat: number; lon: number; category?: string; distance?: number }>>([]);
  const [popularAlong, setPopularAlong] = useState<Array<{ id: string; name: string; lat: number; lon: number; category?: string; distanceFromStart?: number }>>([]);

  if (!state.optimizedRoute) {
    return null;
  }

  const route = state.optimizedRoute;
  
  // Route details calculation based on selected transport (UI-only; map routing uses driving)
  const getRouteDetails = () => {
    const baseTime = route.estimatedTotalTime; // minutes
    const baseDistance = route.totalDistance; // assume miles
    switch (selectedTransport) {
      case 'car':
        return { time: baseTime, distance: baseDistance, unit: 'miles' };
      case 'bus':
        return { time: Math.round(baseTime * 1.5), distance: baseDistance * 1.1, unit: 'miles' };
      case 'train':
        return { time: Math.round(baseTime * 0.8), distance: baseDistance * 1.05, unit: 'miles' };
      case 'bike':
        return { time: Math.round(baseTime * 3), distance: baseDistance * 0.95, unit: 'miles' };
      case 'plane':
        return { time: Math.round(baseTime * 0.3), distance: baseDistance * 0.7, unit: 'miles' };
      default:
        return { time: baseTime, distance: baseDistance, unit: 'miles' };
    }
  };
  const routeDetails = getRouteDetails();
  const totalTimeHours = Math.floor(routeDetails.time / 60);
  const totalTimeMinutes = routeDetails.time % 60;

  // Map UI transport to OSRM profile used by web map
  const osrmProfile: 'driving' | 'cycling' | 'foot' = useMemo(() => {
    if (selectedTransport === 'bike') return 'cycling';
    if (selectedTransport === 'walk') return 'foot';
    return 'driving';
  }, [selectedTransport]);

  // Fetch OSRM summaries for car and bike; estimate bus based on car
  useEffect(() => {
    const r = state.optimizedRoute;
    if (!r || r.milestones.length < 2) return;

    const coordsStr = r.milestones.map(m => `${m.coordinates.longitude},${m.coordinates.latitude}`).join(';');

    const fetchProfile = async (profile: 'driving' | 'cycling') => {
      const url = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=false`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('OSRM failed');
      const data = await res.json();
      const route = data?.routes?.[0];
      if (!route) throw new Error('No route');
      const distanceKm = route.distance / 1000; // meters -> km
      const durationMin = Math.round(route.duration / 60); // seconds -> minutes
      return { distanceKm, durationMin };
    };

    (async () => {
      try {
        const car = await fetchProfile('driving');
        // Bus estimated from car timings (traffic/bus stops overhead)
        const bus = { distanceKm: car.distanceKm, durationMin: Math.round(car.durationMin * 1.4) };
        let bike: { distanceKm: number; durationMin: number } | undefined = undefined;
        try {
          bike = await fetchProfile('cycling');
        } catch (e) {
          // Fallback if cycling fails: scale from car
          bike = { distanceKm: car.distanceKm * 0.95, durationMin: Math.round(car.durationMin * 3) };
        }
        setSummaries({ car, bus, bike });
      } catch (e) {
        // As a fallback, derive estimates from current route totals
        const baseKm = (r.totalDistance || 0) * 1.60934; // assuming stored miles -> km
        const baseMin = r.estimatedTotalTime || 0;
        setSummaries({
          car: { distanceKm: baseKm, durationMin: baseMin },
          bus: { distanceKm: baseKm, durationMin: Math.round(baseMin * 1.4) },
          bike: { distanceKm: baseKm * 0.95, durationMin: Math.round(baseMin * 3) },
        });
      }
    })();
  }, [state.optimizedRoute]);

  // Fetch popular places along the route corridor by sampling OSRM geometry
  useEffect(() => {
    const r = state.optimizedRoute;
    if (!r || r.milestones.length < 2) return;
    const coordsStr = r.milestones.map(m => `${m.coordinates.longitude},${m.coordinates.latitude}`).join(';');
    const profile = osrmProfile;
    const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=full&geometries=geojson`;
    (async () => {
      try {
        const res = await fetch(osrmUrl);
        if (!res.ok) throw new Error('OSRM geometry failed');
        const data = await res.json();
        const coords: Array<[number, number]> = data?.routes?.[0]?.geometry?.coordinates || [];
        if (!coords.length) {
          setPopularAlong([]);
          return;
        }
        // sample up to 6 points along the polyline (skip endpoints to avoid duplicate with near-destination section)
        const samples: Array<[number, number]> = [];
        const k = Math.min(6, Math.max(2, Math.floor(coords.length / 20)));
        for (let i = 1; i <= k; i++) {
          const idx = Math.floor((i / (k + 1)) * (coords.length - 1));
          samples.push(coords[idx]);
        }
        if (!samples.length) {
          setPopularAlong([]);
          return;
        }
        // Build a single Overpass query aggregating all sample points
        const radius = 1500; // meters
        const parts = samples.map(([lon, lat]) => `
          node(around:${radius},${lat},${lon})[tourism];
          node(around:${radius},${lat},${lon})[historic];
          node(around:${radius},${lat},${lon})[amenity=place_of_worship];
          node(around:${radius},${lat},${lon})[amenity=restaurant];
          node(around:${radius},${lat},${lon})[natural=peak];
          node(around:${radius},${lat},${lon})[leisure=park];
        `).join('\n');
        const overpassQuery = `
          [out:json][timeout:30];
          (
            ${parts}
          );
          out center 80;
        `;
        const url = 'https://overpass-api.de/api/interpreter';
        const opRes = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `data=${encodeURIComponent(overpassQuery)}` });
        if (!opRes.ok) throw new Error('Overpass route request failed');
        const opData = await opRes.json();
        const seen = new Set<string>();
        const list = (opData.elements || [])
          .map((el: any) => ({
            id: String(el.id),
            name: el.tags?.name || el.tags?.['name:en'] || 'Unnamed place',
            lat: el.lat || el.center?.lat,
            lon: el.lon || el.center?.lon,
            category: el.tags?.tourism || el.tags?.historic || el.tags?.amenity || el.tags?.natural || el.tags?.leisure,
          }))
          .filter((p: any) => p.lat && p.lon)
          .filter((p: any) => {
            const key = `${p.id}-${p.lat.toFixed(5)}-${p.lon.toFixed(5)}`;
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        // Score by distance from route start to favor earlier places first
        const start = r.milestones[0].coordinates;
        const scored = list.map((p: any) => ({
          ...p,
          distanceFromStart: distanceMeters(start.latitude, start.longitude, p.lat, p.lon),
        }));
        scored.sort((a: any, b: any) => (a.distanceFromStart ?? 0) - (b.distanceFromStart ?? 0));
        setPopularAlong(scored.slice(0, 10));
      } catch (e) {
        setPopularAlong([]);
      }
    })();
  }, [state.optimizedRoute, osrmProfile]);

  // Fetch turn-by-turn steps when navigation starts
  useEffect(() => {
    const r = state.optimizedRoute;
    if (!navigating || !r || r.milestones.length < 2) return;
    const coordsStr = r.milestones.map(m => `${m.coordinates.longitude},${m.coordinates.latitude}`).join(';');
    const profile = osrmProfile;
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=false&steps=true&geometries=geojson`;
    (async () => {
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error('OSRM steps failed');
        const data = await res.json();
        const legs = data?.routes?.[0]?.legs || [];
        const steps: Array<{ text: string; distance: number; duration: number; lon?: number; lat?: number; type?: string; modifier?: string }> = [];
        for (const leg of legs) {
          for (const s of leg.steps || []) {
            const maneuver = s.maneuver || {};
            const type = maneuver.type || '';
            const mod = maneuver.modifier ? ` ${maneuver.modifier}` : '';
            const road = s.name ? ` onto ${s.name}` : '';
            const text = `${type}${mod}${road}`.trim() || 'Proceed';
            const loc = maneuver.location || s.geometry?.coordinates?.[0] || null; // [lon, lat]
            steps.push({ text, distance: s.distance || 0, duration: s.duration || 0, lon: loc ? loc[0] : undefined, lat: loc ? loc[1] : undefined, type, modifier: maneuver.modifier });
          }
        }
        setNavSteps(steps);
        setCurrentStepIndex(0);
        // Speak first instruction
        try { Speech.stop(); } catch {}
        try { if (steps[0]?.text) Speech.speak(steps[0].text, { language: 'en', rate: 1.0, pitch: 1.0 }); } catch {}
      } catch (e) {
        // Fallback: show milestones as coarse steps
        const steps = r.milestones.map((m, idx) => ({ text: `Go to ${m.name}`, distance: 0, duration: 0 }));
        setNavSteps(steps);
        setCurrentStepIndex(0);
      }
    })();
  }, [navigating, osrmProfile, state.optimizedRoute]);

  // Fetch popular places near the destination using Overpass (free OSM)
  useEffect(() => {
    const r = state.optimizedRoute;
    if (!r || r.milestones.length < 1) return;
    const dest = r.milestones[r.milestones.length - 1];
    const { latitude, longitude } = dest.coordinates;
    const radius = 3000; // meters
    const query = `
      [out:json][timeout:25];
      (
        node(around:${radius},${latitude},${longitude})[tourism];
        node(around:${radius},${latitude},${longitude})[historic];
        node(around:${radius},${latitude},${longitude})[amenity=place_of_worship];
        node(around:${radius},${latitude},${longitude})[amenity=restaurant];
        node(around:${radius},${latitude},${longitude})[natural=peak];
        node(around:${radius},${latitude},${longitude})[leisure=park];
      );
      out center 40;
    `;
    const url = 'https://overpass-api.de/api/interpreter';
    (async () => {
      try {
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: `data=${encodeURIComponent(query)}` });
        if (!res.ok) throw new Error('Overpass request failed');
        const data = await res.json();
        const list = (data.elements || [])
          .map((el: any) => ({
            id: String(el.id),
            name: el.tags?.name || el.tags?.['name:en'] || 'Unnamed place',
            lat: el.lat || el.center?.lat,
            lon: el.lon || el.center?.lon,
            category: el.tags?.tourism || el.tags?.historic || el.tags?.amenity || el.tags?.natural || el.tags?.leisure,
          }))
          .filter((p: any) => p.lat && p.lon)
          .slice(0, 12);
        // Compute distance from destination for sorting
        const withDist = list.map((p: any) => ({
          ...p,
          distance: distanceMeters(latitude, longitude, p.lat, p.lon),
        }));
        withDist.sort((a: any, b: any) => (a.distance ?? 0) - (b.distance ?? 0));
        setPopularPlaces(withDist.slice(0, 8));
      } catch (e) {
        setPopularPlaces([]);
      }
    })();
  }, [state.optimizedRoute]);

  const navigateToPOI = async (poi: { lat: number; lon: number; name: string }) => {
    // Build OSRM route from current user location (if available) or origin milestone to the POI
    const r = state.optimizedRoute;
    if (!r || r.milestones.length < 1) return;
    const origin = userLocation ? { lat: userLocation.latitude, lon: userLocation.longitude } : { lat: r.milestones[0].coordinates.latitude, lon: r.milestones[0].coordinates.longitude };
    const coordsStr = `${origin.lon},${origin.lat};${poi.lon},${poi.lat}`;
    const profile = osrmProfile;
    const url = `https://router.project-osrm.org/route/v1/${profile}/${coordsStr}?overview=false&steps=true&geometries=geojson`;
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('OSRM steps failed');
      const data = await res.json();
      const legs = data?.routes?.[0]?.legs || [];
      const steps: Array<{ text: string; distance: number; duration: number; lon?: number; lat?: number; type?: string; modifier?: string }> = [];
      for (const leg of legs) {
        for (const s of leg.steps || []) {
          const maneuver = s.maneuver || {};
          const type = maneuver.type || '';
          const mod = maneuver.modifier ? ` ${maneuver.modifier}` : '';
          const road = s.name ? ` onto ${s.name}` : '';
          const text = `${type}${mod}${road}`.trim() || 'Proceed';
          const loc = maneuver.location || s.geometry?.coordinates?.[0] || null; // [lon, lat]
          steps.push({ text, distance: s.distance || 0, duration: s.duration || 0, lon: loc ? loc[0] : undefined, lat: loc ? loc[1] : undefined, type, modifier: maneuver.modifier });
        }
      }
      setNavSteps(steps);
      setCurrentStepIndex(0);
      setNavigating(true);
      try { Speech.stop(); } catch {}
      try { if (steps[0]?.text) Speech.speak(steps[0].text, { language: 'en', rate: 1.0, pitch: 1.0 }); } catch {}
    } catch (e) {
      Alert.alert('Routing error', 'Could not create directions to the selected place.');
    }
  };

  // Start/stop user location watch when navigating toggles
  useEffect(() => {
    const startWatch = async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;
        const sub = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 2000,
            distanceInterval: 5,
          },
          (loc) => {
            setUserLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
          }
        );
        locationSubRef.current = sub as unknown as Location.LocationSubscription;
      } catch (e) {
        // ignore
      }
    };
    if (navigating) {
      startWatch();
    } else {
      if (locationSubRef.current) {
        try { (locationSubRef.current as any).remove(); } catch {}
        locationSubRef.current = null;
      }
      setUserLocation(null);
      setCurrentStepIndex(0);
      Speech.stop();
    }
    return () => {};
  }, [navigating]);

  // Advance step based on proximity and speak instructions when step changes
  useEffect(() => {
    if (!navigating || !userLocation || navSteps.length === 0) return;
    const idx = currentStepIndex;
    const step = navSteps[idx];
    if (!step || step.lat == null || step.lon == null) return;
    const d = distanceMeters(userLocation.latitude, userLocation.longitude, step.lat, step.lon);
    if (d < 30) {
      const nextIdx = Math.min(idx + 1, navSteps.length - 1);
      if (nextIdx !== idx) {
        setCurrentStepIndex(nextIdx);
        try { Speech.stop(); } catch {}
        try { Speech.speak(navSteps[nextIdx].text, { language: 'en', rate: 1.0, pitch: 1.0 }); } catch {}
      }
    }
  }, [userLocation, navigating, navSteps, currentStepIndex]);

  const maneuverSymbol = (type?: string, modifier?: string) => {
    if (type === 'arrive') return '📍';
    if (type === 'depart') return '▶';
    if (type === 'roundabout') return '🛑';
    switch (modifier) {
      case 'left': return '⬅';
      case 'slight left': return '↖';
      case 'sharp left': return '⤺';
      case 'right': return '➡';
      case 'slight right': return '↗';
      case 'sharp right': return '⤻';
      case 'uturn': return '⤴';
      case 'straight':
      default:
        return '⬆';
    }
  };

  // Haversine distance utility
  const distanceMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371000; // m
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const handleOpenInMaps = () => {
    if (route.milestones.length >= 2) {
      const start = route.milestones[0];
      const end = route.milestones[route.milestones.length - 1];
      
      // Create Google Maps URL
      const mapsUrl = `https://www.google.com/maps/dir/${start.coordinates.latitude},${start.coordinates.longitude}/${end.coordinates.latitude},${end.coordinates.longitude}`;
      
      Linking.openURL(mapsUrl).catch(() => {
        Alert.alert('Error', 'Could not open maps application.');
      });
    }
  };

  // Removed options and save handlers per request

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerButton} onPress={onBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Map</Text>
        </View>
        {/* Options button removed */}
      </View>

      {/* Map with overlay panels */}
      <View style={styles.mapContainer}>
        {/* Map Header */}
        <View style={styles.mapHeader}>
          <TouchableOpacity style={styles.mapCloseButton} onPress={onBack}>
            <X size={20} color="#6B7280" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.mapExpandButton} onPress={handleOpenInMaps}>
            <ExternalLink size={16} color="#6B7280" />
          </TouchableOpacity>
        </View>

        {/* Transport Mode Selector */}
        <View style={[styles.transportModes, { position: 'absolute', top: 64, left: 16, right: 16 }] }>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'car' && styles.activeTransport]}
            onPress={() => setSelectedTransport('car')}
          >
            <Car size={20} color={selectedTransport === 'car' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'bus' && styles.activeTransport]}
            onPress={() => setSelectedTransport('bus')}
          >
            <Bus size={20} color={selectedTransport === 'bus' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'train' && styles.activeTransport]}
            onPress={() => setSelectedTransport('train')}
          >
            <Train size={20} color={selectedTransport === 'train' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'bike' && styles.activeTransport]}
            onPress={() => setSelectedTransport('bike')}
          >
            <Bike size={20} color={selectedTransport === 'bike' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'walk' && styles.activeTransport]}
            onPress={() => setSelectedTransport('walk')}
          >
            <Footprints size={20} color={selectedTransport === 'walk' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.transportButton, selectedTransport === 'plane' && styles.activeTransport]}
            onPress={() => setSelectedTransport('plane')}
          >
            <Plane size={20} color={selectedTransport === 'plane' ? "#4285F4" : "#6B7280"} />
          </TouchableOpacity>
        </View>

        {/* Route Summary Panel */}
        <View style={{ position: 'absolute', top: 120, left: 16, right: 16 }}>
          <View style={styles.routeSummary}>
            <View style={styles.routeTimeDistance}>
              <Text style={styles.routeTime}>
                {totalTimeHours > 0 ? `${totalTimeHours}h ` : ''}{totalTimeMinutes} min
              </Text>
              <Text style={styles.routeDistance}>{routeDetails.distance.toFixed(1)} {routeDetails.unit}</Text>
            </View>
            <Text style={styles.routeDescription}>
              via {route.milestones[1]?.name || 'optimized route'}
            </Text>
            <Text style={styles.routeTraffic}>
              {totalTimeHours > 0 ? `${totalTimeHours}h ` : ''}{totalTimeMinutes} min without traffic
            </Text>

            {/* Simple alternative routes preview (static UI) */}
            <View style={styles.alternativeRoutes}>
              <View style={styles.alternativeRoute}>
                <Text style={styles.alternativeRouteTime}>
                  {totalTimeHours > 0 ? `${totalTimeHours + 1}h ` : ''}{totalTimeMinutes + 12} min
                </Text>
                <Text style={styles.alternativeRouteDesc}>via Highway Route</Text>
              </View>
              <View style={styles.alternativeRoute}>
                <Text style={styles.alternativeRouteTime}>
                  {totalTimeHours > 0 ? `${totalTimeHours}h ` : ''}{totalTimeMinutes + 6} min
                </Text>
                <Text style={styles.alternativeRouteDesc}>via Scenic Route</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Maneuver banner */}
        {navigating && navSteps[currentStepIndex] && (
          <View style={styles.maneuverBanner}>
            <Text style={styles.maneuverIcon}>{maneuverSymbol(navSteps[currentStepIndex].type, navSteps[currentStepIndex].modifier)} </Text>
            <Text style={styles.maneuverText}>{navSteps[currentStepIndex].text}</Text>
          </View>
        )}

        {/* Interactive Map */}
        <SimpleWebMap osrmProfile={osrmProfile} userLocation={userLocation} follow={navigating} />

        {/* Side Panel with mode summaries and navigation */}
        <View style={styles.sidePanel}>
          <Text style={styles.sideTitle}>Travel options</Text>

          <View style={styles.sideRow}>
            <Car size={18} color="#1F2937" />
            <Text style={styles.sideLabel}>Car</Text>
            <Text style={styles.sideValue}>
              {(summaries.car?.distanceKm ?? 0).toFixed(1)} km • {summaries.car?.durationMin ?? 0} min
            </Text>
          </View>

          <View style={styles.sideRow}>
            <Bus size={18} color="#1F2937" />
            <Text style={styles.sideLabel}>Bus</Text>
            <Text style={styles.sideValue}>
              {(summaries.bus?.distanceKm ?? 0).toFixed(1)} km • {summaries.bus?.durationMin ?? 0} min
            </Text>
          </View>

          <View style={styles.sideRow}>
            <Bike size={18} color="#1F2937" />
            <Text style={styles.sideLabel}>Cycle</Text>
            <Text style={styles.sideValue}>
              {(summaries.bike?.distanceKm ?? 0).toFixed(1)} km • {summaries.bike?.durationMin ?? 0} min
            </Text>
          </View>

          <TouchableOpacity
            style={styles.navButton}
            onPress={() => setNavigating(true)}
          >
            <Text style={styles.navButtonText}>Start Navigation</Text>
          </TouchableOpacity>
        </View>

        {/* In-page Navigation Panel */}
        {navigating && (
          <View style={styles.navPanel}>
            <View style={styles.navPanelHeader}>
              <Text style={styles.navPanelTitle}>Navigation</Text>
              <TouchableOpacity onPress={() => setNavigating(false)} style={styles.navPanelClose}>
                <X size={18} color="#111827" />
              </TouchableOpacity>
            </View>
            <View style={styles.navPanelBody}>
              {navSteps.map((s, idx) => (
                <View key={`${idx}-${s.text}`} style={[styles.navStep, idx === currentStepIndex && styles.navStepActive]}>
                  <View style={styles.navStepNumber}><Text style={styles.navStepNumberText}>{idx + 1}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.navStepTitle}>{maneuverSymbol(s.type, s.modifier)}  {s.text}</Text>
                    <Text style={styles.navStepAddress}>
                      {(s.distance/1000).toFixed(1)} km • {Math.round(s.duration/60)} min
                    </Text>
                  </View>
                </View>
              ))}
              {popularPlaces.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: '#111827', marginBottom: 6 }}>Popular near destination</Text>
                  {popularPlaces.map((p) => (
                    <View key={p.id} style={styles.popularItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.popularTitle}>{p.name}</Text>
                        <Text style={styles.popularMeta}>{p.category || 'place'} • {(p.distance ? p.distance/1000 : 0).toFixed(1)} km</Text>
                      </View>
                      <TouchableOpacity onPress={() => navigateToPOI(p)} style={styles.popularGoButton}>
                        <Text style={styles.popularGoText}>Go</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
              {popularAlong.length > 0 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={{ fontFamily: 'Inter-Bold', fontSize: 14, color: '#111827', marginBottom: 6 }}>Popular along route</Text>
                  {popularAlong.map((p) => (
                    <View key={p.id} style={styles.popularItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.popularTitle}>{p.name}</Text>
                        <Text style={styles.popularMeta}>{p.category || 'place'}</Text>
                      </View>
                      <TouchableOpacity onPress={() => navigateToPOI(p)} style={styles.popularGoButton}>
                        <Text style={styles.popularGoText}>Go</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  headerButton: {
    padding: 8,
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
  },
  leftPanel: {
    width: width * 0.45,
    backgroundColor: '#4285F4',
    paddingVertical: 16,
  },
  transportModes: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  transportButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeTransport: {
    backgroundColor: '#FFFFFF',
  },
  routeSummary: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  routeTimeDistance: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 4,
  },
  routeTime: {
    fontSize: 24,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginRight: 12,
  },
  routeDistance: {
    fontSize: 16,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
  },
  routeDescription: {
    fontSize: 14,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  routeTraffic: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  alternativeRoutes: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.2)',
  },
  alternativeRoute: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    marginBottom: 6,
  },
  alternativeRouteTime: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
  },
  alternativeRouteDesc: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
  },
  routeSteps: {
    flex: 1,
    paddingHorizontal: 16,
  },
  routeStep: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  stepIndicator: {
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
  },
  startDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#4285F4',
  },
  endDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EA4335',
  },
  stopDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stopNumber: {
    fontSize: 10,
    fontFamily: 'Inter-Bold',
    color: '#4285F4',
  },
  stepLine: {
    position: 'absolute',
    top: 12,
    width: 2,
    height: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  stepAddress: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 2,
  },
  stepDuration: {
    fontSize: 11,
    fontFamily: 'Inter-Regular',
    color: 'rgba(255, 255, 255, 0.7)',
  },
  actionButtons: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  sendButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
  },
  sendButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  startNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B981',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  startNavButtonText: {
    fontSize: 12,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  optionsButton: {
    marginHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'center',
  },
  optionsButtonText: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#FFFFFF',
    letterSpacing: 1,
    marginLeft: 8,
  },
  rightPanel: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  mapHeader: {
    position: 'absolute',
    top: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
    zIndex: 10,
  },
  mapCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },

  // Side panel styles
  sidePanel: {
    position: 'absolute',
    top: 64,
    right: 16,
    width: 260,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
    gap: 8,
  },
  sideTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#1F2937',
    marginBottom: 6,
  },
  sideRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  sideLabel: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: '#374151',
    fontFamily: 'Inter-Regular',
  },
  sideValue: {
    fontSize: 13,
    color: '#111827',
    fontFamily: 'Inter-Bold',
  },
  navButton: {
    marginTop: 8,
    backgroundColor: '#10B981',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  navButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    letterSpacing: 0.3,
  },
  navPanel: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
    maxHeight: 240,
  },
  navPanelHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  navPanelTitle: {
    fontSize: 16,
    fontFamily: 'Inter-Bold',
    color: '#111827',
  },
  navPanelClose: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navPanelBody: {
    gap: 8,
  },
  navStep: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  navStepNumber: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#10B981',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  navStepNumberText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: 'Inter-Bold',
  },
  navStepTitle: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#111827',
  },
  navStepAddress: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
  },
  navStepActive: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#3B82F6',
  },
  maneuverBanner: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    backgroundColor: '#111827',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    zIndex: 20,
    opacity: 0.92,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  maneuverText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    textAlign: 'center',
  },
  maneuverIcon: {
    color: '#FFFFFF',
    fontSize: 16,
    marginRight: 6,
  },
  mapExpandButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },

  // Popular places styles
  popularItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
  },
  popularTitle: {
    fontSize: 14,
    fontFamily: 'Inter-Bold',
    color: '#111827',
  },
  popularMeta: {
    fontSize: 12,
    fontFamily: 'Inter-Regular',
    color: '#6B7280',
    marginTop: 2,
  },
  popularGoButton: {
    backgroundColor: '#3B82F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginLeft: 8,
  },
  popularGoText: {
    color: '#FFFFFF',
    fontFamily: 'Inter-Bold',
    fontSize: 12,
    letterSpacing: 0.3,
  },

});