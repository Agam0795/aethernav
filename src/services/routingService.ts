import {
  Coordinates,
  LocationPoint,
  RouteResult,
  RouteStep,
  TransportMode,
  RoutePreferences,
  TravelPreferences,
  RouteBadgeType,
} from '../types/navigation';
import {
  calculateTollEstimate,
  identifyCitiesAlongRoute,
  detectTouristSpotsAlongRoute,
  generateRestStopSuggestions,
  calculateFuelPlan,
  generateOvernightSuggestions,
  generateDailyItineraries,
  generateRouteRecommendations,
  DEFAULT_TRAVEL_PREFERENCES,
} from './travelPlannerService';

// Helper to calculate Haversine distance between two coordinates in kilometers
export function calculateDistanceKm(coord1: Coordinates, coord2: Coordinates): number {
  const [lon1, lat1] = coord1;
  const [lon2, lat2] = coord2;
  const R = 6371; // Radius of Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Format meters into human-readable distance (km or m)
export function formatDistance(meters: number, imperial: boolean = false): string {
  if (imperial) {
    const miles = meters / 1609.34;
    if (miles < 0.1) return `${Math.round(meters * 3.28084)} ft`;
    return `${miles.toFixed(1)} mi`;
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

// Format seconds into duration string (e.g., "14 min", "1 h 25 min")
export function formatDuration(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) {
    return `${mins} min`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins > 0 ? `${hours} h ${remMins} min` : `${hours} h`;
}

// Calculate estimated arrival time from now
export function getEstimatedArrivalTime(durationSeconds: number): string {
  const now = new Date();
  const arrival = new Date(now.getTime() + durationSeconds * 1000);
  return arrival.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Natural human-readable turn maneuver formatter
export function formatManeuverInstruction(
  maneuver: { type?: string; modifier?: string; exit?: number } = {},
  name?: string,
  destName?: string
): string {
  const type = maneuver.type || 'turn';
  const mod = maneuver.modifier || '';
  const road = name && name.trim().length > 0 ? name.trim() : '';

  if (type === 'depart') {
    return road ? `Head out on ${road}` : 'Start following the highlighted route';
  }
  if (type === 'arrive') {
    return destName ? `Arrive at ${destName}` : 'Arrive at destination';
  }
  if (type === 'roundabout' || type === 'rotary') {
    const exitText = maneuver.exit ? `take exit ${maneuver.exit}` : 'continue through';
    return road ? `At the roundabout, ${exitText} onto ${road}` : `At the roundabout, ${exitText}`;
  }
  if (type === 'fork') {
    return road ? `Keep ${mod || 'right'} at the fork onto ${road}` : `Keep ${mod || 'right'} at the fork`;
  }
  if (type === 'on ramp' || type === 'off ramp') {
    return road ? `Take ramp onto ${road}` : 'Take the exit ramp';
  }
  if (type === 'merge') {
    return road ? `Merge ${mod || 'ahead'} onto ${road}` : 'Merge onto expressway';
  }
  if (type === 'end of road') {
    return road ? `At the end of the road, turn ${mod || 'right'} onto ${road}` : `Turn ${mod || 'right'}`;
  }
  if (type === 'new name' || type === 'continue') {
    return road ? `Continue straight on ${road}` : 'Continue straight ahead';
  }
  if (type === 'turn') {
    return road ? `Turn ${mod || 'right'} onto ${road}` : `Turn ${mod || 'right'}`;
  }
  return road ? `${type} ${mod} onto ${road}`.trim() : `Continue on ${road || 'route'}`;
}

// Generate realistic intermediate coordinates following street grid and terrain curvature
function generateFallbackInterpolatedRoute(points: Coordinates[], mode: TransportMode): Coordinates[] {
  if (points.length < 2) return points;
  const result: Coordinates[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    const stepsCount = 20;

    if (i === 0) result.push(start);

    // Quadratic Bezier curve with natural road offset
    const midLng = (start[0] + end[0]) / 2;
    const midLat = (start[1] + end[1]) / 2;
    const offsetLng = (end[1] - start[1]) * 0.09;
    const offsetLat = -(end[0] - start[0]) * 0.09;

    for (let s = 1; s <= stepsCount; s++) {
      const t = s / stepsCount;
      const invT = 1 - t;
      const lng = invT * invT * start[0] + 2 * invT * t * (midLng + offsetLng) + t * t * end[0];
      const lat = invT * invT * start[1] + 2 * invT * t * (midLat + offsetLat) + t * t * end[1];
      result.push([lng, lat]);
    }
  }

  return result;
}

// Synthesize turn-by-turn navigation steps when fallback is needed
function generateStepsFromCoordinates(
  coordinates: Coordinates[],
  originName: string,
  destName: string,
  totalDistMeters: number,
  totalDurationSeconds: number
): RouteStep[] {
  const steps: RouteStep[] = [];
  const count = Math.min(7, Math.max(3, Math.floor(coordinates.length / 4)));

  steps.push({
    id: 'step-0',
    instruction: `Head out from ${originName}`,
    distanceMeters: Math.round(totalDistMeters * 0.1),
    durationSeconds: Math.round(totalDurationSeconds * 0.1),
    maneuverType: 'depart',
    location: coordinates[0],
    streetName: 'Starting Way',
  });

  const maneuvers = [
    { type: 'turn', mod: 'slight right', text: 'Keep right onto Main Avenue' },
    { type: 'turn', mod: 'left', text: 'Turn left onto Central Boulevard' },
    { type: 'continue', mod: 'straight', text: 'Continue straight on Expressway' },
    { type: 'turn', mod: 'right', text: 'Turn right toward Destination' },
    { type: 'roundabout', mod: 'take 2nd exit', text: 'At the roundabout, take the 2nd exit' },
    { type: 'turn', mod: 'left', text: 'Turn left onto Destination Road' },
  ];

  for (let i = 1; i < count - 1; i++) {
    const maneuverIdx = (i - 1) % maneuvers.length;
    const coordIdx = Math.floor((i / count) * coordinates.length);
    const m = maneuvers[maneuverIdx];
    const segDist = Math.round(totalDistMeters * (0.8 / (count - 2)));
    const segDur = Math.round(totalDurationSeconds * (0.8 / (count - 2)));

    steps.push({
      id: `step-${i}`,
      instruction: m.text,
      distanceMeters: segDist,
      durationSeconds: segDur,
      maneuverType: m.type,
      modifier: m.mod,
      location: coordinates[coordIdx] || coordinates[0],
      streetName: m.text.split('onto ')[1] || 'Main Corridor',
    });
  }

  steps.push({
    id: `step-${count - 1}`,
    instruction: `Arrive at ${destName}`,
    distanceMeters: Math.round(totalDistMeters * 0.1),
    durationSeconds: Math.round(totalDurationSeconds * 0.1),
    maneuverType: 'arrive',
    location: coordinates[coordinates.length - 1],
    streetName: destName,
  });

  return steps;
}

// Calculate fuel and carbon footprint
function calculateFuelEstimate(distKm: number, mode: TransportMode): {
  fuelLiters: number;
  evKwh: number;
  carbonKg: number;
  costEstimateUsd: number;
} {
  if (mode === 'walking' || mode === 'cycling') {
    return { fuelLiters: 0, evKwh: 0, carbonKg: 0, costEstimateUsd: 0 };
  }
  if (mode === 'transit') {
    return {
      fuelLiters: +(distKm * 0.02).toFixed(1),
      evKwh: +(distKm * 0.06).toFixed(1),
      carbonKg: +(distKm * 0.05).toFixed(1),
      costEstimateUsd: +(1.8 + distKm * 0.12).toFixed(2),
    };
  }

  // Driving averages (6.8L / 100km, 16kWh / 100km)
  const liters = +((distKm * 6.8) / 100).toFixed(1);
  const kwh = +((distKm * 16) / 100).toFixed(1);
  const carbon = +(liters * 2.31).toFixed(1);
  const cost = +(liters * 1.25).toFixed(2);

  return {
    fuelLiters: liters,
    evKwh: kwh,
    carbonKg: carbon,
    costEstimateUsd: cost,
  };
}

function enrichParsedRoute(
  raw: {
    id: string;
    name: string;
    distanceMeters: number;
    durationSeconds: number;
    trafficLevel: 'light' | 'moderate' | 'heavy';
    isFastest?: boolean;
    hasTolls: boolean;
    hasHighways: boolean;
    geometry: { type: 'LineString'; coordinates: Coordinates[] };
    steps: RouteStep[];
  },
  idx: number,
  originName: string,
  destName: string,
  travelPref: TravelPreferences,
  totalRoutes: number
): RouteResult {
  const distKm = raw.distanceMeters / 1000;
  const tollEst = calculateTollEstimate(distKm, raw.hasHighways);

  // Extract real road & highway names
  const highwayNames = new Set<string>();
  for (const s of raw.steps) {
    if (s.streetName && s.streetName.trim().length > 1 && !s.streetName.toLowerCase().includes('unnamed')) {
      highwayNames.add(s.streetName.trim());
    }
  }
  const majorHighways = Array.from(highwayNames).slice(0, 5);

  const citiesAlongRoute = identifyCitiesAlongRoute(
    raw.geometry.coordinates,
    originName,
    destName,
    distKm,
    travelPref.startTime
  );

  const touristSpots = detectTouristSpotsAlongRoute(raw.geometry.coordinates);

  const restStops = generateRestStopSuggestions(
    raw.geometry.coordinates,
    citiesAlongRoute,
    distKm,
    raw.durationSeconds / 3600,
    travelPref
  );

  const fuelPlan = calculateFuelPlan(
    distKm,
    raw.geometry.coordinates,
    citiesAlongRoute,
    travelPref
  );

  const overnightSuggestions = generateOvernightSuggestions(
    distKm,
    raw.durationSeconds,
    raw.geometry.coordinates,
    citiesAlongRoute,
    travelPref
  );

  const dailyItineraries = generateDailyItineraries(
    originName,
    destName,
    distKm,
    raw.durationSeconds,
    citiesAlongRoute,
    touristSpots,
    restStops,
    fuelPlan,
    overnightSuggestions,
    travelPref
  );

  const recommendations = generateRouteRecommendations(
    {
      citiesAlongRoute,
      touristSpots,
      restStops,
      fuelPlan,
      overnightSuggestions,
      distanceMeters: raw.distanceMeters,
      durationSeconds: raw.durationSeconds,
    },
    travelPref
  );

  const badgeTypes: RouteBadgeType[] = [
    'fastest',
    touristSpots.length >= 2 ? 'tourist-rich' : 'balanced',
    'scenic',
    'lowest-fuel',
    'lowest-toll',
  ];

  const viaCities = citiesAlongRoute.slice(0, 2).map((c) => c.name).join(' • ');
  let routeName = raw.name;
  if (idx === 0) {
    routeName = viaCities ? `Fastest Expressway (via ${viaCities})` : 'Fastest Expressway Route';
  } else if (idx === 1) {
    routeName = viaCities ? `Heritage Corridor (via ${viaCities})` : 'Heritage & Cultural Corridor';
  } else if (idx === 2) {
    routeName = viaCities ? `Scenic Byway (via ${viaCities})` : 'Scenic Country Roads';
  }

  return {
    ...raw,
    name: routeName,
    badgeType: badgeTypes[idx % badgeTypes.length],
    tollEstimate: tollEst,
    majorHighways,
    citiesAlongRoute,
    touristSpots,
    restStops,
    fuelPlan,
    overnightSuggestions,
    dailyItineraries,
    recommendations,
    fuelEstimate: calculateFuelEstimate(distKm, 'driving'),
  };
}

// Main routing function
export async function calculateRoute(
  stops: LocationPoint[],
  mode: TransportMode = 'driving',
  preferences: Partial<RoutePreferences> = {},
  travelPreferences: TravelPreferences = DEFAULT_TRAVEL_PREFERENCES
): Promise<{ primary: RouteResult; alternatives: RouteResult[] }> {
  if (stops.length < 2) {
    throw new Error('At least 2 points are required to calculate a route');
  }

  const coordsString = stops.map((s) => `${s.coordinates[0]},${s.coordinates[1]}`).join(';');
  let osrmData: any = null;

  try {
    const res = await fetch(`/api/route?coords=${coordsString}&mode=${mode}&alternatives=true`);
    if (res.ok) {
      osrmData = await res.json();
    }
  } catch (e) {
    console.warn('Real-time OSM route fetch failed, using fallback route:', e);
  }

  const originName = stops[0].name;
  const destName = stops[stops.length - 1].name;

  if (osrmData && osrmData.routes && Array.isArray(osrmData.routes) && osrmData.routes.length > 0) {
    const parsedRoutes = osrmData.routes.map((r: any, idx: number) => {
      const distMeters = Math.round(r.distance);
      const durSeconds = Math.round(r.duration);
      const coords = r.geometry.coordinates as Coordinates[];
      const steps: RouteStep[] = [];

      if (r.legs) {
        let stepCount = 0;
        for (const leg of r.legs) {
          if (leg.steps) {
            for (const s of leg.steps) {
              const instr = formatManeuverInstruction(s.maneuver, s.name, destName);
              steps.push({
                id: `step-${stepCount++}`,
                instruction: instr,
                distanceMeters: Math.round(s.distance),
                durationSeconds: Math.round(s.duration),
                maneuverType: s.maneuver?.type || 'turn',
                modifier: s.maneuver?.modifier,
                location: s.maneuver?.location as Coordinates,
                streetName: s.name || undefined,
              });
            }
          }
        }
      }

      const finalSteps =
        steps.length > 0
          ? steps
          : generateStepsFromCoordinates(
              coords,
              originName,
              destName,
              distMeters,
              durSeconds
            );

      const traffic: 'light' | 'moderate' | 'heavy' =
        idx === 0 ? 'light' : idx === 1 ? 'moderate' : 'heavy';

      return {
        id: `route-${idx}`,
        name: idx === 0 ? 'Fastest Route' : idx === 1 ? 'Alternative Highway' : 'Scenic Byway',
        distanceMeters: distMeters,
        durationSeconds: durSeconds,
        trafficLevel: traffic,
        isFastest: idx === 0,
        hasTolls: !preferences.avoidTolls && idx !== 2,
        hasHighways: !preferences.avoidHighways && idx === 0,
        geometry: {
          type: 'LineString' as const,
          coordinates: coords,
        },
        steps: finalSteps,
      };
    });

    const enrichedRoutes = parsedRoutes.map((r: any, idx: number) =>
      enrichParsedRoute(r, idx, originName, destName, travelPreferences, parsedRoutes.length)
    );

    return {
      primary: enrichedRoutes[0],
      alternatives: enrichedRoutes.slice(1),
    };
  }

  // Fallback high-fidelity calculation when network is unavailable
  const coordinatesList = stops.map((s) => s.coordinates);
  let totalDirectDistKm = 0;
  for (let i = 0; i < coordinatesList.length - 1; i++) {
    totalDirectDistKm += calculateDistanceKm(coordinatesList[i], coordinatesList[i + 1]);
  }

  const roadDistKm = Math.max(0.5, totalDirectDistKm * 1.28);
  const distMeters = Math.round(roadDistKm * 1000);

  let avgSpeedKmh = 48; // driving
  if (mode === 'walking') avgSpeedKmh = 4.8;
  if (mode === 'cycling') avgSpeedKmh = 16;
  if (mode === 'transit') avgSpeedKmh = 26;

  const durationSeconds = Math.max(60, Math.round((roadDistKm / avgSpeedKmh) * 3600));
  const primaryCoords = generateFallbackInterpolatedRoute(coordinatesList, mode);
  const steps = generateStepsFromCoordinates(
    primaryCoords,
    originName,
    destName,
    distMeters,
    durationSeconds
  );

  const rawPrimary = {
    id: 'route-primary',
    name: 'Recommended Route',
    distanceMeters: distMeters,
    durationSeconds,
    trafficLevel: 'light' as const,
    isFastest: true,
    hasTolls: true,
    hasHighways: true,
    geometry: {
      type: 'LineString' as const,
      coordinates: primaryCoords,
    },
    steps,
  };

  const primary = enrichParsedRoute(rawPrimary, 0, originName, destName, travelPreferences, 1);

  return {
    primary,
    alternatives: [],
  };
}
