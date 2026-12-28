export type WaymarkView = 'itinerary' | 'notes-weather' | 'budget';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD';
export type DistanceUnit = 'mi' | 'km';
export type TempUnit = 'F' | 'C';

export type WeatherIconType =
  | 'sun'
  | 'partly-cloudy'
  | 'cloud'
  | 'rain'
  | 'storm'
  | 'fog'
  | 'snow'
  | 'wind';

export interface ExpenseBreakdown {
  fuel: number;
  lodging: number;
  food: number;
  activities: number;
}

export interface WaymarkStop {
  id: string;
  name: string;
  location: string;
  coordinates: [number, number]; // [lng, lat]
  durationMinutes: number;
  notes: string;
  notesUpdatedAt?: string;
  expenses: ExpenseBreakdown;
}

export interface WaymarkDay {
  id: string;
  dayNumber: number;
  title: string;
  color: string;
  stops: WaymarkStop[];
}

export interface LegExpenseEntry {
  fuel: number;
  tolls: number;
  note?: string;
}

export interface WaymarkTrip {
  id: string;
  name: string;
  subtitle: string;
  startDate: string; // YYYY-MM-DD
  budget: number;
  currency: CurrencyCode;
  mpg: number;
  fuelPrice: number; // price per gallon (or equivalent fuel unit when km mode is toggled, stored per gallon for consistency)
  days: WaymarkDay[];
  legExpenses: Record<string, LegExpenseEntry>; // key: `${fromStopId}->${toStopId}`
  updatedAt: string;
}

export interface WaymarkPreferences {
  distanceUnit: DistanceUnit;
  tempUnit: TempUnit;
  avoidTolls: boolean;
  avoidHighways: boolean;
  mapStyle: 'streets' | 'voyager' | 'terrain' | 'navigation-dark';
}

export interface WaymarkLegInfo {
  key: string; // `${fromStopId}->${toStopId}`
  fromStopId: string;
  toStopId: string;
  fromStopName: string;
  toStopName: string;
  dayNumber: number;
  dayColor: string;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: [number, number][]; // GeoJSON LineString coords [lng, lat]
  source: 'osrm' | 'estimated';
  excludeApplied?: boolean;
}

export interface StopWeatherForecast {
  stopId: string;
  dayNumber: number;
  date: string;
  condition: string;
  icon: WeatherIconType;
  highF: number;
  lowF: number;
  precipChance: number;
  windMph: number;
  advisory: string;
  packingTip: string;
}

export interface DayWeatherSummary {
  dayNumber: number;
  date: string;
  summary: string;
  drivingAdvisory: string;
}

export interface GroundingSource {
  title: string;
  url: string;
}

export interface WeatherResponse {
  forecasts: StopWeatherForecast[];
  daySummaries: DayWeatherSummary[];
  sources: GroundingSource[];
  basis: 'forecast' | 'seasonal';
  grounded: boolean;
  fetchedAt: string;
  error?: string;
}

export interface FlattenedStop {
  stop: WaymarkStop;
  dayId: string;
  dayNumber: number;
  dayTitle: string;
  dayColor: string;
  date: string;
  globalIndex: number; // 1-based marker number
  indexInDay: number;
}

