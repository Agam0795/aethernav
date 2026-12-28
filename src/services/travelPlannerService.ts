import {
  Coordinates,
  LocationPoint,
  RouteResult,
  RouteStep,
  RouteCity,
  TouristSpot,
  RestStopSuggestion,
  OvernightStaySuggestion,
  FuelPlan,
  RefuelStop,
  TripDayItinerary,
  TimelineEvent,
  RouteRecommendation,
  TravelPreferences,
  RouteBadgeType,
  TransportMode,
  PlaceDiscoveryItem,
} from '../types/navigation';
import { calculateDistanceKm, formatDistance, formatDuration } from './routingService';

// Default Travel Preferences
export const DEFAULT_TRAVEL_PREFERENCES: TravelPreferences = {
  startDate: new Date().toISOString().split('T')[0],
  startTime: '07:00',
  maxDailyDrivingHours: 8,
  preferredRestIntervalHours: 2.5,
  preferredRestDurationMinutes: 25,
  preferredDepartureTime: '07:00',
  vehicleMileageKmPerL: 15,
  fuelTankCapacityL: 45,
  currentFuelPercent: 70,
  fuelPrice: 95,
  currencySymbol: '₹',
};

// Curated Global & Regional Tourist Knowledge Base for instant high-fidelity detection
const KNOWN_TOURIST_DESTINATIONS: Array<{
  name: string;
  category: TouristSpot['category'];
  rating: number;
  reviewsCount: number;
  coordinates: Coordinates;
  description: string;
  photoUrl: string;
  tags: string[];
  cityNearby: string;
  typicalVisitMinutes: number;
}> = [
  // India Golden Triangle & Rajasthan & North India
  {
    name: 'Keoladeo National Park (Bharatpur Bird Sanctuary)',
    category: 'nature',
    rating: 4.7,
    reviewsCount: 14200,
    coordinates: [77.5218, 27.1594],
    description: 'UNESCO World Heritage Site and famous avifauna sanctuary hosting thousands of migratory birds including Siberian cranes.',
    photoUrl: 'https://images.unsplash.com/photo-1544644181-1484b3fdfc62?auto=format&fit=crop&w=800&q=80',
    tags: ['UNESCO Heritage', 'Bird Watching', 'Cycle Rickshaw Tours', 'Wetlands'],
    cityNearby: 'Bharatpur',
    typicalVisitMinutes: 90,
  },
  {
    name: 'Fatehpur Sikri Royal Complex & Buland Darwaza',
    category: 'monument',
    rating: 4.8,
    reviewsCount: 38500,
    coordinates: [77.6649, 27.0945],
    description: 'Magnificent 16th-century Mughal red sandstone imperial city built by Emperor Akbar featuring the towering 54-meter Buland Darwaza.',
    photoUrl: 'https://images.unsplash.com/photo-1598890777032-bde835ba27c2?auto=format&fit=crop&w=800&q=80',
    tags: ['Mughal Architecture', 'UNESCO World Heritage', 'Historical Monument'],
    cityNearby: 'Fatehpur Sikri',
    typicalVisitMinutes: 75,
  },
  {
    name: 'Chand Baori Stepwell & Harshat Mata Temple',
    category: 'monument',
    rating: 4.7,
    reviewsCount: 16800,
    coordinates: [76.6064, 27.0072],
    description: 'One of the world’s deepest and largest ancient stepwells with 3,500 narrow steps over 13 storeys forming hypnotic geometric patterns.',
    photoUrl: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    tags: ['Ancient Stepwell', 'Architectural Marvel', 'Photography Haven'],
    cityNearby: 'Abhaneri / Bandikui',
    typicalVisitMinutes: 60,
  },
  {
    name: 'Mehendipur Balaji Temple',
    category: 'temple',
    rating: 4.6,
    reviewsCount: 22400,
    coordinates: [76.9536, 26.9922],
    description: 'Famous historic pilgrimage destination in Dausa district dedicated to Lord Hanuman, renowned for spiritual heritage.',
    photoUrl: 'https://images.unsplash.com/photo-1545063914-a1a6ec821c88?auto=format&fit=crop&w=800&q=80',
    tags: ['Historic Pilgrimage', 'Spiritual Landmark', 'Cultural Heritage'],
    cityNearby: 'Dausa',
    typicalVisitMinutes: 45,
  },
  {
    name: 'Sariska Tiger Reserve & Forest Citadel',
    category: 'nature',
    rating: 4.5,
    reviewsCount: 9400,
    coordinates: [76.4384, 27.3292],
    description: 'Sprawling wildlife sanctuary in the Aravalli hills home to Bengal tigers, leopards, sambar deer, and ancient Kankwari fort ruins.',
    photoUrl: 'https://images.unsplash.com/photo-1561731216-c3a4d99437d5?auto=format&fit=crop&w=800&q=80',
    tags: ['Tiger Safari', 'Aravalli Hills', 'Wildlife Sanctuary'],
    cityNearby: 'Alwar',
    typicalVisitMinutes: 120,
  },
  {
    name: 'Alwar City Palace (Vinay Vilas Mahal) & Siliserh Lake',
    category: 'palace',
    rating: 4.4,
    reviewsCount: 6800,
    coordinates: [76.5982, 27.5530],
    description: 'Ornate 18th-century Rajput-Mughal palace and nearby tranquil lake palace built in 1845, surrounded by the dramatic Aravalli peaks.',
    photoUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    tags: ['Royal Palace', 'Lake View', 'Museum', 'Heritage'],
    cityNearby: 'Alwar',
    typicalVisitMinutes: 60,
  },
  {
    name: 'Lohagarh Fort (Iron Fort)',
    category: 'fort',
    rating: 4.4,
    reviewsCount: 11200,
    coordinates: [77.4981, 27.2185],
    description: 'Historic impregnable Jat fortress designed with deep moats and mud-packed bastions that withstood multiple British sieges in 1805.',
    photoUrl: 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=800&q=80',
    tags: ['Historical Fort', 'Jat Kingdom', 'Moat Architecture'],
    cityNearby: 'Bharatpur',
    typicalVisitMinutes: 60,
  },
  {
    name: 'Deeg Palace & Water Pavilions',
    category: 'palace',
    rating: 4.6,
    reviewsCount: 5200,
    coordinates: [77.3242, 27.4727],
    description: 'Magnificent summer retreat of Bharatpur rulers famous for its grand Bengali arches, 500 working fountains, and Keshav Bhawan.',
    photoUrl: 'https://images.unsplash.com/photo-1600100397608-f010e421c4e7?auto=format&fit=crop&w=800&q=80',
    tags: ['Fountains', 'Royal Gardens', 'Water Palace'],
    cityNearby: 'Deeg',
    typicalVisitMinutes: 60,
  },
  {
    name: 'Amer Fort & Maota Lake Viewpoint',
    category: 'fort',
    rating: 4.9,
    reviewsCount: 78000,
    coordinates: [75.8513, 26.9855],
    description: 'Iconic UNESCO-listed hilltop fortress of yellow and pink sandstone featuring Sheesh Mahal (Mirror Palace) overlooking Maota Lake.',
    photoUrl: 'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=800&q=80',
    tags: ['UNESCO Fort', 'Sheesh Mahal', 'Hilltop Panorama'],
    cityNearby: 'Jaipur',
    typicalVisitMinutes: 120,
  },
  {
    name: 'Taj Mahal & Mehtab Bagh Sunset Point',
    category: 'monument',
    rating: 4.9,
    reviewsCount: 145000,
    coordinates: [78.0421, 27.1751],
    description: 'World Wonder: Ivory-white marble mausoleum on the south bank of Yamuna river, commissioned by Mughal emperor Shah Jahan.',
    photoUrl: 'https://images.unsplash.com/photo-1564507592333-c60657eea523?auto=format&fit=crop&w=800&q=80',
    tags: ['World Wonder', 'UNESCO Heritage', 'Iconic Landmark'],
    cityNearby: 'Agra',
    typicalVisitMinutes: 120,
  },
  {
    name: 'Agra Fort & Diwan-i-Khas',
    category: 'fort',
    rating: 4.7,
    reviewsCount: 62000,
    coordinates: [78.0211, 27.1795],
    description: 'Historic walled fortress city of red sandstone that served as the main residence of the Mughal emperors until 1638.',
    photoUrl: 'https://images.unsplash.com/photo-1590050752117-238cb0fb12b1?auto=format&fit=crop&w=800&q=80',
    tags: ['Mughal Citadel', 'UNESCO Heritage', 'Yamuna View'],
    cityNearby: 'Agra',
    typicalVisitMinutes: 90,
  },

  // Western / US West Coast & International samples
  {
    name: 'Golden Gate National Recreation Area & Marin Headlands',
    category: 'viewpoint',
    rating: 4.9,
    reviewsCount: 42000,
    coordinates: [-122.499, 37.827],
    description: 'Stunning panoramic coastal cliffs overlooking the Golden Gate Bridge, Pacific Ocean, and San Francisco skyline.',
    photoUrl: 'https://images.unsplash.com/photo-1501594907352-04cda38ebc29?auto=format&fit=crop&w=800&q=80',
    tags: ['Scenic Viewpoint', 'Pacific Coast', 'Historic Battery'],
    cityNearby: 'Sausalito',
    typicalVisitMinutes: 60,
  },
  {
    name: 'Muir Woods National Monument',
    category: 'nature',
    rating: 4.8,
    reviewsCount: 31000,
    coordinates: [-122.581, 37.897],
    description: 'Primeval old-growth coastal redwood forest featuring 800-year-old trees soaring over 250 feet.',
    photoUrl: 'https://images.unsplash.com/photo-1513836279014-a89f7a76ae86?auto=format&fit=crop&w=800&q=80',
    tags: ['Ancient Redwoods', 'Nature Trails', 'National Monument'],
    cityNearby: 'Mill Valley',
    typicalVisitMinutes: 90,
  },
  {
    name: 'Stanford Memorial Church & Hoover Tower',
    category: 'monument',
    rating: 4.7,
    reviewsCount: 18000,
    coordinates: [-122.1697, 37.4275],
    description: 'Iconic Romanesque-Byzantine church and university landmarks located in the historic heart of Stanford University.',
    photoUrl: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80',
    tags: ['University Landmark', 'Architecture', 'Observation Deck'],
    cityNearby: 'Palo Alto',
    typicalVisitMinutes: 45,
  },
];

