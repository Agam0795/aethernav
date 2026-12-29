import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AccommodationOption,
  AlgorithmSpec,
  AttractionCategory,
  DayPlan,
  JourneyRequest,
  LatLngPoint,
  PlannerResponse,
  PoiCandidate,
  RoutePlanOption,
  RouteWeightConfig,
  TravelMode,
} from '../types/planner';
import { WeatherResponse, StopWeatherForecast, DistanceUnit, TempUnit } from '../types/waymark';
import { useNavigation } from './NavigationContext';

export type UnifiedTab = 'routes' | 'compare' | 'itinerary' | 'explore' | 'budget' | 'saved' | 'live';

export interface StopExpenseOverride {
  fuel?: number;
  lodging?: number;
  food?: number;
  activities?: number;
}

export interface LegExpenseOverride {
  fuel: number;
  tolls: number;
}

export interface UnifiedSavedTrip {
  id: string;
  label: string;
  savedAt: string;
  plan: PlannerResponse;
  selectedRouteId: string;
  notesByStopId: Record<string, { text: string; updatedAt: string }>;
  stopExpenses: Record<string, StopExpenseOverride>;
  legExpenses: Record<string, LegExpenseOverride>;
}

export interface UnifiedStarterPreset {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  color: string;
  request: Partial<JourneyRequest>;
  defaultStops?: { name: string; lat: number; lng: number; notes?: string }[];
}

export const UNIFIED_WEIGHTS_DEFAULT: RouteWeightConfig = {
  time: 22,
  distance: 12,
  attractions: 22,
  scenic: 18,
  cost: 16,
  fatigue: 10,
};

function upcomingDate(daysAhead = 5): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export const EMPTY_JOURNEY_REQUEST: JourneyRequest = {
  origin: { name: '', lat: 0, lng: 0 },
  destination: { name: '', lat: 0, lng: 0 },
  startDate: upcomingDate(5),
  startTime: '08:00',
  availableDays: 2,
  travelMode: 'car',
  travelers: 2,
  totalBudget: 18000,
  currency: 'INR',
  accommodationTier: 'moderate',
  preferredAttractions: ['monument', 'viewpoint', 'nature', 'food'],
  maxDailyDrivingHours: 7,
  preferredDepartureTime: '08:00',
  preferredArrivalTime: '19:30',
  maxDetourKm: 30,
  vehicleMpg: 28,
  fuelPricePerLiter: 102,
  weights: UNIFIED_WEIGHTS_DEFAULT,
};

export const STARTER_PRESETS: UnifiedStarterPreset[] = [
  {
    id: 'preset-mumbai-bengaluru',
    title: 'Mumbai → Bengaluru',
    subtitle: 'Western Ghats & Deccan highway corridor',
    badge: 'IN · 2d',
    color: '#2563eb',
    request: {
      origin: { name: 'Mumbai', address: 'Mumbai, Maharashtra, India', lat: 19.076, lng: 72.8777 },
      destination: { name: 'Bengaluru', address: 'Bengaluru, Karnataka, India', lat: 12.9716, lng: 77.5946 },
      availableDays: 2,
      currency: 'INR',
      totalBudget: 24000,
      fuelPricePerLiter: 104,
      maxDailyDrivingHours: 8,
      preferredAttractions: ['monument', 'nature', 'temple', 'food'],
    },
  },
  {
    id: 'preset-delhi-jaipur',
    title: 'Delhi → Jaipur',
    subtitle: 'Forts, palaces & Golden Triangle heritage',
    badge: 'IN · 2d',
    color: '#7c3aed',
    request: {
      origin: { name: 'New Delhi', address: 'New Delhi, India', lat: 28.6139, lng: 77.209 },
      destination: { name: 'Jaipur', address: 'Jaipur, Rajasthan, India', lat: 26.9124, lng: 75.7873 },
      availableDays: 2,
      currency: 'INR',
      totalBudget: 18000,
      fuelPricePerLiter: 102,
      maxDailyDrivingHours: 6,
      preferredAttractions: ['monument', 'viewpoint', 'market', 'food'],
    },
  },
  {
    id: 'preset-mumbai-goa',
    title: 'Mumbai → Goa',
    subtitle: 'Konkan coast viewpoints & seafood stops',
    badge: 'IN · 3d',
    color: '#0d9488',
    request: {
      origin: { name: 'Mumbai', address: 'Mumbai, Maharashtra, India', lat: 19.076, lng: 72.8777 },
      destination: { name: 'Panaji, Goa', address: 'Panaji, Goa, India', lat: 15.4909, lng: 73.8278 },
      availableDays: 3,
      currency: 'INR',
      totalBudget: 30000,
      fuelPricePerLiter: 104,
      maxDailyDrivingHours: 6,
      preferredAttractions: ['nature', 'viewpoint', 'waterfall_lake', 'food'],
    },
  },
  {
    id: 'preset-pch',
    title: 'Pacific Coast Highway',
    subtitle: 'San Francisco → Big Sur → Santa Barbara',
    badge: 'US · 3d',
    color: '#0284c7',
    request: {
      origin: { name: 'San Francisco', address: 'San Francisco, CA, USA', lat: 37.7749, lng: -122.4194 },
      destination: { name: 'Santa Barbara', address: 'Santa Barbara, CA, USA', lat: 34.4208, lng: -119.6982 },
      availableDays: 3,
      currency: 'USD',
      totalBudget: 1450,
      vehicleMpg: 28,
      fuelPricePerLiter: 1.28,
      maxDailyDrivingHours: 5,
      preferredAttractions: ['viewpoint', 'nature', 'waterfall_lake', 'food'],
    },
  },
  {
    id: 'preset-blueridge',
    title: 'Shenandoah & Blue Ridge',
    subtitle: 'Skyline Drive crests to Roanoke Valley',
    badge: 'US · 3d',
    color: '#059669',
    request: {
      origin: { name: 'Front Royal', address: 'Front Royal, VA, USA', lat: 38.9182, lng: -78.1944 },
      destination: { name: 'Roanoke', address: 'Roanoke, VA, USA', lat: 37.271, lng: -79.9414 },
      availableDays: 3,
      currency: 'USD',
      totalBudget: 980,
      vehicleMpg: 26,
      fuelPricePerLiter: 0.92,
      maxDailyDrivingHours: 5,
      preferredAttractions: ['viewpoint', 'nature', 'monument', 'food'],
    },
  },
];

