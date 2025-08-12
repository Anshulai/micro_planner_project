# Route Optimization Technical Documentation

This document explains the route optimization approach used in the Micro‑Adventure Route Planner.

## Goals
- Order milestones (3–10) to minimize total travel distance/time.
- Be fast and deterministic on mobile devices.
- Work offline using only coordinates.

## Inputs and Outputs
- Input: Array of `Milestone { id, name, coordinates { latitude, longitude }, estimatedDuration }` and `currentLocation`.
- Output: `OptimizedRoute` with ordered milestones, total distance (km), estimated total time (min), and route segments with distances and durations.

## Distance Model
- Haversine distance between coordinates (kilometers).
- Assumes walking speed ≈ 5 km/h (0.083 km/min) to estimate travel time.

## Algorithm Overview
1. Build distance matrix D for all milestones using Haversine.
2. Choose starting milestone as the one closest to the currentLocation.
3. Construct an initial tour with Nearest Neighbor (NN): from start, repeatedly visit the nearest unvisited milestone.
4. Improve the tour with 2‑opt:
   - For all index pairs (i, j), reverse the sub‑path [i..j] if it reduces total distance.
   - Repeat until no improvement.
5. Compute total distance, travel time, milestone dwell time, and per‑segment details.

## Pseudocode
```
function optimizeRoute(milestones, currentLocation):
  if len(milestones) < 2: error
  if len(milestones) == 2: return direct route with best start by proximity

  Dm = distance_matrix(milestones)
  start = argmin_m distance(currentLocation, m.coordinates)
  route = nearest_neighbor(Dm, start)
  route = two_opt(route, Dm)

  ordered = assign_order(milestones, route)
  totalDist = path_length(route, Dm)
  travelTime = round(totalDist / 0.083)
  milestoneTime = sum(m.estimatedDuration for m in ordered)
  segments = segments_from_route(route, milestones)

  return { milestones: ordered, totalDistance: round(totalDist, 2),
           estimatedTotalTime: travelTime + milestoneTime,
           startingPoint: currentLocation, routeSegments: segments }
```

## Complexity
- Distance matrix: O(n^2).
- Nearest Neighbor: O(n^2).
- 2‑opt: O(k·n^2) where k is the number of improvement passes (small for n ≤ 10).
- Overall: Efficient for mobile with n ≤ 10.

## Trade‑offs and Design Decisions
- Heuristic (NN + 2‑opt) chosen for speed and simplicity over exact solvers.
- Haversine distances used to avoid network calls; avoids road network dependency.
- Start point tied to user proximity to reduce initial travel overhead.
- Deterministic improvement loop for predictable UX.

## Limitations
- Ignores traffic, one‑way roads, elevation, and mode‑specific constraints.
- Haversine distance may differ from actual road distance; estimates are conservative for walking.
- For vehicle routing with constraints, consider OSRM/Google Directions APIs and time‑dependent costs.

## Extensibility
- Plug in road network distances by replacing `calculateDistance` with API‑backed costs.
- Add time windows or priorities by modifying the cost function.
- Swap 2‑opt with 3‑opt/lin‑kernighan for higher quality at higher compute cost.

## References
- 2‑opt heuristic: Croes, G. A. (1958).
- Haversine formula for great‑circle distances.