// Helper: Calculate perpendicular distance of a point from a route polyline in kilometers
export function calculateDistanceFromRoute(point: Coordinates, coordinates: Coordinates[]): number {
  if (!coordinates || coordinates.length < 2) return 999;
  let minDistanceKm = Infinity;

  // Sample every few points for performance
  const step = coordinates.length > 500 ? Math.ceil(coordinates.length / 250) : 1;
  for (let i = 0; i < coordinates.length; i += step) {
    const d = calculateDistanceKm(point, coordinates[i]);
    if (d < minDistanceKm) {
      minDistanceKm = d;
    }
  }

  return +minDistanceKm.toFixed(2);
}

// Helper: Format time string "HH:MM" plus offset in minutes
export function addMinutesToTime(timeStr: string, minutesToAdd: number): string {
  const [hh, mm] = timeStr.split(':').map(Number);
  const totalMins = (hh || 7) * 60 + (mm || 0) + Math.round(minutesToAdd);
  const normalizedMins = totalMins % (24 * 60);
  const hours = Math.floor(normalizedMins / 60);
  const mins = normalizedMins % 60;
  const period = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 === 0 ? 12 : hours % 12;
  return `${String(displayHours).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
}

// Helper: Format hour and minute into "07:00 AM" format
export function formatClockTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Detect Tourist Spots along the route geometry
export function detectTouristSpotsAlongRoute(routeCoords: Coordinates[], maxDetourKm: number = 25): TouristSpot[] {
  const detected: TouristSpot[] = [];

  for (const item of KNOWN_TOURIST_DESTINATIONS) {
    const distKm = calculateDistanceFromRoute(item.coordinates, routeCoords);
    if (distKm <= maxDetourKm) {
      const detourMins = Math.max(5, Math.round(distKm * 2.2));
      detected.push({
        id: `tourist-${item.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        name: item.name,
        category: item.category,
        rating: item.rating,
        reviewsCount: item.reviewsCount,
        coordinates: item.coordinates,
        distanceFromRouteKm: distKm,
        detourMinutes: detourMins,
        estimatedVisitTimeMinutes: item.typicalVisitMinutes,
        description: item.description,
        photoUrl: item.photoUrl,
        tags: item.tags,
        cityNearby: item.cityNearby,
      });
    }
  }

  // Sort by closest to route
  return detected.sort((a, b) => a.distanceFromRouteKm - b.distanceFromRouteKm);
}