export const CURRENCY_SYMBOL: Record<JourneyRequest['currency'], string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
};

export function formatMoney(amount: number, currency: JourneyRequest['currency']): string {
  const sym = CURRENCY_SYMBOL[currency] || '$';
  return `${sym}${Math.round(amount).toLocaleString()}`;
}

export function formatDist(km: number, unit: DistanceUnit): string {
  if (unit === 'mi') {
    const mi = km * 0.621371;
    return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi).toLocaleString()} mi`;
  }
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`;
}

export function formatDur(min: number): string {
  const rounded = Math.max(0, Math.round(min));
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatTemp(tempF: number, unit: TempUnit): string {
  if (unit === 'C') return `${Math.round(((tempF - 32) * 5) / 9)}°C`;
  return `${Math.round(tempF)}°F`;
}

export function estimateFuelForKm(km: number, mpg: number, fuelPricePerLiter: number): number {
  const safeMpg = Math.max(5, mpg || 28);
  const litersPerKm = 3.78541 / (safeMpg * 1.60934);
  return Math.round(km * litersPerKm * Math.max(0, fuelPricePerLiter || 0) * 100) / 100;
}

const VALID_TABS = new Set<UnifiedTab>(['routes', 'compare', 'itinerary', 'explore', 'budget', 'saved', 'live']);

function readTabFromHash(): UnifiedTab {
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0] as UnifiedTab;
  if (raw === 'live') return 'routes';
  return VALID_TABS.has(raw) ? raw : 'routes';
}

const SAVED_KEY = 'aethernav_unified_saved_v1';
const NOTES_KEY = 'aethernav_unified_notes_v1';
const EXPENSES_STOP_KEY = 'aethernav_unified_stop_exp_v1';
const EXPENSES_LEG_KEY = 'aethernav_unified_leg_exp_v1';
const PREFS_KEY = 'aethernav_unified_prefs_v1';
const WEATHER_CACHE_KEY = 'aethernav_unified_weather_v1';

interface UnifiedPrefs {
  distanceUnit: DistanceUnit;
  tempUnit: TempUnit;
  avoidTolls: boolean;
  avoidHighways: boolean;
  mapStyle: 'streets' | 'voyager' | 'terrain' | 'navigation-dark';
  showDaySegments: boolean;
}

const DEFAULT_PREFS: UnifiedPrefs = {
  distanceUnit: 'km',
  tempUnit: 'C',
  avoidTolls: false,
  avoidHighways: false,
  mapStyle: 'streets',
  showDaySegments: true,
};

function reScoreRoutes(routes: RoutePlanOption[], weights: RouteWeightConfig): RoutePlanOption[] {
  const sum = Math.max(1, weights.time + weights.distance + weights.attractions + weights.scenic + weights.cost + weights.fatigue);
  return routes.map((r) => {
    const n = r.normalizedMetrics;
    const score = Math.round(
      ((n.time * weights.time +
        n.distance * weights.distance +
        n.attractions * weights.attractions +
        n.scenic * weights.scenic +
        n.cost * weights.cost +
        n.fatigue * weights.fatigue) /
        sum) *
        100
    );
    return { ...r, weightedScore: score };
  });
}

function buildWeatherKey(route: RoutePlanOption, startDate: string): string {
  const sig = route.days
    .map((d) => `${d.dayNumber}:${d.date}:${d.selectedPoiIds.join(',')}`)
    .join('|');
  return `${route.id}|${startDate}|${sig}`;
}

interface UnifiedTripContextValue {
  activeTab: UnifiedTab;
  setTab: (tab: UnifiedTab) => void;
  request: JourneyRequest;
  updateRequest: (patch: Partial<JourneyRequest>) => void;
  prefs: UnifiedPrefs;
  updatePrefs: (patch: Partial<UnifiedPrefs>) => void;
  weights: RouteWeightConfig;
  setWeights: (w: RouteWeightConfig) => void;

