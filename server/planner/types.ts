export type TravelMode = 'car' | 'bike' | 'bus' | 'train';
export type AccommodationTier = 'budget' | 'moderate' | 'premium';
export type RouteCategory = 'fastest' | 'sightseeing' | 'scenic' | 'budget';
export type AttractionCategory =
  | 'monument'
  | 'attraction'
  | 'nature'
  | 'waterfall_lake'
  | 'viewpoint'
  | 'temple'
  | 'food'
  | 'market'
  | 'museum';

export type FatigueRisk = 'low' | 'moderate' | 'elevated' | 'high';
export type DataOrigin = 'verified_osm' | 'verified_osrm' | 'estimated';

export interface LatLngPoint {
  name: string;
  address?: string;
  lat: number;
  lng: number;
}

export interface JourneyRequest {
  origin: LatLngPoint;
  destination: LatLngPoint;
  startDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  availableDays: number;
  travelMode: TravelMode;
  travelers: number;
  totalBudget: number;
  currency: 'USD' | 'INR' | 'EUR' | 'GBP' | 'CAD';
  accommodationTier: AccommodationTier;
  preferredAttractions: AttractionCategory[];
  maxDailyDrivingHours: number;
  preferredDepartureTime: string; // HH:MM
  preferredArrivalTime: string; // HH:MM
  maxDetourKm?: number;
  vehicleMpg?: number;
  fuelPricePerLiter?: number;
  weights?: RouteWeightConfig;
}

export interface RouteWeightConfig {
  time: number;
  distance: number;
  attractions: number;
  scenic: number;
  cost: number;
  fatigue: number;
}

export interface GraphNode {
  id: string;
  name: string;
  lat: number;
  lng: number;
  isHub?: boolean;
  scenicScore?: number; // 0..10
  heritageScore?: number; // 0..10
  budgetBonus?: number; // 0..10
}

export interface GraphEdge {
  from: string;
  to: string;
  distanceKm: number;
  durationMin: number;
  cost: number;
  scenicWeight: number; // lower = better scenic cost
  sightseeingWeight: number; // lower = better sightseeing cost
  tollCost: number;
  hasHighway: boolean;
}

export interface PlannerGraph {
  nodes: Map<string, GraphNode>;
  adj: Map<string, GraphEdge[]>;
}

export interface PoiCandidate {
  id: string;
  name: string;
  category: AttractionCategory;
  lat: number;
  lng: number;
  rating: number; // 1..5
  popularity: number; // 0..100
  visitDurationMin: number;
  openTime: string; // HH:MM
  closeTime: string; // HH:MM
  closedDays?: number[]; // 0=Sun..6=Sat
  entryFee: number; // local currency per person
  description: string;
  imageUrl?: string;
  detourKm: number;
  detourMin: number;
  routeProgressKm: number;
  relevanceScore: number; // 0..100
  clusterId: number; // -1 for noise
  dataOrigin: DataOrigin;
  hoursVerified: boolean;
  routeIds?: string[];
  tags: string[];
}

export interface AccommodationOption {
  id: string;
  name: string;
  city: string;
  tier: AccommodationTier;
  lat: number;
  lng: number;
  rating: number; // 1..5
  pricePerNight: number;
  distanceFromRouteKm: number;
  parkingAvailable: boolean;
  safetyScore: number; // 0..10
  checkInTime: string;
  checkOutTime: string;
  availabilityVerified: false; // strictly false unless live booking API connected
  availabilityNote: string;
  dataOrigin: DataOrigin;
}

export interface ScheduleEvent {
  id: string;
  type:
    | 'departure'
    | 'drive'
    | 'attraction'
    | 'lunch'
    | 'dinner'
    | 'rest_break'
    | 'hotel_checkin';
  title: string;
  subtitle?: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationMin: number;
  distanceKm?: number;
  cost?: number;
  lat?: number;
  lng?: number;
  poiId?: string;
  clusterId?: number;
  openStatus?: 'open' | 'tight' | 'closed' | 'unknown';
  fatigueAfterMin?: number;
  notes?: string;
}

export interface DayPlan {
  dayNumber: number;
  date: string; // YYYY-MM-DD
  startLocation: string;
  endLocation: string;
  startTime: string;
  endTime: string;
  drivingDurationMin: number;
  distanceKm: number;
  sightseeingDurationMin: number;
  breakDurationMin: number;
  maxContinuousDrivingMin: number;
  fatigueRisk: FatigueRisk;
  feasible: boolean;
  warnings: string[];
  events: ScheduleEvent[];
  selectedPoiIds: string[];
  overnightHub?: {
    city: string;
    lat: number;
    lng: number;
    recommendedTier: AccommodationTier;
  };
  accommodationOptions: AccommodationOption[];
  selectedHotelId?: string;
  segmentCoordinates: [number, number][]; // [lng, lat]
  estimatedCost: number;
}

export interface CostBreakdown {
  fuelOrTransit: number;
  tolls: number;
  lodging: number;
  food: number;
  attractions: number;
  total: number;
  perTraveler: number;
  perDay: number;
  currency: 'USD' | 'INR' | 'EUR' | 'GBP' | 'CAD';
  withinBudget: boolean;
  varianceFromBudget: number;
}

export interface NormalizedMetrics {
  time: number; // 0..1 (1 = best)
  distance: number;
  attractions: number;
  scenic: number;
  cost: number;
  fatigue: number;
}

export interface RoutePlanOption {
  id: string;
  category: RouteCategory;
  name: string;
  tagline: string;
  color: string;
  distanceKm: number;
  durationMin: number;
  distanceSource: DataOrigin;
  roadConditions: string;
  tollEstimate: number;
  tollEstimated: boolean;
  corridorHubs: string[];
  geometry: [number, number][]; // [lng, lat]
  attractions: PoiCandidate[];
  selectedAttractions: PoiCandidate[];
  restStops: { id: string; name: string; lat: number; lng: number; atKm: number; facilities: string[] }[];
  restaurants: { id: string; name: string; lat: number; lng: number; cuisine: string; dataOrigin: DataOrigin }[];
  days: DayPlan[];
  overnightSuggestions: AccommodationOption[];
  costBreakdown: CostBreakdown;
  scenicScore: number; // 0..10
  fatigueRisk: FatigueRisk;
  feasible: boolean;
  scheduleWarnings: string[];
  normalizedMetrics: NormalizedMetrics;
  weightedScore: number; // 0..100
  isParetoOptimal: boolean;
  dominatedBy: string[];
  whyRecommended: string;
  tradeOffSummary: string;
}

export interface AlgorithmSpec {
  id: string;
  name: string;
  responsibility: string;
  purpose: string;
  inputs: string[];
  outputs: string[];
  complexity: string;
  limitations: string[];
}

export interface PlannerResponse {
  request: JourneyRequest;
  routes: RoutePlanOption[];
  recommendedRouteId: string;
  paretoFrontierIds: string[];
  algorithms: AlgorithmSpec[];
  generatedAt: string;
  notices: string[];
}

export interface RecalculateRequest {
  request: JourneyRequest;
  route: RoutePlanOption;
  selectedPoiIds: string[];
  customOvernightCity?: { dayNumber: number; city: string; lat: number; lng: number };
  selectedHotelByDay?: Record<number, string>;
}