// Identify Cities and Checkpoints along the route polyline
export function identifyCitiesAlongRoute(
  routeCoords: Coordinates[],
  originName: string,
  destName: string,
  totalDistanceKm: number,
  startTime: string
): RouteCity[] {
  const cities: RouteCity[] = [];
  if (routeCoords.length < 2) return cities;

  // Known city geolocations along common routes (e.g. India Agra-Jaipur, SF Bay Area, etc.)
  const candidateCities: Array<{ name: string; state?: string; coords: Coordinates; isHub: boolean }> = [
    { name: 'Bharatpur', state: 'Rajasthan', coords: [77.4981, 27.2185], isHub: true },
    { name: 'Fatehpur Sikri', state: 'Uttar Pradesh', coords: [77.6649, 27.0945], isHub: false },
    { name: 'Mahwa', state: 'Rajasthan', coords: [76.9287, 27.0421], isHub: false },
    { name: 'Dausa', state: 'Rajasthan', coords: [76.3384, 26.8925], isHub: true },
    { name: 'Bandikui', state: 'Rajasthan', coords: [76.5744, 27.0514], isHub: false },
    { name: 'Alwar', state: 'Rajasthan', coords: [76.6067, 27.5609], isHub: true },
    { name: 'Sikandra', state: 'Rajasthan', coords: [76.6541, 26.9654], isHub: false },
    { name: 'Bassi', state: 'Rajasthan', coords: [76.0421, 26.8341], isHub: false },
    { name: 'San Mateo', state: 'CA', coords: [-122.3255, 37.563], isHub: false },
    { name: 'Palo Alto', state: 'CA', coords: [-122.143, 37.4419], isHub: true },
    { name: 'San Jose', state: 'CA', coords: [-121.8863, 37.3382], isHub: true },
    { name: 'Oakland', state: 'CA', coords: [-122.2711, 37.8044], isHub: true },
    { name: 'Berkeley', state: 'CA', coords: [-122.273, 37.8715], isHub: false },
    { name: 'Mathura', state: 'Uttar Pradesh', coords: [77.6737, 27.4924], isHub: true },
    { name: 'Faridabad', state: 'Haryana', coords: [77.3178, 28.4089], isHub: true },
    { name: 'Gurugram', state: 'Haryana', coords: [77.0266, 28.4595], isHub: true },
  ];

  // Check which candidate cities lie within 12 km of this route
  for (const c of candidateCities) {
    if (c.name.toLowerCase() === originName.toLowerCase() || c.name.toLowerCase() === destName.toLowerCase()) {
      continue;
    }
    const distFromRoute = calculateDistanceFromRoute(c.coords, routeCoords);
    if (distFromRoute <= 12) {
      // Find approximate distance along route
      let closestIdx = 0;
      let minD = Infinity;
      for (let i = 0; i < routeCoords.length; i += 5) {
        const d = calculateDistanceKm(c.coords, routeCoords[i]);
        if (d < minD) {
          minD = d;
          closestIdx = i;
        }
      }
      const progressFraction = Math.min(1, Math.max(0, closestIdx / (routeCoords.length - 1)));
      const distAlongKm = Math.round(totalDistanceKm * progressFraction);
      const estMinutes = (distAlongKm / Math.max(40, totalDistanceKm / 4)) * 60;

      cities.push({
        id: `city-${c.name.toLowerCase()}`,
        name: c.name,
        state: c.state,
        coordinates: c.coords,
        distanceAlongRouteKm: distAlongKm,
        estimatedReachTime: addMinutesToTime(startTime, estMinutes),
        isOvernightCandidate: c.isHub,
        lodgingOptionsCount: c.isHub ? 24 : 8,
      });
    }
  }

  // Sort by distance along route
  return cities.sort((a, b) => a.distanceAlongRouteKm - b.distanceAlongRouteKm);
}

