import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ExpenseBreakdown,
  LegExpenseEntry,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkStop,
  WaymarkTrip,
  WeatherResponse,
} from '../../types/waymark';
import {
  createStarterTrips,
  DAY_PALETTE,
  DEFAULT_WAYMARK_PREFERENCES,
} from '../../data/waymarkStarters';
import {
  estimateLegFuelCost,
  fetchTripWeather,
  fetchWaymarkLegs,
  getCachedWeather,
  parseImportedTrip,
} from '../../services/waymarkService';

const TRIPS_STORAGE_KEY = 'waymark_trips_v1';
const ACTIVE_TRIP_KEY = 'waymark_active_trip_id_v1';
const PREFS_STORAGE_KEY = 'waymark_preferences_v1';

function renumberDays(days: WaymarkTrip['days']): WaymarkTrip['days'] {
  return days.map((d, idx) => ({ ...d, dayNumber: idx + 1 }));
}

export function useWaymarkStore() {
  const [trips, setTrips] = useState<WaymarkTrip[]>(() => {
    try {
      const saved = localStorage.getItem(TRIPS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore parse error
    }
    return createStarterTrips();
  });

  const [activeTripId, setActiveTripId] = useState<string>(() => {
    try {
      return localStorage.getItem(ACTIVE_TRIP_KEY) || '';
    } catch {
      return '';
    }
  });

  const [prefs, setPrefs] = useState<WaymarkPreferences>(() => {
    try {
      const saved = localStorage.getItem(PREFS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_WAYMARK_PREFERENCES, ...JSON.parse(saved) };
    } catch {
      // Ignore
    }
    return DEFAULT_WAYMARK_PREFERENCES;
  });

  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [legs, setLegs] = useState<WaymarkLegInfo[]>([]);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(false);
  const [selectedLegKey, setSelectedLegKey] = useState<string | null>(null);
  const [selectedStopId, setSelectedStopId] = useState<string | null>(null);

  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);

  const activeTrip = useMemo(() => {
    return trips.find((t) => t.id === activeTripId) || trips[0];
  }, [trips, activeTripId]);

  // Persist trips to localStorage + debounce sync active trip to MongoDB Atlas
  useEffect(() => {
    try {
      localStorage.setItem(TRIPS_STORAGE_KEY, JSON.stringify(trips));
      setLastSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch {
      // Ignore
    }
  }, [trips]);

  // Hydrate Waymark trips from MongoDB Atlas on mount
  useEffect(() => {
    fetch('/api/waymark/trips')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (Array.isArray(d?.trips) && d.trips.length > 0) {
          setTrips((prev) => {
            const seen = new Set(d.trips.map((t: WaymarkTrip) => t.id));
            return [...d.trips, ...prev.filter((t) => !seen.has(t.id))];
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeTrip?.id) return;
    const timer = setTimeout(() => {
      fetch(`/api/waymark/trips/${encodeURIComponent(activeTrip.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activeTrip),
      }).catch(() => {});
    }, 900);
    return () => clearTimeout(timer);
  }, [activeTrip]);

  // Persist activeTripId
  useEffect(() => {
    if (activeTrip?.id) {
      try {
        localStorage.setItem(ACTIVE_TRIP_KEY, activeTrip.id);
      } catch {
        // Ignore
      }
    }
  }, [activeTrip?.id]);

  // Persist preferences
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore
    }
  }, [prefs]);

  // Load cached weather immediately when active trip/date/stops change
  useEffect(() => {
    if (!activeTrip) return;
    setWeather(getCachedWeather(activeTrip));
    setWeatherError(null);
  }, [activeTrip?.id, activeTrip?.startDate, activeTrip?.days]);

  // Compute signature for leg routing (ignore notes/expense edits!)
  const routeSignature = useMemo(() => {
    if (!activeTrip) return '';
    return activeTrip.days
      .map(
        (d) =>
          `${d.id}:${d.color}:${d.stops
            .map((s) => `${s.id}@${s.coordinates[0].toFixed(4)},${s.coordinates[1].toFixed(4)}`)
            .join(',')}`
      )
      .join('|');
  }, [activeTrip?.days]);

  useEffect(() => {
    if (!activeTrip) return;
    let cancelled = false;
    setIsLoadingRoutes(true);
    fetchWaymarkLegs(activeTrip, {
      avoidTolls: prefs.avoidTolls,
      avoidHighways: prefs.avoidHighways,
    })
      .then((res) => {
        if (!cancelled) setLegs(res);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRoutes(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTrip?.id, routeSignature, prefs.avoidTolls, prefs.avoidHighways]);

  const updateActiveTrip = useCallback(
    (updater: (trip: WaymarkTrip) => WaymarkTrip) => {
      setTrips((prev) =>
        prev.map((t) => {
          if (t.id !== activeTrip?.id) return t;
          return { ...updater(t), updatedAt: new Date().toISOString() };
        })
      );
    },
    [activeTrip?.id]
  );

  const updatePrefs = useCallback((patch: Partial<WaymarkPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const createNewTrip = useCallback((name = 'Untitled Road Trip') => {
    const start = new Date();
    start.setDate(start.getDate() + 7);
    const id = `trip-${Date.now()}`;
    const newTrip: WaymarkTrip = {
      id,
      name,
      subtitle: 'Custom multi-stop scenic route',
      startDate: start.toISOString().slice(0, 10),
      budget: 1000,
      currency: 'USD',
      mpg: 28,
      fuelPrice: 4.1,
      legExpenses: {},
      updatedAt: new Date().toISOString(),
      days: [
        {
          id: `day-${Date.now()}-1`,
          dayNumber: 1,
          title: 'Day 1',
          color: DAY_PALETTE[0],
          stops: [],
        },
      ],
    };
    setTrips((prev) => [newTrip, ...prev]);
    setActiveTripId(id);
    setSelectedLegKey(null);
    setSelectedStopId(null);
  }, []);

  const deleteTrip = useCallback(
    (tripId: string) => {
      fetch(`/api/waymark/trips/${encodeURIComponent(tripId)}`, { method: 'DELETE' }).catch(() => {});
      setTrips((prev) => {
        const next = prev.filter((t) => t.id !== tripId);
        if (next.length === 0) return createStarterTrips();
        if (activeTripId === tripId) setActiveTripId(next[0].id);
        return next;
      });
    },
    [activeTripId]
  );

  const addDay = useCallback(() => {
    updateActiveTrip((t) => ({
      ...t,
      days: renumberDays([
        ...t.days,
        {
          id: `day-${Date.now()}`,
          dayNumber: t.days.length + 1,
          title: `Day ${t.days.length + 1}`,
          color: DAY_PALETTE[t.days.length % DAY_PALETTE.length],
          stops: [],
        },
      ]),
    }));
  }, [updateActiveTrip]);

  const updateDayTitle = useCallback(
    (dayId: string, title: string) => {
      updateActiveTrip((t) => ({
        ...t,
        days: t.days.map((d) => (d.id === dayId ? { ...d, title } : d)),
      }));
    },
    [updateActiveTrip]
  );

  const removeDay = useCallback(
    (dayId: string) => {
      updateActiveTrip((t) => {
        if (t.days.length <= 1) return t;
        return {
          ...t,
          days: renumberDays(t.days.filter((d) => d.id !== dayId)),
        };
      });
    },
    [updateActiveTrip]
  );

  const addStop = useCallback(
    (dayId: string, stop: Omit<WaymarkStop, 'id' | 'expenses' | 'notes'> & { notes?: string; expenses?: ExpenseBreakdown }) => {
      const id = `stop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      updateActiveTrip((t) => ({
        ...t,
        days: t.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                stops: [
                  ...d.stops,
                  {
                    id,
                    name: stop.name,
                    location: stop.location,
                    coordinates: stop.coordinates,
                    durationMinutes: stop.durationMinutes || 45,
                    notes: stop.notes || '',
                    expenses: stop.expenses || { fuel: 0, lodging: 0, food: 0, activities: 0 },
                  },
                ],
              }
            : d
        ),
      }));
      setSelectedStopId(id);
    },
    [updateActiveTrip]
  );

  const removeStop = useCallback(
    (stopId: string) => {
      updateActiveTrip((t) => ({
        ...t,
        days: t.days.map((d) => ({
          ...d,
          stops: d.stops.filter((s) => s.id !== stopId),
        })),
      }));
      if (selectedStopId === stopId) setSelectedStopId(null);
    },
    [updateActiveTrip, selectedStopId]
  );

  const updateStop = useCallback(
    (stopId: string, patch: Partial<WaymarkStop>) => {
      updateActiveTrip((t) => ({
        ...t,
        days: t.days.map((d) => ({
          ...d,
          stops: d.stops.map((s) => (s.id === stopId ? { ...s, ...patch } : s)),
        })),
      }));
    },
    [updateActiveTrip]
  );

  const updateStopNote = useCallback(
    (stopId: string, notes: string) => {
      const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      updateStop(stopId, { notes, notesUpdatedAt: stamp });
    },
    [updateStop]
  );

  const updateStopExpense = useCallback(
    (stopId: string, field: keyof ExpenseBreakdown, value: number) => {
      updateActiveTrip((t) => ({
        ...t,
        days: t.days.map((d) => ({
          ...d,
          stops: d.stops.map((s) =>
            s.id === stopId
              ? { ...s, expenses: { ...s.expenses, [field]: Math.max(0, Number.isFinite(value) ? value : 0) } }
              : s
          ),
        })),
      }));
    },
    [updateActiveTrip]
  );

  const updateLegExpense = useCallback(
    (legKey: string, patch: Partial<LegExpenseEntry>) => {
      updateActiveTrip((t) => {
        const existing = t.legExpenses[legKey] || { fuel: 0, tolls: 0 };
        return {
          ...t,
          legExpenses: {
            ...t.legExpenses,
            [legKey]: {
              ...existing,
              ...patch,
              fuel: Math.max(0, patch.fuel !== undefined ? patch.fuel : existing.fuel),
              tolls: Math.max(0, patch.tolls !== undefined ? patch.tolls : existing.tolls),
            },
          },
        };
      });
    },
    [updateActiveTrip]
  );

  const estimateLegFuel = useCallback(
    (leg: WaymarkLegInfo) => {
      if (!activeTrip) return;
      const cost = estimateLegFuelCost(leg.distanceMeters, activeTrip.mpg, activeTrip.fuelPrice);
      updateLegExpense(leg.key, { fuel: cost });
    },
    [activeTrip, updateLegExpense]
  );

  const estimateAllLegsFuel = useCallback(() => {
    if (!activeTrip) return;
    updateActiveTrip((t) => {
      const nextLegExp = { ...t.legExpenses };
      legs.forEach((leg) => {
        const existing = nextLegExp[leg.key] || { fuel: 0, tolls: 0 };
        nextLegExp[leg.key] = {
          ...existing,
          fuel: estimateLegFuelCost(leg.distanceMeters, t.mpg, t.fuelPrice),
        };
      });
      return { ...t, legExpenses: nextLegExp };
    });
  }, [activeTrip, legs, updateActiveTrip]);

  // Drag-and-drop & quick move helper across same or different days
  const moveStop = useCallback(
    (stopId: string, targetDayId: string, targetIndex: number) => {
      updateActiveTrip((t) => {
        let movedStop: WaymarkStop | null = null;
        const stripped = t.days.map((d) => {
          const found = d.stops.find((s) => s.id === stopId);
          if (found) movedStop = found;
          return { ...d, stops: d.stops.filter((s) => s.id !== stopId) };
        });
        if (!movedStop) return t;
        const inserted = stripped.map((d) => {
          if (d.id !== targetDayId) return d;
          const copy = [...d.stops];
          const safeIdx = Math.max(0, Math.min(copy.length, targetIndex));
          copy.splice(safeIdx, 0, movedStop!);
          return { ...d, stops: copy };
        });
        return { ...t, days: inserted };
      });
    },
    [updateActiveTrip]
  );

  const moveStopStep = useCallback(
    (dayId: string, stopId: string, direction: 'up' | 'down') => {
      if (!activeTrip) return;
      const dIdx = activeTrip.days.findIndex((d) => d.id === dayId);
      if (dIdx === -1) return;
      const day = activeTrip.days[dIdx];
      const sIdx = day.stops.findIndex((s) => s.id === stopId);
      if (sIdx === -1) return;

      if (direction === 'up') {
        if (sIdx > 0) {
          moveStop(stopId, dayId, sIdx - 1);
        } else if (dIdx > 0) {
          const prevDay = activeTrip.days[dIdx - 1];
          moveStop(stopId, prevDay.id, prevDay.stops.length);
        }
      } else {
        if (sIdx < day.stops.length - 1) {
          moveStop(stopId, dayId, sIdx + 1);
        } else if (dIdx < activeTrip.days.length - 1) {
          const nextDay = activeTrip.days[dIdx + 1];
          moveStop(stopId, nextDay.id, 0);
        }
      }
    },
    [activeTrip, moveStop]
  );

  const loadWeather = useCallback(
    async (forceRefresh = false) => {
      if (!activeTrip) return;
      setIsLoadingWeather(true);
      setWeatherError(null);
      try {
        const res = await fetchTripWeather(activeTrip, forceRefresh);
        setWeather(res);
      } catch (err: any) {
        setWeatherError(err?.message || 'Failed to fetch weather forecast.');
      } finally {
        setIsLoadingWeather(false);
      }
    },
    [activeTrip]
  );

  const importTripFromJson = useCallback((rawJson: string) => {
    const trip = parseImportedTrip(rawJson);
    setTrips((prev) => [trip, ...prev]);
    setActiveTripId(trip.id);
    setSelectedLegKey(null);
    setSelectedStopId(null);
  }, []);

  return {
    trips,
    activeTrip,
    setActiveTripId,
    prefs,
    updatePrefs,
    lastSavedAt,
    legs,
    isLoadingRoutes,
    selectedLegKey,
    setSelectedLegKey,
    selectedStopId,
    setSelectedStopId,
    weather,
    isLoadingWeather,
    weatherError,
    loadWeather,
    updateActiveTrip,
    createNewTrip,
    deleteTrip,
    addDay,
    updateDayTitle,
    removeDay,
    addStop,
    removeStop,
    updateStop,
    updateStopNote,
    updateStopExpense,
    updateLegExpense,
    estimateLegFuel,
    estimateAllLegsFuel,
    moveStop,
    moveStopStep,
    importTripFromJson,
  };
}

