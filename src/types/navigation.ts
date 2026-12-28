export type Coordinates = [number, number]; // [lng, lat]

export interface LocationPoint {
  id: string;
  name: string;
  address: string;
  coordinates: Coordinates;
  category?: string;
  isCustom?: boolean;
  country?: string;
  countrycode?: string;
  state?: string;
  city?: string;
}

export type TransportMode = 'driving' | 'walking' | 'cycling' | 'transit';

export interface RoutePreferences {
  fastest: boolean;
  shortest: boolean;
  avoidTolls: boolean;
  avoidHighways: boolean;
  ecoFriendly: boolean;
}

export interface RouteStep {
  id: string;
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  maneuverType: string;
  modifier?: string;
  location: Coordinates;
  streetName?: string;
}

export interface FuelEnergyEstimate {
  fuelLiters: number;
  evKwh: number;
  carbonKg: number;
  costEstimateUsd: number;
}

export type RouteBadgeType =
  | 'fastest'
  | 'shortest'
  | 'lowest-fuel'
  | 'lowest-toll'
  | 'scenic'
  | 'tourist-rich'
  | 'balanced';

export interface RouteCity {
  id: string;
  name: string;
  state?: string;
  coordinates: Coordinates;
  distanceAlongRouteKm: number;
  estimatedReachTime: string;
  isOvernightCandidate?: boolean;
  lodgingOptionsCount?: number;
}

export interface TouristSpot {
  id: string;
  name: string;
  category: 'monument' | 'fort' | 'palace' | 'temple' | 'nature' | 'lake' | 'park' | 'museum' | 'viewpoint';
  rating: number;
  reviewsCount: number;
  coordinates: Coordinates;
  distanceFromRouteKm: number;
  detourMinutes: number;
  estimatedVisitTimeMinutes: number;
  description: string;
  photoUrl: string;
  tags: string[];
  cityNearby?: string;
}

export interface RestStopSuggestion {
  id: string;
  name: string;
  townOrArea: string;
  coordinates: Coordinates;
  distanceFromRouteKm: number;
  recommendedReachTime: string;
  stopDurationMinutes: number;
  facilities: string[]; // e.g. ['Restaurant', 'Cafe', 'Petrol Pump', 'Clean Restrooms', 'Parking']
  reason: string;
}

export interface OvernightStaySuggestion {
  city: string;
  coordinates: Coordinates;
  recommendedArrival: string;
  nextDayDeparture: string;
  distanceCoveredKm: number;
  remainingDistanceKm: number;
  suggestedHotels: PlaceDiscoveryItem[];
  reason: string;
  dinnerSpots: PlaceDiscoveryItem[];
}

export interface RefuelStop {
  id: string;
  stationName: string;
  brand: string;
  coordinates: Coordinates;
  atKm: number;
  distanceFromRouteKm: number;
  estimatedReachTime: string;
  remainingRangeBeforeKm: number;
  litresToRefuel: number;
  estimatedCost: number;
  amenities?: string[];
  fuelTypes?: string[];
}

export interface FuelPlan {
  vehicleMileageKmPerL: number;
  fuelTankCapacityL: number;
  currentFuelPercent: number;
  fuelPricePerL: number;
  totalFuelRequiredL: number;
  totalFuelCost: number;
  currentRangeKm: number;
  fullTankRangeKm?: number;
  exhaustionPointKm?: number;
  needsRefueling: boolean;
  refuelStops: RefuelStop[];
}

export interface TimelineEvent {
  time: string;
  title: string;
  type: 'depart' | 'drive' | 'rest_stop' | 'tourist_spot' | 'lunch' | 'fuel' | 'overnight_arrival' | 'final_destination';
  locationName: string;
  coordinates?: Coordinates;
  durationMinutes?: number;
  distanceFromPrevKm?: number;
  description?: string;
  detourMinutes?: number;
  actionItem?: any;
}