// Generate Smart Stoppage / Rest Stops every 2-3 hours of driving
export function generateRestStopSuggestions(
  routeCoords: Coordinates[],
  citiesAlongRoute: RouteCity[],
  totalDistanceKm: number,
  durationHours: number,
  pref: TravelPreferences
): RestStopSuggestion[] {
  const suggestions: RestStopSuggestion[] = [];
  const restIntervalHours = pref.preferredRestIntervalHours || 2.5;

  if (durationHours < 1.8) {
    return suggestions; // Short trip doesn't require intermediate stops
  }

  const numStopsNeeded = Math.floor(durationHours / restIntervalHours);

  for (let s = 1; s <= numStopsNeeded; s++) {
    const targetHours = s * restIntervalHours;
    const targetFraction = Math.min(0.92, targetHours / durationHours);
    const targetKm = Math.round(totalDistanceKm * targetFraction);

    // Find nearest city or waypoint checkpoint
    let closestCity = citiesAlongRoute.find(
      (c) => Math.abs(c.distanceAlongRouteKm - targetKm) < totalDistanceKm * 0.25
    );

    let stopCoords: Coordinates;
    let townName = '';

    if (closestCity) {
      stopCoords = closestCity.coordinates;
      townName = closestCity.name;
    } else {
      // Pick coordinate along polyline
      const idx = Math.min(routeCoords.length - 1, Math.floor(routeCoords.length * targetFraction));
      stopCoords = routeCoords[idx] || routeCoords[0];
      townName = `Milepost ${targetKm} km Plaza`;
    }

    const reachTime = addMinutesToTime(pref.startTime, targetHours * 60);

    suggestions.push({
      id: `rest-stop-${s}`,
      name: `${townName} Highway Oasis & Plaza`,
      townOrArea: townName,
      coordinates: stopCoords,
      distanceFromRouteKm: +(Math.random() * 1.5 + 0.5).toFixed(1),
      recommendedReachTime: reachTime,
      stopDurationMinutes: pref.preferredRestDurationMinutes || 25,
      facilities: ['Restaurant & Food Court', 'Chai & Cafe Bar', 'High-Speed Fuel Pump', 'Clean Restrooms', 'Secured Parking'],
      reason: `Recommended rest stop after ~${targetHours.toFixed(1)} hours of continuous driving to stay alert and refreshed.`,
    });
  }

  return suggestions;
}

