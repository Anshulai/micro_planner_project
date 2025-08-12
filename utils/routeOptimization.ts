import { Coordinates, Milestone, OptimizedRoute, RouteSegment } from '@/types';

// Calculate distance between two coordinates using Haversine formula
export const calculateDistance = (coord1: Coordinates, coord2: Coordinates): number => {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(coord2.latitude - coord1.latitude);
  const dLon = toRadians(coord2.longitude - coord1.longitude);
  
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(coord1.latitude)) * Math.cos(toRadians(coord2.latitude)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in kilometers
};

const toRadians = (degrees: number): number => {
  return degrees * (Math.PI / 180);
};

// Calculate distance matrix between all points
const calculateDistanceMatrix = (points: Coordinates[]): number[][] => {
  const matrix: number[][] = [];
  
  for (let i = 0; i < points.length; i++) {
    matrix[i] = [];
    for (let j = 0; j < points.length; j++) {
      if (i === j) {
        matrix[i][j] = 0;
      } else {
        matrix[i][j] = calculateDistance(points[i], points[j]);
      }
    }
  }
  
  return matrix;
};

// Nearest Neighbor TSP algorithm
const nearestNeighborTSP = (distanceMatrix: number[][], startIndex: number = 0): number[] => {
  const n = distanceMatrix.length;
  const visited = new Array(n).fill(false);
  const route = [startIndex];
  visited[startIndex] = true;
  
  let currentNode = startIndex;
  
  for (let i = 1; i < n; i++) {
    let nearestNode = -1;
    let nearestDistance = Infinity;
    
    for (let j = 0; j < n; j++) {
      if (!visited[j] && distanceMatrix[currentNode][j] < nearestDistance) {
        nearestDistance = distanceMatrix[currentNode][j];
        nearestNode = j;
      }
    }
    
    if (nearestNode !== -1) {
      route.push(nearestNode);
      visited[nearestNode] = true;
      currentNode = nearestNode;
    }
  }
  
  return route;
};

// 2-opt optimization for route improvement
const twoOptOptimization = (route: number[], distanceMatrix: number[][]): number[] => {
  let improved = true;
  let bestRoute = [...route];
  let bestDistance = calculateRouteDistance(bestRoute, distanceMatrix);
  
  while (improved) {
    improved = false;
    
    for (let i = 1; i < route.length - 2; i++) {
      for (let j = i + 1; j < route.length; j++) {
        // Create new route by reversing the segment between i and j
        const newRoute = [...bestRoute];
        const segment = newRoute.slice(i, j + 1).reverse();
        newRoute.splice(i, j - i + 1, ...segment);
        
        const newDistance = calculateRouteDistance(newRoute, distanceMatrix);
        
        if (newDistance < bestDistance) {
          bestRoute = newRoute;
          bestDistance = newDistance;
          improved = true;
        }
      }
    }
  }
  
  return bestRoute;
};

const calculateRouteDistance = (route: number[], distanceMatrix: number[][]): number => {
  let totalDistance = 0;
  for (let i = 0; i < route.length - 1; i++) {
    const fromIndex = route[i];
    const toIndex = route[i + 1];
    totalDistance += distanceMatrix[fromIndex][toIndex];
  }
  return totalDistance;
};

