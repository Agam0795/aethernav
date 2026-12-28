import React, { useEffect, useRef } from 'react';
import {
  DayWeatherSummary,
  FlattenedStop,
  StopWeatherForecast,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkTrip,
  WeatherResponse,
} from '../../types/waymark';
import {
  addDaysToIsoDate,
  formatShortDate,
  formatTemp,
  formatWaymarkDistance,
  formatWaymarkDuration,
  formatWind,
} from '../../services/waymarkService';
import { WaymarkWeatherIcon } from './WaymarkWeatherIcon';
import {
  Calendar,
  CloudSun,
  RefreshCw,
  Droplets,
  Wind,
  AlertTriangle,
  Backpack,
  ExternalLink,
  Clock,
  Route,
  MapPin,
  Check,
  Sparkles,
} from 'lucide-react';

interface Props {
  trip: WaymarkTrip;
  flatStops: FlattenedStop[];
  legs: WaymarkLegInfo[];
  prefs: WaymarkPreferences;
  weather: WeatherResponse | null;
  weatherByStopId: Map<string, StopWeatherForecast>;
  isLoadingWeather: boolean;
  weatherError: string | null;
  focusStopId: string | null;
  onClearFocusStop: () => void;
  onUpdatePrefs: (patch: Partial<WaymarkPreferences>) => void;
  onUpdateStartDate: (date: string) => void;
  onFetchWeather: (force?: boolean) => void;
  onUpdateStopNote: (stopId: string, notes: string) => void;
  onViewStopOnMap: (stopId: string) => void;
}

const NOTE_SNIPPETS = ['Viewpoint:', 'Lighting:', 'Parking:', 'Food stop:', 'Trail note:'];