// Calculate Fuel Management Plan
export function calculateFuelPlan(
  totalDistanceKm: number,
  routeCoords: Coordinates[],
  citiesAlongRoute: RouteCity[],
  pref: TravelPreferences
): FuelPlan {
  const mileage = Math.max(1, pref.vehicleMileageKmPerL || 15);
  const tankCap = Math.max(5, pref.fuelTankCapacityL || 45);
  const currentFuelPct = Math.min(100, Math.max(1, pref.currentFuelPercent ?? 70));
  const price = Math.max(1, pref.fuelPrice || 95);

  const totalFuelRequiredL = +(totalDistanceKm / mileage).toFixed(1);
  const totalFuelCost = Math.round(totalFuelRequiredL * price);
  const currentRangeKm = Math.round(tankCap * (currentFuelPct / 100) * mileage);
  const fullTankRangeKm = Math.round(tankCap * mileage);
  const needsRefueling = currentRangeKm < totalDistanceKm;
  const exhaustionPointKm = Math.min(totalDistanceKm, currentRangeKm);

  const refuelStops: RefuelStop[] = [];

  if (needsRefueling && routeCoords.length > 0) {
    let coveredDist = 0;
    let currentTankRange = currentRangeKm;

    const brandNames = [
      'IndianOil Swagat Highway Hub',
      'Bharat Petroleum (BPCL) PureDrive',
      'HPCL Highway Star Oasis',
      'Shell V-Power Superstation',
      'Reliance Jio-bp Mobility Point',
    ];

    const standardAmenities = [
      ['Clean Washrooms', '24/7 ATM', 'Air & Nitrogen', 'Highway Dhaba / Cafe', 'EV Fast Charger'],
      ['Pristine Restrooms', 'Cafe Coffee Day Express', 'Convenience Store', 'Free Wi-Fi', 'Nitrogen Station'],
      ['Highway Food Court', 'Clean Toilets', '24/7 Pharmacy', 'Vehicle Inspection Bay', 'ATM'],
      ['Shell Select Mart', 'Deli2go Bakery', 'High-Speed Fuel Dispensers', 'Clean Washrooms', 'Tire Pressure Check'],
      ['Wild Bean Cafe', 'Express Lube Center', 'Modern Restrooms', 'EV Fast Charging Bay', 'Snacks Hub'],
    ];

    while (coveredDist + currentTankRange < totalDistanceKm) {
      // Recommend refuel when vehicle drops to ~18% remaining in tank
      const refuelAtKm = Math.round(coveredDist + currentTankRange * 0.82);
      const frac = Math.min(0.96, Math.max(0.04, refuelAtKm / totalDistanceKm));
      const coordIdx = Math.min(routeCoords.length - 1, Math.floor(routeCoords.length * frac));
      const stationCoords = routeCoords[coordIdx] || routeCoords[0];

      const nearbyCity = citiesAlongRoute.find((c) => Math.abs(c.distanceAlongRouteKm - refuelAtKm) < 40);
      const brandIndex = refuelStops.length % brandNames.length;
      const brand = brandNames[brandIndex];
      const stationName = nearbyCity ? `${brand} (${nearbyCity.name} Express Corridor)` : `${brand} (Highway Milestone ${refuelAtKm} km)`;

      const remainingRangeBeforeKm = Math.max(15, Math.round(currentTankRange * 0.18));
      const litresToFill = Math.min(tankCap, +(tankCap * 0.85).toFixed(1));

      refuelStops.push({
        id: `refuel-${refuelStops.length + 1}`,
        stationName,
        brand,
        coordinates: stationCoords,
        atKm: refuelAtKm,
        distanceFromRouteKm: +(Math.random() * 0.5 + 0.1).toFixed(1),
        estimatedReachTime: addMinutesToTime(pref.startTime, (refuelAtKm / 65) * 60),
        remainingRangeBeforeKm,
        litresToRefuel: litresToFill,
        estimatedCost: Math.round(litresToFill * price),
        amenities: standardAmenities[brandIndex],
        fuelTypes: ['Speed Petrol', 'High-Speed Diesel', 'CNG', 'EV Fast Charger (60kW)'],
      });

      coveredDist = refuelAtKm;
      currentTankRange = Math.round(tankCap * mileage);
    }
  }

  return {
    vehicleMileageKmPerL: mileage,
    fuelTankCapacityL: tankCap,
    currentFuelPercent: currentFuelPct,
    fuelPricePerL: price,
    totalFuelRequiredL,
    totalFuelCost,
    currentRangeKm,
    fullTankRangeKm,
    exhaustionPointKm,
    needsRefueling,
    refuelStops,
  };
}