// Find optimal starting point based on current location
const findOptimalStartingPoint = (
  milestones: Milestone[], 
  currentLocation: Coordinates
): number => {
  let nearestIndex = 0;
  let nearestDistance = Infinity;
  
  milestones.forEach((milestone, index) => {
    const distance = calculateDistance(currentLocation, milestone.coordinates);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  
  return nearestIndex;
};

// Generate route segments with directions
const generateRouteSegments = (optimizedOrder: number[], milestones: Milestone[]): RouteSegment[] => {
  const segments: RouteSegment[] = [];
  
  for (let i = 0; i < optimizedOrder.length - 1; i++) {
    const from = milestones[optimizedOrder[i]].coordinates;
    const to = milestones[optimizedOrder[i + 1]].coordinates;
    const distance = calculateDistance(from, to);
    // Estimate walking time: ~5km/h = 0.083km/min
    const duration = Math.round(distance / 0.083);
    
    segments.push({
      from,
      to,
      distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
      duration
    });
  }
  
  return segments;
};

// Main route optimization function
export const optimizeRoute = (
  milestones: Milestone[],
  currentLocation: Coordinates
): OptimizedRoute => {
  if (milestones.length < 2) {
    throw new Error('Route must have at least 2 milestones');
  }
  
  // Handle simple 2-milestone route
  if (milestones.length === 2) {
    // For 2 milestones, just create a simple direct route
    const coords = milestones.map(m => m.coordinates);
    const distance = calculateDistance(coords[0], coords[1]);
    
    // Determine optimal order based on distance from current location
    const distToFirst = calculateDistance(currentLocation, coords[0]);
    const distToSecond = calculateDistance(currentLocation, coords[1]);
    
    const optimizedMilestones = distToFirst <= distToSecond 
      ? milestones.map((m, i) => ({ ...m, order: i + 1 }))
      : [{ ...milestones[1], order: 1 }, { ...milestones[0], order: 2 }];
    
    const totalDistance = distance;
    const travelTime = Math.round(totalDistance / 0.083); // Walking time
    const milestoneTime = optimizedMilestones.reduce((sum, m) => sum + m.estimatedDuration, 0);
    const estimatedTotalTime = travelTime + milestoneTime;
    
    // Simple route segments for 2 milestones
    const routeSegments = [{
      from: optimizedMilestones[0].coordinates,
      to: optimizedMilestones[1].coordinates,
      distance: totalDistance,
      duration: travelTime
    }];
    
    return {
      milestones: optimizedMilestones,
      totalDistance: Math.round(totalDistance * 100) / 100,
      estimatedTotalTime,
      startingPoint: currentLocation,
      routeSegments,
      createdAt: new Date(),
      isActive: false
    };
  }
  
  // Handle 3+ milestones with full TSP optimization
  const allPoints = [currentLocation, ...milestones.map(m => m.coordinates)];
  const distanceMatrix = calculateDistanceMatrix(allPoints);
  
  // Find optimal starting milestone
  const optimalStartIndex = findOptimalStartingPoint(milestones, currentLocation);
  
  // Create milestone-only distance matrix for TSP
  const milestoneCoords = milestones.map(m => m.coordinates);
  const milestoneMatrix = calculateDistanceMatrix(milestoneCoords);
  
  // Apply TSP algorithms
  const nearestNeighborRoute = nearestNeighborTSP(milestoneMatrix, optimalStartIndex);
  const optimizedOrder = twoOptOptimization(nearestNeighborRoute, milestoneMatrix);
  
  // Reorder milestones according to optimized route
  const optimizedMilestones = optimizedOrder.map((index, order) => ({
    ...milestones[index],
    order: order + 1
  }));
  
  // Calculate total metrics
  const totalDistance = calculateRouteDistance(optimizedOrder, milestoneMatrix);
  const travelTime = Math.round(totalDistance / 0.083); // Walking time
  const milestoneTime = optimizedMilestones.reduce((sum, m) => sum + m.estimatedDuration, 0);
  const estimatedTotalTime = travelTime + milestoneTime;
  
  // Generate route segments
  const routeSegments = generateRouteSegments(optimizedOrder, milestones);
  
  return {
    milestones: optimizedMilestones,
    totalDistance: Math.round(totalDistance * 100) / 100,
    estimatedTotalTime,
    startingPoint: currentLocation,
    routeSegments,
    createdAt: new Date(),
    isActive: false
  };
};

// Check if user is within milestone radius
export const isWithinMilestoneRadius = (
  userLocation: Coordinates,
  milestone: Milestone,
  radiusMeters: number = 75
): boolean => {
  const distance = calculateDistance(userLocation, milestone.coordinates);
  return distance * 1000 <= radiusMeters; // Convert km to meters
};

// Calculate ETA for remaining milestones
export const calculateRemainingTime = (
  route: OptimizedRoute,
  currentMilestoneIndex: number
): number => {
  if (currentMilestoneIndex >= route.milestones.length) return 0;
  
  const remainingMilestones = route.milestones.slice(currentMilestoneIndex);
  const remainingSegments = route.routeSegments.slice(currentMilestoneIndex);
  
  const remainingMilestoneTime = remainingMilestones.reduce(
    (sum, m) => sum + m.estimatedDuration, 0
  );
  const remainingTravelTime = remainingSegments.reduce(
    (sum, s) => sum + s.duration, 0
  );
  
  return remainingMilestoneTime + remainingTravelTime;
};