import {
  CurrencyCode,
  DistanceUnit,
  FlattenedStop,
  TempUnit,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkTrip,
  WeatherResponse,
} from '../types/waymark';
import { calculateDistanceKm } from './routingService';

const ROUTE_CACHE_STORAGE_KEY = 'waymark_session_routes_v1';
const WEATHER_CACHE_STORAGE_KEY = 'waymark_session_weather_v1';

const routeMemoryCache = new Map<string, WaymarkLegInfo>();
const weatherMemoryCache = new Map<string, WeatherResponse>();

function hydrateSessionCaches() {
  try {
    const r = sessionStorage.getItem(ROUTE_CACHE_STORAGE_KEY);
    if (r) {
      const obj = JSON.parse(r) as Record<string, WaymarkLegInfo>;
      Object.entries(obj).forEach(([k, v]) => routeMemoryCache.set(k, v));
    }
    const w = sessionStorage.getItem(WEATHER_CACHE_STORAGE_KEY);
    if (w) {
      const obj = JSON.parse(w) as Record<string, WeatherResponse>;
      Object.entries(obj).forEach(([k, v]) => weatherMemoryCache.set(k, v));
    }
  } catch {
    // Ignore storage quota or parse errors
  }
}

function persistRouteCache() {
  try {
    const obj: Record<string, WaymarkLegInfo> = {};
    routeMemoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    sessionStorage.setItem(ROUTE_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

function persistWeatherCache() {
  try {
    const obj: Record<string, WeatherResponse> = {};
    weatherMemoryCache.forEach((v, k) => {
      obj[k] = v;
    });
    sessionStorage.setItem(WEATHER_CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore quota errors
  }
}

hydrateSessionCaches();

export function addDaysToIsoDate(isoDate: string, offsetDays: number): string {
  const base = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(base.getTime())) return isoDate;
  base.setDate(base.getDate() + offsetDays);
  return base.toISOString().slice(0, 10);
}

export function formatShortDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function flattenTripStops(trip: WaymarkTrip): FlattenedStop[] {
  const result: FlattenedStop[] = [];
  let globalIdx = 1;
  trip.days.forEach((day, dIdx) => {
    const date = addDaysToIsoDate(trip.startDate, dIdx);
    day.stops.forEach((stop, sIdx) => {
      result.push({
        stop,
        dayId: day.id,
        dayNumber: day.dayNumber,
        dayTitle: day.title,
        dayColor: day.color,
        date,
        globalIndex: globalIdx++,
        indexInDay: sIdx,
      });
    });
  });
  return result;
}

export function buildLegCacheKey(
  fromCoords: [number, number],
  toCoords: [number, number],
  avoidTolls: boolean,
  avoidHighways: boolean
): string {
  return `${fromCoords[0].toFixed(4)},${fromCoords[1].toFixed(4)}|${toCoords[0].toFixed(4)},${toCoords[1].toFixed(4)}|t${avoidTolls ? 1 : 0}|h${avoidHighways ? 1 : 0}`;
}

export async function fetchWaymarkLegs(
  trip: WaymarkTrip,
  prefs: Pick<WaymarkPreferences, 'avoidTolls' | 'avoidHighways'>
): Promise<WaymarkLegInfo[]> {
  const flat = flattenTripStops(trip);
  if (flat.length < 2) return [];

  const legs: WaymarkLegInfo[] = [];
  const excludes: string[] = [];
  if (prefs.avoidTolls) excludes.push('toll');
  if (prefs.avoidHighways) excludes.push('motorway');
  const excludeQuery = excludes.length > 0 ? `&exclude=${excludes.join(',')}` : '';

  for (let i = 0; i < flat.length - 1; i++) {
    const from = flat[i];
    const to = flat[i + 1];
    const legKey = `${from.stop.id}->${to.stop.id}`;
    const cacheKey = buildLegCacheKey(
      from.stop.coordinates,
      to.stop.coordinates,
      prefs.avoidTolls,
      prefs.avoidHighways
    );

    // Assign each leg to the destination stop's day when moving across days (or origin's day when same day)
    const dayColor = from.dayId === to.dayId ? from.dayColor : to.dayColor;
    const dayNumber = from.dayId === to.dayId ? from.dayNumber : to.dayNumber;

    const cached = routeMemoryCache.get(cacheKey);
    if (cached) {
      legs.push({
        ...cached,
        key: legKey,
        fromStopId: from.stop.id,
        toStopId: to.stop.id,
        fromStopName: from.stop.name,
        toStopName: to.stop.name,
        dayNumber,
        dayColor,
      });
      continue;
    }

    try {
      const coordsStr = `${from.stop.coordinates[0]},${from.stop.coordinates[1]};${to.stop.coordinates[0]},${to.stop.coordinates[1]}`;
      const res = await fetch(`/api/route?coords=${coordsStr}&mode=driving&alternatives=false${excludeQuery}`);
      if (res.ok) {
        const data = await res.json();
        const route = data?.routes?.[0];
        if (route?.geometry?.coordinates?.length >= 2) {
          const legInfo: WaymarkLegInfo = {
            key: legKey,
            fromStopId: from.stop.id,
            toStopId: to.stop.id,
            fromStopName: from.stop.name,
            toStopName: to.stop.name,
            dayNumber,
            dayColor,
            distanceMeters: route.distance || 0,
            durationSeconds: route.duration || 0,
            coordinates: route.geometry.coordinates,
            source: 'osrm',
            excludeApplied: !!data.excludeApplied,
          };
          routeMemoryCache.set(cacheKey, legInfo);
          persistRouteCache();
          legs.push(legInfo);
          continue;
        }
      }
    } catch {
      // Fallback to straight-line estimate below
    }

    // Honest straight-line road estimate fallback
    const straightKm = calculateDistanceKm(from.stop.coordinates, to.stop.coordinates);
    const roadKm = straightKm * 1.24;
    const avgKmh = prefs.avoidHighways ? 58 : 76;
    const estLeg: WaymarkLegInfo = {
      key: legKey,
      fromStopId: from.stop.id,
      toStopId: to.stop.id,
      fromStopName: from.stop.name,
      toStopName: to.stop.name,
      dayNumber,
      dayColor,
      distanceMeters: roadKm * 1000,
      durationSeconds: (roadKm / avgKmh) * 3600,
      coordinates: [from.stop.coordinates, to.stop.coordinates],
      source: 'estimated',
      excludeApplied: false,
    };
    legs.push(estLeg);
  }

  return legs;
}

export function buildWeatherCacheKey(trip: WaymarkTrip): string {
  const flat = flattenTripStops(trip);
  const sig = flat.map((f) => `${f.stop.id}:${f.date}:${f.stop.coordinates[0].toFixed(2)},${f.stop.coordinates[1].toFixed(2)}`).join(';');
  return `${trip.id}|${trip.startDate}|${sig}`;
}

export function getCachedWeather(trip: WaymarkTrip): WeatherResponse | null {
  return weatherMemoryCache.get(buildWeatherCacheKey(trip)) || null;
}

export async function fetchTripWeather(
  trip: WaymarkTrip,
  forceRefresh = false
): Promise<WeatherResponse> {
  const cacheKey = buildWeatherCacheKey(trip);
  if (!forceRefresh) {
    const cached = weatherMemoryCache.get(cacheKey);
    if (cached) return cached;
  }

  const flat = flattenTripStops(trip);
  const payload = {
    tripName: trip.name,
    startDate: trip.startDate,
    stops: flat.map((f) => ({
      id: f.stop.id,
      name: f.stop.name,
      location: f.stop.location,
      dayNumber: f.dayNumber,
      date: f.date,
      lat: f.stop.coordinates[1],
      lng: f.stop.coordinates[0],
    })),
  };

  const res = await fetch('/api/weather', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const data = (await res.json()) as WeatherResponse;
  if (!res.ok || !data.forecasts?.length) {
    throw new Error(data?.error || 'Could not retrieve weather forecast.');
  }

  weatherMemoryCache.set(cacheKey, data);
  persistWeatherCache();
  return data;
}

export function formatWaymarkDistance(meters: number, unit: DistanceUnit): string {
  if (unit === 'mi') {
    const mi = meters / 1609.344;
    return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi).toLocaleString()} mi`;
  }
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km).toLocaleString()} km`;
}

export function formatWaymarkDuration(seconds: number): string {
  const mins = Math.max(0, Math.round(seconds / 60));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

export function formatTemp(tempF: number, unit: TempUnit): string {
  if (unit === 'C') {
    return `${Math.round(((tempF - 32) * 5) / 9)}°C`;
  }
  return `${Math.round(tempF)}°F`;
}

export function formatWind(windMph: number, distanceUnit: DistanceUnit): string {
  if (distanceUnit === 'km') {
    return `${Math.round(windMph * 1.60934)} km/h`;
  }
  return `${Math.round(windMph)} mph`;
}

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
};

export function formatCurrency(amount: number, currency: CurrencyCode): string {
  return `${CURRENCY_SYMBOLS[currency]}${amount.toLocaleString(undefined, {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function estimateLegFuelCost(distanceMeters: number, mpg: number, fuelPricePerGallon: number): number {
  const miles = distanceMeters / 1609.344;
  const safeMpg = Math.max(1, mpg || 25);
  const gallons = miles / safeMpg;
  return Math.round(gallons * Math.max(0, fuelPricePerGallon || 0) * 100) / 100;
}

export function exportTripToMarkdown(
  trip: WaymarkTrip,
  legs: WaymarkLegInfo[],
  prefs: WaymarkPreferences,
  weather?: WeatherResponse | null
): string {
  const legByKey = new Map(legs.map((l) => [l.key, l]));
  const flat = flattenTripStops(trip);
  const totalDistM = legs.reduce((s, l) => s + l.distanceMeters, 0);
  const totalDurS = legs.reduce((s, l) => s + l.durationSeconds, 0);

  const totalFuel =
    flat.reduce((s, f) => s + f.stop.expenses.fuel, 0) +
    Object.values(trip.legExpenses).reduce((s, e) => s + (e.fuel || 0) + (e.tolls || 0), 0);
  const totalLodging = flat.reduce((s, f) => s + f.stop.expenses.lodging, 0);
  const totalFood = flat.reduce((s, f) => s + f.stop.expenses.food, 0);
  const totalActivities = flat.reduce((s, f) => s + f.stop.expenses.activities, 0);
  const totalSpend = totalFuel + totalLodging + totalFood + totalActivities;

  const lines: string[] = [
    `# ${trip.name}`,
    trip.subtitle ? `*${trip.subtitle}*` : '',
    '',
    `- **Start Date:** ${trip.startDate}`,
    `- **Stops:** ${flat.length} across ${trip.days.length} day(s)`,
    `- **Total Distance:** ${formatWaymarkDistance(totalDistM, prefs.distanceUnit)}`,
    `- **Total Drive Time:** ${formatWaymarkDuration(totalDurS)}`,
    `- **Budget:** ${formatCurrency(totalSpend, trip.currency)} spent / ${formatCurrency(trip.budget, trip.currency)} planned`,
    '',
  ];

  let prevStopId: string | null = null;
  trip.days.forEach((day, dIdx) => {
    const date = addDaysToIsoDate(trip.startDate, dIdx);
    lines.push(`## Day ${day.dayNumber}: ${day.title} (${date})`);
    const ds = weather?.daySummaries.find((w) => w.dayNumber === day.dayNumber);
    if (ds) {
      lines.push(`> Weather: ${ds.summary} — ${ds.drivingAdvisory}`);
    }
    lines.push('');

    day.stops.forEach((stop) => {
      if (prevStopId) {
        const leg = legByKey.get(`${prevStopId}->${stop.id}`);
        if (leg) {
          lines.push(`  - *Drive:* ${formatWaymarkDistance(leg.distanceMeters, prefs.distanceUnit)} · ${formatWaymarkDuration(leg.durationSeconds)}`);
        }
      }
      const wf = weather?.forecasts.find((w) => w.stopId === stop.id);
      const wxSuffix = wf ? ` · ${wf.condition} (${formatTemp(wf.highF, prefs.tempUnit)}/${formatTemp(wf.lowF, prefs.tempUnit)})` : '';
      lines.push(`- **${stop.name}** (${stop.location}) — ${stop.durationMinutes}m stop${wxSuffix}`);
      if (stop.notes.trim()) {
        lines.push(`  - Notes: ${stop.notes.trim()}`);
      }
      prevStopId = stop.id;
    });
    lines.push('');
  });

  lines.push('---');
  lines.push(`*Exported from Waymark inside AetherNav*`);
  return lines.filter((l) => l !== undefined).join('\n');
}

export function parseImportedTrip(rawJson: string): WaymarkTrip {
  const parsed = JSON.parse(rawJson);
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.days)) {
    throw new Error('Invalid trip JSON: missing days array.');
  }
  const id = `imported-${Date.now()}`;
  return {
    id,
    name: String(parsed.name || 'Imported Road Trip'),
    subtitle: String(parsed.subtitle || ''),
    startDate: typeof parsed.startDate === 'string' ? parsed.startDate : new Date().toISOString().slice(0, 10),
    budget: Number(parsed.budget) || 1000,
    currency: (['USD', 'EUR', 'GBP', 'CAD'].includes(parsed.currency) ? parsed.currency : 'USD') as CurrencyCode,
    mpg: Number(parsed.mpg) || 26,
    fuelPrice: Number(parsed.fuelPrice) || 4,
    legExpenses: parsed.legExpenses && typeof parsed.legExpenses === 'object' ? parsed.legExpenses : {},
    updatedAt: new Date().toISOString(),
    days: parsed.days.map((d: any, di: number) => ({
      id: d.id || `imp-day-${di}-${Date.now()}`,
      dayNumber: di + 1,
      title: String(d.title || `Day ${di + 1}`),
      color: typeof d.color === 'string' ? d.color : '#0d9488',
      stops: Array.isArray(d.stops)
        ? d.stops.map((s: any, si: number) => ({
            id: s.id || `imp-stop-${di}-${si}-${Date.now()}`,
            name: String(s.name || 'Stop'),
            location: String(s.location || ''),
            coordinates: Array.isArray(s.coordinates) && s.coordinates.length === 2
              ? [Number(s.coordinates[0]), Number(s.coordinates[1])]
              : [-122.4194, 37.7749],
            durationMinutes: Number(s.durationMinutes) || 45,
            notes: String(s.notes || ''),
            expenses: {
              fuel: Number(s.expenses?.fuel) || 0,
              lodging: Number(s.expenses?.lodging) || 0,
              food: Number(s.expenses?.food) || 0,
              activities: Number(s.expenses?.activities) || 0,
            },
          }))
        : [],
    })),
  };
}