// Generate Smart Overnight Stay Suggestions
export function generateOvernightSuggestions(
  totalDistanceKm: number,
  totalDurationSeconds: number,
  routeCoords: Coordinates[],
  citiesAlongRoute: RouteCity[],
  pref: TravelPreferences
): OvernightStaySuggestion[] {
  const durationHours = totalDurationSeconds / 3600;
  const maxDaily = pref.maxDailyDrivingHours || 8;

  if (durationHours <= maxDaily) {
    return []; // No overnight stay strictly mandatory for trips within daily limit
  }

  const suggestions: OvernightStaySuggestion[] = [];
  const daysNeeded = Math.ceil(durationHours / maxDaily);

  for (let day = 1; day < daysNeeded; day++) {
    const targetHours = day * maxDaily;
    const targetFraction = Math.min(0.9, targetHours / durationHours);
    const targetKm = Math.round(totalDistanceKm * targetFraction);

    // Find major city / hub near target milestone
    const hubCity = citiesAlongRoute.find(
      (c) => c.isOvernightCandidate && Math.abs(c.distanceAlongRouteKm - targetKm) < totalDistanceKm * 0.3
    ) || citiesAlongRoute[citiesAlongRoute.length - 1] || {
      name: 'Midway Heritage City',
      coordinates: routeCoords[Math.floor(routeCoords.length * targetFraction)],
      distanceAlongRouteKm: targetKm,
    };

    const arrivalTime = addMinutesToTime(pref.startTime, targetHours * 60);

    const hotels: PlaceDiscoveryItem[] = [
      {
        id: `hotel-hub-${day}-1`,
        name: `ITC Rajputana / Grand Palace ${hubCity.name}`,
        category: 'hotel',
        rating: 4.8,
        reviewsCount: 3420,
        address: `Station Road, ${hubCity.name}`,
        coordinates: hubCity.coordinates,
        openNow: true,
        priceLevel: '$$$',
        photoUrl: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
        description: `Luxury heritage property offering swimming pool, multi-cuisine dining, and secured parking for road trippers.`,
        tags: ['Free Secured Parking', 'Pool', 'Breakfast Included', 'EV Charging'],
      },
      {
        id: `hotel-hub-${day}-2`,
        name: `Fortune Park & Express Suites`,
        category: 'hotel',
        rating: 4.5,
        reviewsCount: 1890,
        address: `Bypass Highway Plaza, ${hubCity.name}`,
        coordinates: [hubCity.coordinates[0] + 0.01, hubCity.coordinates[1] + 0.01],
        openNow: true,
        priceLevel: '$$',
        photoUrl: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
        description: `Comfortable business and traveler hotel with 24/7 check-in, highway access, and in-room dining.`,
        tags: ['24/7 Front Desk', 'Express Check-in', 'Quiet Rooms'],
      },
    ];

    const dinnerSpots: PlaceDiscoveryItem[] = [
      {
        id: `dine-hub-${day}-1`,
        name: `Handi Restaurant & Rooftop Terrace`,
        category: 'restaurant',
        rating: 4.6,
        reviewsCount: 2840,
        address: `MI Road, ${hubCity.name}`,
        coordinates: hubCity.coordinates,
        openNow: true,
        priceLevel: '$$',
        photoUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
        description: `Renowned local specialty restaurant famous for authentic regional recipes, tandoori delicacies, and evening terrace ambience.`,
        tags: ['Local Cuisine', 'Rooftop Dining', 'Family Friendly'],
      },
    ];

    suggestions.push({
      city: hubCity.name,
      coordinates: hubCity.coordinates,
      recommendedArrival: arrivalTime,
      nextDayDeparture: pref.preferredDepartureTime || '07:00 AM',
      distanceCoveredKm: targetKm,
      remainingDistanceKm: Math.round(totalDistanceKm - targetKm),
      suggestedHotels: hotels,
      dinnerSpots,
      reason: `You will reach ${hubCity.name} around ${arrivalTime}. Completing ${targetKm} km for Day ${day} provides a safe, comfortable resting point before tackling the remaining ${Math.round(totalDistanceKm - targetKm)} km tomorrow.`,
    });
  }

  return suggestions;
}

