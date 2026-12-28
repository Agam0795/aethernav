import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlgorithmSpec,
  JourneyRequest,
  PlannerResponse,
  RoutePlanOption,
  RouteWeightConfig,
  SavedPlannerTrip,
} from '../../types/planner';

const SAVED_TRIPS_KEY = 'aethernav_ai_planner_saved_v1';
const LAST_PLAN_KEY = 'aethernav_ai_planner_last_v1';

export const DEFAULT_PLANNER_WEIGHTS: RouteWeightConfig = {
  time: 22,
  distance: 12,
  attractions: 22,
  scenic: 18,
  cost: 16,
  fatigue: 10,
};

function upcomingDate(daysAhead = 4): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

export const INITIAL_JOURNEY_REQUEST: JourneyRequest = {
  origin: { name: 'New Delhi', address: 'New Delhi, India', lat: 28.6139, lng: 77.209 },
  destination: { name: 'Jaipur', address: 'Jaipur, Rajasthan, India', lat: 26.9124, lng: 75.7873 },
  startDate: upcomingDate(4),
  startTime: '07:30',
  availableDays: 2,
  travelMode: 'car',
  travelers: 2,
  totalBudget: 18000,
  currency: 'INR',
  accommodationTier: 'moderate',
  preferredAttractions: ['monument', 'viewpoint', 'food', 'market'],
  maxDailyDrivingHours: 6,
  preferredDepartureTime: '07:30',
  preferredArrivalTime: '19:30',
  maxDetourKm: 30,
  vehicleMpg: 32,
  fuelPricePerLiter: 102,
  weights: DEFAULT_PLANNER_WEIGHTS,
};