  // Plan & Routes (starts null — no pre-fixed route on app load!)
  plan: PlannerResponse | null;
  routes: RoutePlanOption[];
  selectedRoute: RoutePlanOption | null;
  selectedRouteId: string;
  setSelectedRouteId: (id: string) => void;
  algorithms: AlgorithmSpec[];
  isGenerating: boolean;
  isRecalculating: boolean;
  error: string | null;
  clearError: () => void;
  clearActivePlan: () => void;

  // Actions
  generateRoutes: (overrideReq?: Partial<JourneyRequest>) => Promise<PlannerResponse | null>;
  loadPreset: (preset: UnifiedStarterPreset) => Promise<void>;
  togglePoi: (poiId: string) => Promise<void>;
  reorderPoiOrder: (orderedPoiIds: string[]) => Promise<void>;
  selectHotelForDay: (dayNumber: number, hotelId: string) => Promise<void>;
  setCustomOvernight: (dayNumber: number, city: string, lat: number, lng: number) => Promise<void>;
  addCustomStop: (pt: LatLngPoint) => Promise<void>;

  // Notes (auto-saved per stop!)
  notesByStopId: Record<string, { text: string; updatedAt: string }>;
  updateStopNote: (stopId: string, text: string) => void;

  // Grounded Weather (Gemini + Google Search grounding via /api/weather)
  weather: WeatherResponse | null;
  weatherByStopId: Map<string, StopWeatherForecast>;
  isLoadingWeather: boolean;
  weatherError: string | null;
  fetchWeather: (forceRefresh?: boolean) => Promise<void>;

  // Expenses (Waymark leg fuel + per-stop expenses unified!)
  stopExpenses: Record<string, StopExpenseOverride>;
  legExpenses: Record<string, LegExpenseOverride>;
  updateStopExpense: (stopId: string, field: keyof StopExpenseOverride, val: number) => void;
  updateLegExpense: (legKey: string, patch: Partial<LegExpenseOverride>) => void;
  estimateAllLegFuel: () => void;
  estimateSingleLegFuel: (legKey: string, distanceKm: number) => void;

  // Saved trips (localStorage + MongoDB Atlas sync!)
  savedTrips: UnifiedSavedTrip[];
  dbConnected: boolean | null;
  saveCurrentTrip: (label?: string) => void;
  loadSavedTrip: (trip: UnifiedSavedTrip) => void;
  duplicateSavedTrip: (trip: UnifiedSavedTrip) => void;
  renameSavedTrip: (id: string, label: string) => void;
  deleteSavedTrip: (id: string) => void;
  importTripFromJson: (raw: string) => void;
  exportCurrentTripJson: () => void;
  buildMarkdownExport: () => string;

  // Map focus, layout collapse & handoff to Live Nav HUD
  focusedStopId: string | null;
  setFocusedStopId: (id: string | null) => void;
  focusedDayNumber: number | null;
  setFocusedDayNumber: (day: number | null) => void;
  isMapExpanded: boolean;
  setIsMapExpanded: (expanded: boolean) => void;
  sendToLiveNav: () => void;
}

const UnifiedTripContext = createContext<UnifiedTripContextValue | undefined>(undefined);