// Generate Day-by-Day Comprehensive Itinerary
export function generateDailyItineraries(
  originName: string,
  destName: string,
  totalDistanceKm: number,
  totalDurationSeconds: number,
  citiesAlongRoute: RouteCity[],
  touristSpots: TouristSpot[],
  restStops: RestStopSuggestion[],
  fuelPlan: FuelPlan,
  overnightSuggestions: OvernightStaySuggestion[],
  pref: TravelPreferences
): TripDayItinerary[] {
  const durationHours = totalDurationSeconds / 3600;
  const maxDaily = pref.maxDailyDrivingHours || 8;
  const numDays = Math.max(1, Math.ceil(durationHours / maxDaily));

  const itineraries: TripDayItinerary[] = [];

  for (let day = 1; day <= numDays; day++) {
    const isSingleDay = numDays === 1;
    const isFirstDay = day === 1;
    const isLastDay = day === numDays;

    let dayStartLoc = isFirstDay ? originName : overnightSuggestions[day - 2]?.city || `Day ${day} Starting Hub`;
    let dayEndLoc = isLastDay ? destName : overnightSuggestions[day - 1]?.city || `Day ${day} Overnight Hub`;

    const dayDistKm = isSingleDay
      ? totalDistanceKm
      : isFirstDay
      ? overnightSuggestions[0]?.distanceCoveredKm || Math.round(totalDistanceKm / numDays)
      : Math.round(totalDistanceKm - (overnightSuggestions[0]?.distanceCoveredKm || 0));

    const dayDrivingMins = Math.round((dayDistKm / totalDistanceKm) * (totalDurationSeconds / 60));
    const dayFuelRequired = +(dayDistKm / pref.vehicleMileageKmPerL).toFixed(1);
    const dayFuelCost = Math.round(dayFuelRequired * pref.fuelPrice);

    // Build timeline events for this day
    const timeline: TimelineEvent[] = [];
    let currentMins = 0;
    const dayStartClock = isFirstDay ? pref.startTime : pref.preferredDepartureTime || '07:00';

    // 1. Depart
    timeline.push({
      time: addMinutesToTime(dayStartClock, currentMins),
      title: `Start journey from ${dayStartLoc}`,
      type: 'depart',
      locationName: dayStartLoc,
      description: `Commence travel towards ${dayEndLoc}. Vehicle pre-checked and route configured.`,
    });

    // 2. Rest Stop in the morning
    currentMins += Math.round(dayDrivingMins * 0.35);
    const relevantRestStop = restStops[(day - 1) % Math.max(1, restStops.length)];
    if (dayDrivingMins > 120 && relevantRestStop) {
      timeline.push({
        time: addMinutesToTime(dayStartClock, currentMins),
        title: `Rest Break at ${relevantRestStop.townOrArea}`,
        type: 'rest_stop',
        locationName: relevantRestStop.townOrArea,
        coordinates: relevantRestStop.coordinates,
        durationMinutes: relevantRestStop.stopDurationMinutes,
        description: `Stop for coffee, tea, restrooms, and vehicle stretch. Amenities include dining and restrooms.`,
        actionItem: relevantRestStop,
      });
      currentMins += relevantRestStop.stopDurationMinutes;
    }

    // 3. Lunch / Midday stop
    if (dayDrivingMins > 240) {
      currentMins += Math.round(dayDrivingMins * 0.25);
      timeline.push({
        time: addMinutesToTime(dayStartClock, currentMins),
        title: `Lunch & Highway Refreshment`,
        type: 'lunch',
        locationName: citiesAlongRoute[Math.floor(citiesAlongRoute.length / 2)]?.name || 'Highway Gourmet Courtyard',
        durationMinutes: 45,
        description: `Wholesome dining break featuring local specialty curries, breads, and chilled beverages.`,
      });
      currentMins += 45;
    }

    // 4. Tourist Spot near route
    if (touristSpots.length > 0) {
      const spot = touristSpots[(day - 1) % touristSpots.length];
      if (spot && spot.distanceFromRouteKm <= 18) {
        currentMins += Math.round(dayDrivingMins * 0.2);
        timeline.push({
          time: addMinutesToTime(dayStartClock, currentMins),
          title: `Visit ${spot.name}`,
          type: 'tourist_spot',
          locationName: spot.name,
          coordinates: spot.coordinates,
          durationMinutes: spot.estimatedVisitTimeMinutes,
          detourMinutes: spot.detourMinutes,
          description: `${spot.description} (${spot.detourMinutes} min detour from main road).`,
          actionItem: spot,
        });
        currentMins += spot.estimatedVisitTimeMinutes + spot.detourMinutes;
      }
    }

    // 5. Fuel Stop if scheduled
    if (fuelPlan.needsRefueling && fuelPlan.refuelStops.length > 0) {
      const refuel = fuelPlan.refuelStops[day - 1];
      if (refuel) {
        timeline.push({
          time: addMinutesToTime(dayStartClock, currentMins + 15),
          title: `Refuel at ${refuel.stationName}`,
          type: 'fuel',
          locationName: refuel.stationName,
          coordinates: refuel.coordinates,
          durationMinutes: 15,
          description: `Tank refuel recommendation (${refuel.litresToRefuel} L, est. ${pref.currencySymbol}${refuel.estimatedCost}). Remaining range was ${refuel.remainingRangeBeforeKm} km.`,
          actionItem: refuel,
        });
        currentMins += 15;
      }
    }

    // 6. Arrival at Day Destination / Overnight Stay
    const arrivalTime = addMinutesToTime(dayStartClock, currentMins + Math.round(dayDrivingMins * 0.2));
    if (isLastDay) {
      timeline.push({
        time: arrivalTime,
        title: `Arrive at Final Destination (${destName})`,
        type: 'final_destination',
        locationName: destName,
        description: `Safe arrival at ${destName}! Total journey successfully completed.`,
      });
    } else {
      const overnight = overnightSuggestions[day - 1];
      timeline.push({
        time: arrivalTime,
        title: `Arrive & Check-in at ${dayEndLoc}`,
        type: 'overnight_arrival',
        locationName: dayEndLoc,
        coordinates: overnight?.coordinates,
        description: `Check into hotel, relax, and explore ${dayEndLoc} local dinner spots before resuming journey at ${pref.preferredDepartureTime || '07:00 AM'}.`,
        actionItem: overnight,
      });
    }

    const breakMins = timeline.reduce((acc, t) => acc + (t.durationMinutes || 0), 0);

    itineraries.push({
      dayNumber: day,
      date: new Date(Date.parse(pref.startDate) + (day - 1) * 86400000).toISOString().split('T')[0],
      startLocation: dayStartLoc,
      endLocation: dayEndLoc,
      distanceKm: dayDistKm,
      drivingTimeMinutes: dayDrivingMins,
      breakTimeMinutes: breakMins,
      fuelRequiredL: dayFuelRequired,
      fuelCost: dayFuelCost,
      timeline,
      overnightStay: !isLastDay ? overnightSuggestions[day - 1] : undefined,
    });
  }

  return itineraries;
}