export interface TripDayItinerary {
  dayNumber: number;
  date: string;
  startLocation: string;
  endLocation: string;
  distanceKm: number;
  drivingTimeMinutes: number;
  breakTimeMinutes: number;
  fuelRequiredL: number;
  fuelCost: number;
  timeline: TimelineEvent[];
  overnightStay?: OvernightStaySuggestion;
}

export interface RouteRecommendation {
  id: string;
  type: 'rest_stop' | 'overnight' | 'fuel' | 'tourist' | 'scenic_corridor';
  title: string;
  description: string;
  reason: string;
  actionLabel: string;
  detourInfo?: { distanceKm: number; minutes: number };
  data?: any;
}

export interface RouteResult {
  id: string;
  name: string;
  badgeType?: RouteBadgeType;
  distanceMeters: number;
  durationSeconds: number;
  trafficLevel: 'light' | 'moderate' | 'heavy';
  isFastest?: boolean;
  hasTolls: boolean;
  tollEstimate: {
    hasTolls: boolean;
    totalCost: number;
    plazasCount: number;
  };
  hasHighways: boolean;
  majorHighways: string[];
  citiesAlongRoute: RouteCity[];
  touristSpots: TouristSpot[];
  restStops: RestStopSuggestion[];
  fuelPlan: FuelPlan;
  overnightSuggestions: OvernightStaySuggestion[];
  dailyItineraries: TripDayItinerary[];
  recommendations: RouteRecommendation[];
  geometry: {
    type: 'LineString';
    coordinates: Coordinates[];
  };
  steps: RouteStep[];
  fuelEstimate: FuelEnergyEstimate;
}

export type PlaceCategory =
  | 'restaurant'
  | 'cafe'
  | 'hotel'
  | 'gas_station'
  | 'hospital'
  | 'attraction'
  | 'shopping'
  | 'parking'
  | 'rest_area';

export interface PlaceDiscoveryItem {
  id: string;
  name: string;
  category: PlaceCategory;
  rating: number;
  reviewsCount: number;
  address: string;
  coordinates: Coordinates;
  openNow: boolean;
  openingHours?: string;
  distanceFromRouteKm?: number;
  priceLevel?: '$' | '$$' | '$$$' | '$$$$';
  photoUrl: string;
  description: string;
  tags: string[];
  phone?: string;
  googleMapsUri?: string;
  reviewSnippets?: string[];
  groundedWithGoogleMaps?: boolean;
}

export interface TripPlan {
  id: string;
  title: string;
  description: string;
  stops: LocationPoint[];
  travelDate?: string;
  totalDistanceKm: number;
  totalDurationMin: number;
  overnightStops: string[];
  breakStops: string[];
  createdAt: string;
}

export type MapStyleType = 'streets' | 'navigation-dark' | 'voyager' | 'satellite' | 'terrain' | 'starlight';

export interface OfflineRegion {
  id: string;
  name: string;
  description: string;
  bounds: {
    minLng: number;
    minLat: number;
    maxLng: number;
    maxLat: number;
  };
  center: Coordinates;
  zoom: number;
  sizeMb: number;
  downloadedAt: string;
  expiresAt: string;
  tileCount: number;
  poisCount: number;
  cachedPlaces?: PlaceDiscoveryItem[];
}

export type ActiveScreen = 'map' | 'routes' | 'places' | 'trips' | 'saved' | 'profile' | 'settings';

export interface TravelPreferences {
  startDate: string; // YYYY-MM-DD
  startTime: string; // e.g. "07:00"
  maxDailyDrivingHours: number; // e.g. 8
  preferredRestIntervalHours: number; // e.g. 2.5
  preferredRestDurationMinutes: number; // e.g. 25
  preferredDepartureTime: string; // e.g. "07:00"
  vehicleMileageKmPerL: number; // e.g. 15
  fuelTankCapacityL: number; // e.g. 45
  currentFuelPercent: number; // e.g. 70
  fuelPrice: number; // e.g. 95
  currencySymbol: string; // e.g. '₹'
}