export const WaymarkNotesWeatherView: React.FC<Props> = ({
  trip,
  flatStops,
  legs,
  prefs,
  weather,
  weatherByStopId,
  isLoadingWeather,
  weatherError,
  focusStopId,
  onClearFocusStop,
  onUpdatePrefs,
  onUpdateStartDate,
  onFetchWeather,
  onUpdateStopNote,
  onViewStopOnMap,
}) => {
  const stopCardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (focusStopId && stopCardRefs.current[focusStopId]) {
      stopCardRefs.current[focusStopId]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const timer = setTimeout(onClearFocusStop, 1200);
      return () => clearTimeout(timer);
    }
  }, [focusStopId, onClearFocusStop]);

  const daySummaryByNumber = new Map<number, DayWeatherSummary>(
    (weather?.daySummaries || []).map((ds) => [ds.dayNumber, ds])
  );

  const appendNoteChip = (stopId: string, current: string, chip: string) => {
    const prefix = current.trim().length > 0 && !current.endsWith('\n') ? `${current}\n` : current;
    onUpdateStopNote(stopId, `${prefix}${chip} `);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f7f8fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Top Weather Control Bar */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 tracking-[-0.02em] flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-teal-600" />
              <span>Day-by-Day Scenic Notes &amp; Weather</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Auto-saved stop notes paired with Google Search-grounded Gemini weather advisories
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <label className="flex items-center gap-1.5 px-2.5 h-9 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={trip.startDate}
                onChange={(e) => onUpdateStartDate(e.target.value)}
                className="bg-transparent outline-none text-xs font-semibold"
              />
            </label>

            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200/70">
              {(['F', 'C'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onUpdatePrefs({ tempUnit: unit })}
                  className={`px-2.5 h-8 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                    prefs.tempUnit === unit ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  °{unit}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onFetchWeather(!!weather)}
              disabled={isLoadingWeather || flatStops.length === 0}
              className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
              <span>
                {isLoadingWeather
                  ? 'Checking forecast...'
                  : weather
                  ? 'Refresh Forecast'
                  : 'Fetch Weather Forecast'}
              </span>
            </button>
          </div>
        </div>

        {/* Status / Error / Grounding Sources */}
        {weatherError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 flex items-start gap-2.5 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Weather forecast unavailable</div>
              <div className="text-rose-700 mt-0.5">{weatherError}</div>
            </div>
          </div>
        )}

        {weather && weather.sources.length > 0 && (
          <div className="rounded-xl bg-sky-50/70 border border-sky-200/70 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-sky-900 mr-1">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              <span>
                {weather.basis === 'seasonal' ? 'Seasonal norms grounded via' : 'Live forecast grounded via'} Google Search:
              </span>
            </span>
            {weather.sources.slice(0, 6).map((src, i) => (
              <a
                key={i}
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-800 hover:bg-sky-100 font-semibold transition-colors max-w-[200px]"
              >
                <span className="truncate">{src.title}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
            ))}
          </div>
        )}

        {/* Day Cards */}
        {trip.days.map((day, dIdx) => {
          const date = addDaysToIsoDate(trip.startDate, dIdx);
          const dayLegs = legs.filter((l) => l.dayNumber === day.dayNumber);
          const dayDistM = dayLegs.reduce((s, l) => s + l.distanceMeters, 0);
          const dayDurS = dayLegs.reduce((s, l) => s + l.durationSeconds, 0);
          const dayStopMin = day.stops.reduce((s, st) => s + (st.durationMinutes || 0), 0);
          const daySummary = daySummaryByNumber.get(day.dayNumber);

          return (
            <section
              key={day.id}
              className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden"
            >
              {/* Day Header */}
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/60">
                <div className="flex items-center gap-2.5">
                  <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: day.color }} />
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Day {day.dayNumber} · {formatShortDate(date)}
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-900">{day.title}</h3>
                  </div>
                </div>

                <div className="flex items-center flex-wrap gap-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Route className="w-3.5 h-3.5 text-slate-400" />
                    {formatWaymarkDistance(dayDistM, prefs.distanceUnit)} · {formatWaymarkDuration(dayDurS)} driving
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    {formatWaymarkDuration(dayStopMin * 60)} planned stops
                  </span>
                </div>
              </div>

              {/* Day Weather Overview */}
              {daySummary && (
                <div className="px-4 sm:px-5 py-2.5 bg-sky-50/40 border-b border-sky-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="text-slate-800 font-medium">{daySummary.summary}</p>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-900 text-[11px] font-semibold shrink-0">
                    <AlertTriangle className="w-3 h-3 text-amber-600 shrink-0" />
                    <span>{daySummary.drivingAdvisory}</span>
                  </span>
                </div>
              )}

              {/* Stops in Day */}
              <div className="divide-y divide-slate-100">
                {day.stops.length === 0 && (
                  <div className="p-6 text-center text-xs text-slate-400">
                    No stops added to Day {day.dayNumber} yet. Switch to Itinerary &amp; Map to add stops.
                  </div>
                )}

                {day.stops.map((stop) => {
                  const meta = flatStops.find((f) => f.stop.id === stop.id);
                  const wx = weatherByStopId.get(stop.id);
                  const isFocused = focusStopId === stop.id;

                  return (
                    <div
                      key={stop.id}
                      ref={(el) => {
                        stopCardRefs.current[stop.id] = el;
                      }}
                      className={`p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 transition-colors ${
                        isFocused ? 'bg-teal-50/50' : ''
                      }`}
                    >
                      {/* Notes Editor (left 7 cols) */}
                      <div className="lg:col-span-7 space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span
                              className="w-6 h-6 rounded-full text-white text-[11px] font-extrabold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                              style={{ backgroundColor: day.color }}
                            >
                              {meta?.globalIndex}
                            </span>
                            <div className="min-w-0">
                              <h4 className="text-sm font-bold text-slate-900 truncate">{stop.name}</h4>
                              <p className="text-[11px] text-slate-500">
                                {stop.location} · {stop.durationMinutes}m planned stop
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onViewStopOnMap(stop.id)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 shrink-0 cursor-pointer"
                          >
                            <MapPin className="w-3 h-3" />
                            <span>Map</span>
                          </button>
                        </div>

                        <textarea
                          rows={3}
                          value={stop.notes}
                          onChange={(e) => onUpdateStopNote(stop.id, e.target.value)}
                          placeholder="Add viewpoints, golden-hour lighting, parking tips, food stops, or trail notes..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/60 focus:bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15 p-3 text-xs text-slate-800 leading-relaxed outline-none resize-y transition-all"
                        />

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center flex-wrap gap-1">
                            {NOTE_SNIPPETS.map((chip) => (
                              <button
                                key={chip}
                                type="button"
                                onClick={() => appendNoteChip(stop.id, stop.notes, chip)}
                                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-[10px] font-semibold text-slate-600 transition-colors cursor-pointer"
                              >
                                + {chip.replace(':', '')}
                              </button>
                            ))}
                          </div>
                          {stop.notesUpdatedAt && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-700">
                              <Check className="w-3 h-3" />
                              Saved {stop.notesUpdatedAt}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Weather Card (right 5 cols) */}
                      <div className="lg:col-span-5">
                        {wx ? (
                          <div className="h-full rounded-xl bg-gradient-to-br from-slate-50 to-sky-50/60 border border-slate-200/80 p-3.5 space-y-2.5 flex flex-col justify-between">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center shrink-0">
                                  <WaymarkWeatherIcon icon={wx.icon} className="w-5 h-5" />
                                </div>
                                <div>
                                  <div className="text-sm font-extrabold text-slate-900 tabular-nums leading-tight">
                                    {formatTemp(wx.highF, prefs.tempUnit)}{' '}
                                    <span className="text-slate-400 font-semibold text-xs">
                                      / {formatTemp(wx.lowF, prefs.tempUnit)}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-600 mt-0.5">
                                    {wx.condition}
                                  </div>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                              <span className="inline-flex items-center gap-1">
                                <Droplets className="w-3.5 h-3.5 text-sky-500" />
                                {Math.round(wx.precipChance)}% rain
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Wind className="w-3.5 h-3.5 text-teal-600" />
                                {formatWind(wx.windMph, prefs.distanceUnit)}
                              </span>
                            </div>

                            <div className="space-y-1.5 pt-1 border-t border-slate-200/70 text-[11px]">
                              <div className="flex items-start gap-1.5 text-slate-700">
                                <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                <span>{wx.advisory}</span>
                              </div>
                              <div className="flex items-start gap-1.5 text-slate-600">
                                <Backpack className="w-3.5 h-3.5 text-teal-600 shrink-0 mt-0.5" />
                                <span>{wx.packingTip}</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="h-full min-h-[120px] rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4 flex flex-col items-center justify-center text-center gap-1.5">
                            <CloudSun className="w-5 h-5 text-slate-300" />
                            <span className="text-[11px] font-semibold text-slate-500">
                              No forecast loaded yet
                            </span>
                            <button
                              type="button"
                              onClick={() => onFetchWeather(false)}
                              disabled={isLoadingWeather}
                              className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
                            >
                              Fetch grounded weather →
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
};