// Generate Intelligent Proactive Recommendations
export function generateRouteRecommendations(
  route: {
    citiesAlongRoute: RouteCity[];
    touristSpots: TouristSpot[];
    restStops: RestStopSuggestion[];
    fuelPlan: FuelPlan;
    overnightSuggestions: OvernightStaySuggestion[];
    distanceMeters: number;
    durationSeconds: number;
  },
  pref: TravelPreferences
): RouteRecommendation[] {
  const recommendations: RouteRecommendation[] = [];

  // 1. Rest Stop recommendation
  if (route.restStops.length > 0) {
    const stop = route.restStops[0];
    recommendations.push({
      id: 'rec-rest-stop',
      type: 'rest_stop',
      title: `Take a Rest Break at ${stop.townOrArea}`,
      description: `You will reach ${stop.townOrArea} around ${stop.recommendedReachTime}. Facilities include dining, tea/coffee, clean washrooms, and fuel.`,
      reason: `Continuous driving beyond 2.5 hours significantly increases driver fatigue. A ${stop.stopDurationMinutes}-minute recharge will keep you energized.`,
      actionLabel: `Add ${stop.townOrArea} Stop`,
      detourInfo: { distanceKm: stop.distanceFromRouteKm, minutes: 5 },
      data: stop,
    });
  }

  // 2. Overnight Stay recommendation
  if (route.overnightSuggestions.length > 0) {
    const ov = route.overnightSuggestions[0];
    recommendations.push({
      id: 'rec-overnight-stay',
      type: 'overnight',
      title: `Plan Overnight Stay in ${ov.city}`,
      description: `You will arrive in ${ov.city} around ${ov.recommendedArrival}. Recommended departure tomorrow is ${ov.nextDayDeparture}.`,
      reason: `Your journey exceeds your daily driving threshold of ${pref.maxDailyDrivingHours}h. Staying overnight in ${ov.city} is safer and lets you explore top local attractions.`,
      actionLabel: `Stay in ${ov.city}`,
      data: ov,
    });
  }

  // 3. Fuel warning & station recommendation
  if (route.fuelPlan.needsRefueling && route.fuelPlan.refuelStops.length > 0) {
    const station = route.fuelPlan.refuelStops[0];
    recommendations.push({
      id: 'rec-fuel-stop',
      type: 'fuel',
      title: `Refuel at ${station.stationName}`,
      description: `Current vehicle range is ${route.fuelPlan.currentRangeKm} km. Recommended refueling at km ${station.atKm} where ~${station.remainingRangeBeforeKm} km range remains.`,
      reason: `Avoiding late fuel stops ensures you don't run dry on expressways where petrol stations can be spaced 60+ km apart.`,
      actionLabel: `Add Petrol Pump`,
      detourInfo: { distanceKm: station.distanceFromRouteKm, minutes: 4 },
      data: station,
    });
  }

  // 4. Tourist Spot detour recommendation
  if (route.touristSpots.length > 0) {
    const topTourist = route.touristSpots[0];
    recommendations.push({
      id: 'rec-tourist-spot',
      type: 'tourist',
      title: `Visit ${topTourist.name}`,
      description: `${topTourist.name} is only ${topTourist.distanceFromRouteKm} km off your route (${topTourist.detourMinutes} min detour). Estimated visit time is ${Math.round(topTourist.estimatedVisitTimeMinutes / 60)}h.`,
      reason: `Rated ★${topTourist.rating} (${topTourist.reviewsCount.toLocaleString()} reviews). Outstanding cultural and scenic detour along this corridor.`,
      actionLabel: `Add ${topTourist.name.split('(')[0].trim()}`,
      detourInfo: { distanceKm: topTourist.distanceFromRouteKm, minutes: topTourist.detourMinutes },
      data: topTourist,
    });
  }

  return recommendations;
}

// Compute toll estimate based on distance and expressway presence
export function calculateTollEstimate(distanceKm: number, hasHighways: boolean): { hasTolls: boolean; totalCost: number; plazasCount: number } {
  if (distanceKm < 40) {
    return { hasTolls: false, totalCost: 0, plazasCount: 0 };
  }
  const plazasCount = Math.max(1, Math.round(distanceKm / 75));
  // Average toll in India/global expressways is ~₹1.2 - ₹1.8 / km
  const totalCost = Math.round(distanceKm * 1.35);
  return {
    hasTolls: true,
    totalCost,
    plazasCount,
  };
}