export const JOURNEY_PRESETS: Array<{ label: string; tag: string; req: Partial<JourneyRequest> }> = [
  {
    label: 'Delhi → Jaipur',
    tag: '2 Days · Heritage',
    req: {
      origin: { name: 'New Delhi', lat: 28.6139, lng: 77.209 },
      destination: { name: 'Jaipur', lat: 26.9124, lng: 75.7873 },
      availableDays: 2,
      currency: 'INR',
      totalBudget: 18000,
      fuelPricePerLiter: 102,
      preferredAttractions: ['monument', 'viewpoint', 'market', 'food'],
    },
  },
  {
    label: 'Mumbai → Goa',
    tag: '3 Days · Coastal',
    req: {
      origin: { name: 'Mumbai', lat: 19.076, lng: 72.8777 },
      destination: { name: 'Panaji, Goa', lat: 15.4909, lng: 73.8278 },
      availableDays: 3,
      currency: 'INR',
      totalBudget: 32000,
      fuelPricePerLiter: 104,
      preferredAttractions: ['nature', 'viewpoint', 'waterfall_lake', 'food'],
    },
  },
  {
    label: 'San Francisco → Los Angeles',
    tag: '3 Days · Scenic',
    req: {
      origin: { name: 'San Francisco', lat: 37.7749, lng: -122.4194 },
      destination: { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
      availableDays: 3,
      currency: 'USD',
      totalBudget: 1200,
      fuelPricePerLiter: 1.32,
      preferredAttractions: ['viewpoint', 'nature', 'waterfall_lake', 'attraction'],
    },
  },
];

function reScoreRoutesClient(routes: RoutePlanOption[], weights: RouteWeightConfig): RoutePlanOption[] {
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

export function formatMoney(amount: number, currency: JourneyRequest['currency']): string {
  const sym = currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
  return `${sym}${Math.round(amount).toLocaleString()}`;
}

export function formatMin(min: number): string {
  const rounded = Math.max(0, Math.round(min));
  if (rounded < 60) return `${rounded}m`;
  const h = Math.floor(rounded / 60);
  const m = rounded % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function usePlannerStore() {
  const [request, setRequest] = useState<JourneyRequest>(() => {
    try {
      const saved = localStorage.getItem(LAST_PLAN_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PlannerResponse;
        if (parsed?.request) return parsed.request;
      }
    } catch {
      // ignore
    }
    return INITIAL_JOURNEY_REQUEST;
  });

  const [plan, setPlan] = useState<PlannerResponse | null>(() => {
    try {
      const saved = localStorage.getItem(LAST_PLAN_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return null;
  });

  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [weights, setWeights] = useState<RouteWeightConfig>(DEFAULT_PLANNER_WEIGHTS);
  const [algorithms, setAlgorithms] = useState<AlgorithmSpec[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [savedTrips, setSavedTrips] = useState<SavedPlannerTrip[]>(() => {
    try {
      const saved = localStorage.getItem(SAVED_TRIPS_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  useEffect(() => {
    fetch('/api/planner/algorithms')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.algorithms)) setAlgorithms(d.algorithms);
      })
      .catch(() => {});

    // Hydrate saved trips from MongoDB Atlas when connected
    fetch('/api/planner/trips')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.trips) && d.trips.length > 0) {
          setSavedTrips((prev) => {
            const seen = new Set(d.trips.map((t: SavedPlannerTrip) => t.id));
            return [...d.trips, ...prev.filter((t) => !seen.has(t.id))];
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(savedTrips));
    } catch {
      // ignore
    }
  }, [savedTrips]);

  useEffect(() => {
    if (plan) {
      try {
        localStorage.setItem(LAST_PLAN_KEY, JSON.stringify(plan));
      } catch {
        // ignore
      }
      if (!selectedRouteId || !plan.routes.some((r) => r.id === selectedRouteId)) {
        setSelectedRouteId(plan.recommendedRouteId || plan.routes[0]?.id || '');
      }
    }
  }, [plan, selectedRouteId]);

  const scoredRoutes = useMemo(() => {
    if (!plan) return [];
    return reScoreRoutesClient(plan.routes, weights);
  }, [plan, weights]);

  const selectedRoute = useMemo(() => {
    if (scoredRoutes.length === 0) return null;
    return scoredRoutes.find((r) => r.id === selectedRouteId) || scoredRoutes[0];
  }, [scoredRoutes, selectedRouteId]);

  const updateRequest = useCallback((patch: Partial<JourneyRequest>) => {
    setRequest((prev) => ({ ...prev, ...patch }));
  }, []);

  const generatePlan = useCallback(async (overrideReq?: JourneyRequest) => {
    const reqToSend = { ...(overrideReq || request), weights };
    setIsGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/planner/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reqToSend),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not generate multi-route plan.');
      }
      setPlan(data as PlannerResponse);
      setSelectedRouteId(data.recommendedRouteId || data.routes?.[0]?.id || '');
      if (Array.isArray(data.algorithms)) setAlgorithms(data.algorithms);
      return data as PlannerResponse;
    } catch (err: any) {
      setError(err?.message || 'Planner failed.');
      return null;
    } finally {
      setIsGenerating(false);
    }
  }, [request, weights]);

  const recalculateRoute = useCallback(
    async (
      route: RoutePlanOption,
      selectedPoiIds: string[],
      extra?: {
        customOvernightCity?: { dayNumber: number; city: string; lat: number; lng: number };
        selectedHotelByDay?: Record<number, string>;
      }
    ) => {
      if (!plan) return;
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
            ? {
                ...prev,
                routes: prev.routes.map((r) => (r.id === route.id ? data.route : r)),
              }
            : prev
        );
      } catch (err: any) {
        setError(err?.message || 'Failed to recalculate itinerary.');
      } finally {
        setIsRecalculating(false);
      }
    },
    [plan, request, weights]
  );

  const togglePoi = useCallback(
    (poiId: string) => {
      if (!selectedRoute) return;
      const currentIds = new Set(selectedRoute.selectedAttractions.map((p) => p.id));
      if (currentIds.has(poiId)) currentIds.delete(poiId);
      else currentIds.add(poiId);
      recalculateRoute(selectedRoute, Array.from(currentIds));
    },
    [selectedRoute, recalculateRoute]
  );

  const selectHotelForDay = useCallback(
    (dayNumber: number, hotelId: string) => {
      if (!selectedRoute) return;
      const hotelMap: Record<number, string> = {};
      selectedRoute.days.forEach((d) => {
        if (d.selectedHotelId) hotelMap[d.dayNumber] = d.selectedHotelId;
      });
      hotelMap[dayNumber] = hotelId;
      recalculateRoute(
        selectedRoute,
        selectedRoute.selectedAttractions.map((p) => p.id),
        { selectedHotelByDay: hotelMap }
      );
    },
    [selectedRoute, recalculateRoute]
  );

  const setCustomOvernight = useCallback(
    (dayNumber: number, city: string, lat: number, lng: number) => {
      if (!selectedRoute) return;
      recalculateRoute(
        selectedRoute,
        selectedRoute.selectedAttractions.map((p) => p.id),
        { customOvernightCity: { dayNumber, city, lat, lng } }
      );
    },
    [selectedRoute, recalculateRoute]
  );

  const saveCurrentTrip = useCallback(
    (label?: string) => {
      if (!plan) return;
      const trip: SavedPlannerTrip = {
        id: `saved-${Date.now()}`,
        label: label || `${plan.request.origin.name} → ${plan.request.destination.name}`,
        savedAt: new Date().toISOString(),
        plan,
        selectedRouteId: selectedRoute?.id || plan.recommendedRouteId,
      };
      setSavedTrips((prev) => [trip, ...prev]);
      fetch('/api/planner/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trip),
      }).catch(() => {});
    },
    [plan, selectedRoute]
  );

  const deleteSavedTrip = useCallback((id: string) => {
    setSavedTrips((prev) => prev.filter((t) => t.id !== id));
    fetch(`/api/planner/trips/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
  }, []);

  const loadSavedTrip = useCallback((trip: SavedPlannerTrip) => {
    setRequest(trip.plan.request);
    setPlan(trip.plan);
    setSelectedRouteId(trip.selectedRouteId);
  }, []);

  const duplicateSavedTrip = useCallback((trip: SavedPlannerTrip) => {
    const copy = { ...trip, id: `saved-${Date.now()}`, label: `${trip.label} (Copy)`, savedAt: new Date().toISOString() };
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

  return {
    request,
    updateRequest,
    plan,
    scoredRoutes,
    selectedRoute,
    selectedRouteId,
    setSelectedRouteId,
    weights,
    setWeights,
    algorithms,
    isGenerating,
    isRecalculating,
    error,
    generatePlan,
    togglePoi,
    selectHotelForDay,
    setCustomOvernight,
    savedTrips,
    saveCurrentTrip,
    deleteSavedTrip,
    loadSavedTrip,
    duplicateSavedTrip,
    renameSavedTrip,
  };
}