export const UnifiedTripProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const nav = useNavigation();

  const [activeTab, setActiveTab] = useState<UnifiedTab>(readTabFromHash);
  const [request, setRequest] = useState<JourneyRequest>(EMPTY_JOURNEY_REQUEST);
  const [prefs, setPrefs] = useState<UnifiedPrefs>(() => {
    try {
      const s = localStorage.getItem(PREFS_KEY);
      if (s) return { ...DEFAULT_PREFS, ...JSON.parse(s) };
    } catch { /* ignore */ }
    return DEFAULT_PREFS;
  });
  const [weights, setWeights] = useState<RouteWeightConfig>(UNIFIED_WEIGHTS_DEFAULT);
  const [plan, setPlan] = useState<PlannerResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [algorithms, setAlgorithms] = useState<AlgorithmSpec[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [notesByStopId, setNotesByStopId] = useState<Record<string, { text: string; updatedAt: string }>>(() => {
    try { return JSON.parse(localStorage.getItem(NOTES_KEY) || '{}'); } catch { return {}; }
  });
  const [stopExpenses, setStopExpenses] = useState<Record<string, StopExpenseOverride>>(() => {
    try { return JSON.parse(localStorage.getItem(EXPENSES_STOP_KEY) || '{}'); } catch { return {}; }
  });
  const [legExpenses, setLegExpenses] = useState<Record<string, LegExpenseOverride>>(() => {
    try { return JSON.parse(localStorage.getItem(EXPENSES_LEG_KEY) || '{}'); } catch { return {}; }
  });
  const [savedTrips, setSavedTrips] = useState<UnifiedSavedTrip[]>(() => {
    try { return JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); } catch { return []; }
  });
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);

  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const [focusedStopId, setFocusedStopId] = useState<string | null>(null);
  const [focusedDayNumber, setFocusedDayNumber] = useState<number | null>(null);
  const [isMapExpanded, setIsMapExpanded] = useState<boolean>(
    () => window.location.hash === '#live' || window.location.hash === '#/live'
  );

  // Hash routing sync
  const setTab = useCallback((tab: UnifiedTab) => {
    setActiveTab(tab);
    const nextHash = `#/${tab}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
  }, []);

  useEffect(() => {
    const onHash = () => setActiveTab(readTabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Persist lightweight prefs, notes, expenses, and saved trips
  useEffect(() => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch { /* ignore */ } }, [prefs]);
  useEffect(() => { try { localStorage.setItem(NOTES_KEY, JSON.stringify(notesByStopId)); } catch { /* ignore */ } }, [notesByStopId]);
  useEffect(() => { try { localStorage.setItem(EXPENSES_STOP_KEY, JSON.stringify(stopExpenses)); } catch { /* ignore */ } }, [stopExpenses]);
  useEffect(() => { try { localStorage.setItem(EXPENSES_LEG_KEY, JSON.stringify(legExpenses)); } catch { /* ignore */ } }, [legExpenses]);
  useEffect(() => { try { localStorage.setItem(SAVED_KEY, JSON.stringify(savedTrips)); } catch { /* ignore */ } }, [savedTrips]);

  // Load algorithms metadata + DB status + remote saved trips from MongoDB Atlas
  useEffect(() => {
    fetch('/api/planner/algorithms')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (Array.isArray(d?.algorithms)) setAlgorithms(d.algorithms); })
      .catch(() => {});

    fetch('/api/db/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setDbConnected(Boolean(d.connected)); })
      .catch(() => setDbConnected(false));

    fetch('/api/planner/trips')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.trips) && d.trips.length > 0) {
          setSavedTrips((prev) => {
            const seen = new Set(d.trips.map((t: UnifiedSavedTrip) => t.id));
            return [...d.trips, ...prev.filter((t) => !seen.has(t.id))];
          });
        }
      })
      .catch(() => {});
  }, []);

  const routes = useMemo(() => (plan ? reScoreRoutes(plan.routes, weights) : []), [plan, weights]);
  const selectedRoute = useMemo(() => {
    if (routes.length === 0) return null;
    return routes.find((r) => r.id === selectedRouteId) || routes[0];
  }, [routes, selectedRouteId]);

  const weatherByStopId = useMemo(() => {
    const map = new Map<string, StopWeatherForecast>();
    (weather?.forecasts || []).forEach((f) => map.set(f.stopId, f));
    return map;
  }, [weather]);

  // Restore cached weather when switching route / date
  useEffect(() => {
    if (!selectedRoute) {
      setWeather(null);
      return;
    }
    try {
      const cache = JSON.parse(sessionStorage.getItem(WEATHER_CACHE_KEY) || '{}') as Record<string, WeatherResponse>;
      const hit = cache[buildWeatherKey(selectedRoute, request.startDate)];
      setWeather(hit || null);
    } catch {
      setWeather(null);
    }
    setWeatherError(null);
  }, [selectedRoute?.id, request.startDate]);

  const updateRequest = useCallback((patch: Partial<JourneyRequest>) => {
    setRequest((prev) => ({ ...prev, ...patch }));
  }, []);

  const updatePrefs = useCallback((patch: Partial<UnifiedPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const clearError = useCallback(() => setError(null), []);

  const clearActivePlan = useCallback(() => {
    setPlan(null);
    setSelectedRouteId('');
    setWeather(null);
    setFocusedStopId(null);
    setFocusedDayNumber(null);
    setRequest((prev) => ({
      ...prev,
      origin: { name: '', lat: 0, lng: 0 },
      destination: { name: '', lat: 0, lng: 0 },
    }));
  }, []);

  const generateRoutes = useCallback(
    async (overrideReq?: Partial<JourneyRequest>): Promise<PlannerResponse | null> => {
      const merged: JourneyRequest = { ...request, ...(overrideReq || {}), weights };
      if (!merged.origin.name.trim() || !merged.destination.name.trim()) {
        setError('Enter both a starting location and destination.');
        return null;
      }
      if (!merged.origin.lat && !merged.origin.lng) {
        setError('Choose a valid starting location from the search list.');
        return null;
      }
      if (!merged.destination.lat && !merged.destination.lng) {
        setError('Choose a valid destination from the search list.');
        return null;
      }

      setRequest(merged);
      setIsGenerating(true);
      setError(null);
      try {
        const res = await fetch('/api/planner/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(merged),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not compute optimized routes.');
        setPlan(data as PlannerResponse);
        setSelectedRouteId(data.recommendedRouteId || data.routes?.[0]?.id || '');
        if (Array.isArray(data.algorithms)) setAlgorithms(data.algorithms);
        setFocusedDayNumber(null);
        setFocusedStopId(null);
        return data as PlannerResponse;
      } catch (err: any) {
        setError(err?.message || 'Route generation failed.');
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [request, weights]
  );

  const loadPreset = useCallback(
    async (preset: UnifiedStarterPreset) => {
      const merged = { ...request, ...preset.request };
      setRequest(merged);
      await generateRoutes(preset.request);
    },
    [request, generateRoutes]
  );

  const recalculate = useCallback(
    async (
      route: RoutePlanOption,
      selectedPoiIds: string[],
      extra?: {
        customOvernightCity?: { dayNumber: number; city: string; lat: number; lng: number };
        selectedHotelByDay?: Record<number, string>;
      }
    ) => {
      setIsRecalculating(true);
      setError(null);
      try {
        const res = await fetch('/api/planner/recalculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            request: { ...request, weights },
            route,
            selectedPoiIds,
            customOvernightCity: extra?.customOvernightCity,
            selectedHotelByDay: extra?.selectedHotelByDay,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.route) throw new Error(data?.error || 'Recalculate failed.');
        setPlan((prev) =>
          prev
            ? { ...prev, routes: prev.routes.map((r) => (r.id === route.id ? data.route : r)) }
            : prev
        );
      } catch (err: any) {
        setError(err?.message || 'Could not update schedule.');
      } finally {
        setIsRecalculating(false);
      }
    },
    [request, weights]
  );

  const togglePoi = useCallback(
    async (poiId: string) => {
      if (!selectedRoute) return;
      const set = new Set(selectedRoute.selectedAttractions.map((p) => p.id));
      if (set.has(poiId)) set.delete(poiId);
      else set.add(poiId);
      await recalculate(selectedRoute, Array.from(set));
    },
    [selectedRoute, recalculate]
  );

  const reorderPoiOrder = useCallback(
    async (orderedPoiIds: string[]) => {
      if (!selectedRoute) return;
      const byId = new Map(selectedRoute.attractions.map((p) => [p.id, p]));
      const total = Math.max(10, selectedRoute.distanceKm);
      const updatedAttractions = selectedRoute.attractions.map((p) => {
        const idx = orderedPoiIds.indexOf(p.id);
        if (idx === -1) return p;
        return {
          ...p,
          routeProgressKm: Math.round(((idx + 1) / (orderedPoiIds.length + 1)) * total * 10) / 10,
        };
      });
      const patchedRoute: RoutePlanOption = {
        ...selectedRoute,
        attractions: updatedAttractions,
        selectedAttractions: orderedPoiIds
          .map((id) => updatedAttractions.find((a) => a.id === id) || byId.get(id))
          .filter(Boolean) as PoiCandidate[],
      };
      await recalculate(patchedRoute, orderedPoiIds);
    },
    [selectedRoute, recalculate]
  );

  const addCustomStop = useCallback(
    async (pt: LatLngPoint) => {
      if (!selectedRoute) return;
      const id = `custom-${Date.now()}`;
      const newPoi: PoiCandidate = {
        id,
        name: pt.name,
        category: 'attraction',
        lat: pt.lat,
        lng: pt.lng,
        rating: 4.5,
        popularity: 75,
        visitDurationMin: 60,
        openTime: '08:00',
        closeTime: '20:00',
        entryFee: 0,
        description: pt.address || 'Custom stop added to itinerary.',
        detourKm: 4,
        detourMin: 8,
        routeProgressKm: Math.round(selectedRoute.distanceKm * 0.5),
        relevanceScore: 85,
        clusterId: -1,
        dataOrigin: 'verified_osm',
        hoursVerified: false,
        tags: ['custom'],
      };
      const patchedRoute: RoutePlanOption = {
        ...selectedRoute,
        attractions: [newPoi, ...selectedRoute.attractions],
        selectedAttractions: [...selectedRoute.selectedAttractions, newPoi],
      };
      setPlan((prev) =>
        prev ? { ...prev, routes: prev.routes.map((r) => (r.id === selectedRoute.id ? patchedRoute : r)) } : prev
      );
      await recalculate(
        patchedRoute,
        patchedRoute.selectedAttractions.map((p) => p.id)
      );
    },
    [selectedRoute, recalculate]
  );

  const selectHotelForDay = useCallback(
    async (dayNumber: number, hotelId: string) => {
      if (!selectedRoute) return;
      const map: Record<number, string> = {};
      selectedRoute.days.forEach((d) => {
        if (d.selectedHotelId) map[d.dayNumber] = d.selectedHotelId;
      });
      map[dayNumber] = hotelId;
      await recalculate(
        selectedRoute,
        selectedRoute.selectedAttractions.map((p) => p.id),
        { selectedHotelByDay: map }
      );
    },
    [selectedRoute, recalculate]
  );

  const setCustomOvernight = useCallback(
    async (dayNumber: number, city: string, lat: number, lng: number) => {
      if (!selectedRoute) return;
      await recalculate(
        selectedRoute,
        selectedRoute.selectedAttractions.map((p) => p.id),
        { customOvernightCity: { dayNumber, city, lat, lng } }
      );
    },
    [selectedRoute, recalculate]
  );

  const updateStopNote = useCallback((stopId: string, text: string) => {
    const updatedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setNotesByStopId((prev) => ({ ...prev, [stopId]: { text, updatedAt } }));
  }, []);

  const fetchWeather = useCallback(
    async (forceRefresh = false) => {
      if (!selectedRoute) return;
      const cacheKey = buildWeatherKey(selectedRoute, request.startDate);
      if (!forceRefresh) {
        try {
          const cache = JSON.parse(sessionStorage.getItem(WEATHER_CACHE_KEY) || '{}') as Record<string, WeatherResponse>;
          if (cache[cacheKey]) {
            setWeather(cache[cacheKey]);
            return;
          }
        } catch { /* ignore */ }
      }

      const stops = selectedRoute.days.flatMap((d) => {
        const stopList: Array<{ id: string; name: string; location: string; dayNumber: number; date: string; lat: number; lng: number }> = [];
        d.selectedPoiIds.forEach((pid) => {
          const p = selectedRoute.attractions.find((x) => x.id === pid);
          if (p) {
            stopList.push({
              id: p.id,
              name: p.name,
              location: p.category.replace('_', ' '),
              dayNumber: d.dayNumber,
              date: d.date,
              lat: p.lat,
              lng: p.lng,
            });
          }
        });
        if (d.overnightHub) {
          stopList.push({
            id: `hub-d${d.dayNumber}`,
            name: d.overnightHub.city,
            location: 'Overnight hub',
            dayNumber: d.dayNumber,
            date: d.date,
            lat: d.overnightHub.lat,
            lng: d.overnightHub.lng,
          });
        }
        return stopList;
      });

      if (stops.length === 0) {
        stops.push(
          {
            id: 'origin',
            name: request.origin.name,
            location: request.origin.address || 'Start',
            dayNumber: 1,
            date: request.startDate,
            lat: request.origin.lat,
            lng: request.origin.lng,
          },
          {
            id: 'destination',
            name: request.destination.name,
            location: request.destination.address || 'Finish',
            dayNumber: selectedRoute.days.length,
            date: selectedRoute.days[selectedRoute.days.length - 1]?.date || request.startDate,
            lat: request.destination.lat,
            lng: request.destination.lng,
          }
        );
      }

      setIsLoadingWeather(true);
      setWeatherError(null);
      try {
        const res = await fetch('/api/weather', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tripName: `${request.origin.name} → ${request.destination.name}`,
            startDate: request.startDate,
            stops,
          }),
        });
        const data = (await res.json()) as WeatherResponse;
        if (!res.ok || !data?.forecasts?.length) {
          throw new Error(data?.error || 'Weather lookup failed.');
        }
        setWeather(data);
        try {
          const cache = JSON.parse(sessionStorage.getItem(WEATHER_CACHE_KEY) || '{}') as Record<string, WeatherResponse>;
          cache[cacheKey] = data;
          sessionStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(cache));
        } catch { /* ignore */ }
      } catch (err: any) {
        setWeatherError(err?.message || 'Could not fetch grounded forecast.');
      } finally {
        setIsLoadingWeather(false);
      }
    },
    [selectedRoute, request]
  );

  const updateStopExpense = useCallback((stopId: string, field: keyof StopExpenseOverride, val: number) => {
    setStopExpenses((prev) => ({
      ...prev,
      [stopId]: { ...prev[stopId], [field]: Math.max(0, Number.isFinite(val) ? val : 0) },
    }));
  }, []);

  const updateLegExpense = useCallback((legKey: string, patch: Partial<LegExpenseOverride>) => {
    setLegExpenses((prev) => {
      const curr = prev[legKey] || { fuel: 0, tolls: 0 };
      return {
        ...prev,
        [legKey]: {
          fuel: Math.max(0, patch.fuel !== undefined ? patch.fuel : curr.fuel),
          tolls: Math.max(0, patch.tolls !== undefined ? patch.tolls : curr.tolls),
        },
      };
    });
  }, []);

  const estimateSingleLegFuel = useCallback(
    (legKey: string, distanceKm: number) => {
      const fuel = estimateFuelForKm(distanceKm, request.vehicleMpg || 28, request.fuelPricePerLiter || 1.3);
      updateLegExpense(legKey, { fuel });
    },
    [request.vehicleMpg, request.fuelPricePerLiter, updateLegExpense]
  );

  const estimateAllLegFuel = useCallback(() => {
    if (!selectedRoute) return;
    setLegExpenses((prev) => {
      const next = { ...prev };
      selectedRoute.days.forEach((d) => {
        const key = `day-${d.dayNumber}`;
        const existing = next[key] || { fuel: 0, tolls: 0 };
        next[key] = {
          ...existing,
          fuel: estimateFuelForKm(d.distanceKm, request.vehicleMpg || 28, request.fuelPricePerLiter || 1.3),
        };
      });
      return next;
    });
  }, [selectedRoute, request.vehicleMpg, request.fuelPricePerLiter]);

  const saveCurrentTrip = useCallback(
    (label?: string) => {
      if (!plan) return;
      const trip: UnifiedSavedTrip = {
        id: `trip-${Date.now()}`,
        label: label || `${plan.request.origin.name} → ${plan.request.destination.name}`,
        savedAt: new Date().toISOString(),
        plan,
        selectedRouteId: selectedRoute?.id || plan.recommendedRouteId,
        notesByStopId,
        stopExpenses,
        legExpenses,
      };
      setSavedTrips((prev) => [trip, ...prev]);
      fetch('/api/planner/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trip),
      })
        .then((r) => { if (r.ok) setDbConnected(true); })
        .catch(() => {});
    },
    [plan, selectedRoute, notesByStopId, stopExpenses, legExpenses]
  );

  const loadSavedTrip = useCallback((trip: UnifiedSavedTrip) => {
    setRequest(trip.plan.request);
    setPlan(trip.plan);
    setSelectedRouteId(trip.selectedRouteId);
    if (trip.notesByStopId) setNotesByStopId((prev) => ({ ...prev, ...trip.notesByStopId }));
    if (trip.stopExpenses) setStopExpenses((prev) => ({ ...prev, ...trip.stopExpenses }));
    if (trip.legExpenses) setLegExpenses((prev) => ({ ...prev, ...trip.legExpenses }));
    setTab('routes');
  }, [setTab]);

  const duplicateSavedTrip = useCallback((trip: UnifiedSavedTrip) => {
    const copy: UnifiedSavedTrip = {
      ...trip,
      id: `trip-${Date.now()}`,
      label: `${trip.label} (Copy)`,
      savedAt: new Date().toISOString(),
    };
    setSavedTrips((prev) => [copy, ...prev]);
    fetch('/api/planner/trips', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(copy),
    }).catch(() => {});
  }, []);

  const renameSavedTrip = useCallback((id: string, label: string) => {
    setSavedTrips((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, label };
        fetch('/api/planner/trips', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(next),
        }).catch(() => {});
        return next;
      })
    );
  }, []);

  const deleteSavedTrip = useCallback((id: string) => {
    setSavedTrips((prev) => prev.filter((t) => t.id !== id));
    fetch(`/api/planner/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
  }, []);

  const buildMarkdownExport = useCallback(() => {
    if (!selectedRoute || !plan) return '';
    const lines: string[] = [
      `# ${request.origin.name} → ${request.destination.name}`,
      `*${selectedRoute.name} · ${formatDist(selectedRoute.distanceKm, prefs.distanceUnit)} · ${formatDur(selectedRoute.durationMin)} drive*`,
      '',
      `- **Start:** ${request.startDate} at ${request.startTime}`,
      `- **Travelers:** ${request.travelers} (${request.travelMode})`,
      `- **Est. Total:** ${formatMoney(selectedRoute.costBreakdown.total, request.currency)} / ${formatMoney(request.totalBudget, request.currency)} budget`,
      '',
    ];
    selectedRoute.days.forEach((d: DayPlan) => {
      lines.push(`## Day ${d.dayNumber}: ${d.startLocation} → ${d.endLocation} (${d.date})`);
      lines.push(`- Drive: ${formatDist(d.distanceKm, prefs.distanceUnit)} (${formatDur(d.drivingDurationMin)}) · Fatigue: ${d.fatigueRisk}`);
      d.events.forEach((ev) => {
        const note = ev.poiId ? notesByStopId[ev.poiId]?.text : '';
        lines.push(`- **${ev.startTime}** ${ev.title}${ev.durationMin > 0 ? ` (${ev.durationMin}m)` : ''}${note ? ` — *${note}*` : ''}`);
      });
      lines.push('');
    });
    return lines.join('\n');
  }, [selectedRoute, plan, request, prefs.distanceUnit, notesByStopId]);

  const exportCurrentTripJson = useCallback(() => {
    if (!plan) return;
    const payload: UnifiedSavedTrip = {
      id: `export-${Date.now()}`,
      label: `${request.origin.name} → ${request.destination.name}`,
      savedAt: new Date().toISOString(),
      plan,
      selectedRouteId: selectedRoute?.id || plan.recommendedRouteId,
      notesByStopId,
      stopExpenses,
      legExpenses,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${request.origin.name}-${request.destination.name}-aethernav.json`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [plan, request, selectedRoute, notesByStopId, stopExpenses, legExpenses]);

  const importTripFromJson = useCallback(
    (raw: string) => {
      const parsed = JSON.parse(raw);
      if (parsed?.plan?.routes && Array.isArray(parsed.plan.routes)) {
        const imported: UnifiedSavedTrip = {
          id: `imp-${Date.now()}`,
          label: String(parsed.label || 'Imported Trip'),
          savedAt: new Date().toISOString(),
          plan: parsed.plan,
          selectedRouteId: parsed.selectedRouteId || parsed.plan.recommendedRouteId,
          notesByStopId: parsed.notesByStopId || {},
          stopExpenses: parsed.stopExpenses || {},
          legExpenses: parsed.legExpenses || {},
        };
        setSavedTrips((prev) => [imported, ...prev]);
        loadSavedTrip(imported);
      } else {
        throw new Error('Invalid AetherNav trip JSON file.');
      }
    },
    [loadSavedTrip]
  );

  const sendToLiveNav = useCallback(() => {
    if (!selectedRoute || !plan || selectedRoute.geometry.length < 2) return;
    const orig = {
      id: 'unified-origin',
      name: request.origin.name,
      address: request.origin.address || request.origin.name,
      coordinates: [request.origin.lng, request.origin.lat] as [number, number],
    };
    const dest = {
      id: 'unified-dest',
      name: request.destination.name,
      address: request.destination.address || request.destination.name,
      coordinates: [request.destination.lng, request.destination.lat] as [number, number],
    };
    const stops = selectedRoute.selectedAttractions.slice(0, 8).map((p) => ({
      id: p.id,
      name: p.name,
      address: `${p.category.replace('_', ' ')} · ${p.detourKm}km detour`,
      coordinates: [p.lng, p.lat] as [number, number],
    }));

    const coords = selectedRoute.geometry;
    const stepStops = [
      { label: `Depart ${request.origin.name}`, coord: coords[0], type: 'depart' },
      ...selectedRoute.selectedAttractions.map((p) => ({
        label: `Continue toward ${p.name}`,
        coord: [p.lng, p.lat] as [number, number],
        type: 'turn',
      })),
      { label: `Arrive at ${request.destination.name}`, coord: coords[coords.length - 1], type: 'arrive' },
    ];
    const perStepDist = Math.round((selectedRoute.distanceKm * 1000) / Math.max(1, stepStops.length));
    const perStepDur = Math.round((selectedRoute.durationMin * 60) / Math.max(1, stepStops.length));

    setTab('routes');
    nav.startDirectNavigation(
      {
        id: selectedRoute.id,
        name: selectedRoute.name,
        distanceMeters: Math.round(selectedRoute.distanceKm * 1000),
        durationSeconds: Math.round(selectedRoute.durationMin * 60),
        trafficLevel: 'moderate',
        hasTolls: selectedRoute.tollEstimate > 0,
        tollEstimate: {
          hasTolls: selectedRoute.tollEstimate > 0,
          totalCost: selectedRoute.tollEstimate,
          plazasCount: selectedRoute.tollEstimate > 0 ? Math.max(1, Math.round(selectedRoute.distanceKm / 120)) : 0,
        },
        hasHighways: true,
        majorHighways: selectedRoute.corridorHubs.slice(0, 3),
        citiesAlongRoute: [],
        touristSpots: [],
        restStops: [],
        fuelPlan: {
          vehicleMileageKmPerL: Math.max(5, Math.round(((request.vehicleMpg || 28) * 1.60934) / 3.78541)),
          fuelTankCapacityL: 50,
          currentFuelPercent: 75,
          fuelPricePerL: request.fuelPricePerLiter || 1.3,
          totalFuelRequiredL: 0,
          totalFuelCost: selectedRoute.costBreakdown.fuelOrTransit,
          currentRangeKm: 420,
          needsRefueling: false,
          refuelStops: [],
        },
        overnightSuggestions: [],
        dailyItineraries: [],
        recommendations: [],
        geometry: { type: 'LineString', coordinates: coords },
        steps: stepStops.map((s, idx) => ({
          id: `step-${idx}`,
          instruction: s.label,
          distanceMeters: perStepDist,
          durationSeconds: perStepDur,
          maneuverType: s.type,
          location: s.coord,
        })),
        fuelEstimate: {
          fuelLiters: 0,
          evKwh: 0,
          carbonKg: Math.round(selectedRoute.distanceKm * 0.19),
          costEstimateUsd: selectedRoute.costBreakdown.fuelOrTransit,
        },
      },
      orig,
      dest,
      stops
    );
  }, [selectedRoute, plan, request, nav, setTab]);

  return (
    <UnifiedTripContext.Provider
      value={{
        activeTab,
        setTab,
        request,
        updateRequest,
        prefs,
        updatePrefs,
        weights,
        setWeights,
        plan,
        routes,
        selectedRoute,
        selectedRouteId,
        setSelectedRouteId,
        algorithms,
        isGenerating,
        isRecalculating,
        error,
        clearError,
        clearActivePlan,
        generateRoutes,
        loadPreset,
        togglePoi,
        reorderPoiOrder,
        selectHotelForDay,
        setCustomOvernight,
        addCustomStop,
        notesByStopId,
        updateStopNote,
        weather,
        weatherByStopId,
        isLoadingWeather,
        weatherError,
        fetchWeather,
        stopExpenses,
        legExpenses,
        updateStopExpense,
        updateLegExpense,
        estimateAllLegFuel,
        estimateSingleLegFuel,
        savedTrips,
        dbConnected,
        saveCurrentTrip,
        loadSavedTrip,
        duplicateSavedTrip,
        renameSavedTrip,
        deleteSavedTrip,
        importTripFromJson,
        exportCurrentTripJson,
        buildMarkdownExport,
        focusedStopId,
        setFocusedStopId,
        focusedDayNumber,
        setFocusedDayNumber,
        isMapExpanded,
        setIsMapExpanded,
        sendToLiveNav,
      }}
    >
      {children}
    </UnifiedTripContext.Provider>
  );
};

export const useUnifiedTrip = () => {
  const ctx = useContext(UnifiedTripContext);
  if (!ctx) throw new Error('useUnifiedTrip must be used within UnifiedTripProvider');
  return ctx;
};
