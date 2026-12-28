import React, { useState, useEffect, useRef } from 'react';
import {
  FlattenedStop,
  StopWeatherForecast,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkTrip,
} from '../../types/waymark';
import {
  addDaysToIsoDate,
  formatShortDate,
  formatTemp,
  formatWaymarkDistance,
  formatWaymarkDuration,
} from '../../services/waymarkService';
import { WaymarkMap } from './WaymarkMap';
import { WaymarkWeatherIcon } from './WaymarkWeatherIcon';
import {
  Search,
  Plus,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Trash2,
  Clock,
  Route,
  Calendar,
  MapPin,
} from 'lucide-react';

interface GeocodeSuggestion {
  place_id: string | number;
  name: string;
  display_name: string;
  lat: string;
  lon: string;
  city?: string;
  state?: string;
  country?: string;
}

interface Props {
  trip: WaymarkTrip;
  flatStops: FlattenedStop[];
  legs: WaymarkLegInfo[];
  prefs: WaymarkPreferences;
  selectedLegKey: string | null;
  selectedStopId: string | null;
  weatherByStopId: Map<string, StopWeatherForecast>;
  isLoadingRoutes: boolean;
  onSelectLeg: (legKey: string | null) => void;
  onSelectStop: (stopId: string | null) => void;
  onUpdatePrefs: (patch: Partial<WaymarkPreferences>) => void;
  onUpdateStartDate: (date: string) => void;
  onAddDay: () => void;
  onUpdateDayTitle: (dayId: string, title: string) => void;
  onRemoveDay: (dayId: string) => void;
  onAddStop: (dayId: string, stop: { name: string; location: string; coordinates: [number, number]; durationMinutes: number }) => void;
  onRemoveStop: (stopId: string) => void;
  onUpdateStopDuration: (stopId: string, minutes: number) => void;
  onMoveStop: (stopId: string, targetDayId: string, targetIndex: number) => void;
  onMoveStopStep: (dayId: string, stopId: string, direction: 'up' | 'down') => void;
  onOpenNotesForStop: (stopId: string) => void;
  onNavigateInAetherNav: () => void;
}

export const WaymarkItineraryView: React.FC<Props> = ({
  trip,
  flatStops,
  legs,
  prefs,
  selectedLegKey,
  selectedStopId,
  weatherByStopId,
  isLoadingRoutes,
  onSelectLeg,
  onSelectStop,
  onUpdatePrefs,
  onUpdateStartDate,
  onAddDay,
  onUpdateDayTitle,
  onRemoveDay,
  onAddStop,
  onRemoveStop,
  onUpdateStopDuration,
  onMoveStop,
  onMoveStopStep,
  onOpenNotesForStop,
  onNavigateInAetherNav,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<GeocodeSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [targetDayId, setTargetDayId] = useState<string>(trip.days[0]?.id || '');
  const [dragStopId, setDragStopId] = useState<string | null>(null);
  const [dragOverTarget, setDragOverTarget] = useState<{ dayId: string; index: number } | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!trip.days.some((d) => d.id === targetDayId)) {
      setTargetDayId(trip.days[0]?.id || '');
    }
  }, [trip.days, targetDayId]);

  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(searchQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(Array.isArray(data) ? data.slice(0, 7) : []);
        }
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const legByKey = new Map(legs.map((l) => [l.key, l]));
  const totalDistanceM = legs.reduce((acc, l) => acc + l.distanceMeters, 0);
  const totalDurationS = legs.reduce((acc, l) => acc + l.durationSeconds, 0);

  const handlePickPlace = (s: GeocodeSuggestion) => {
    const lat = parseFloat(s.lat);
    const lon = parseFloat(s.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return;
    const locParts = [s.city, s.state, s.country].filter(Boolean);
    onAddStop(targetDayId || trip.days[0].id, {
      name: s.name || s.display_name.split(',')[0],
      location: locParts.length > 0 ? locParts.join(', ') : s.display_name,
      coordinates: [lon, lat],
      durationMinutes: 60,
    });
    setSearchQuery('');
    setResults([]);
    setSearchOpen(false);
  };

  let prevStopId: string | null = null;

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden bg-[#f7f8fa]">
      {/* Left Itinerary Rail */}
      <div className="w-full lg:w-[440px] xl:w-[470px] flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white shrink-0 h-[52%] lg:h-full">
        {/* Compact Controls & Trip KPIs */}
        <div className="p-3.5 border-b border-slate-100 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="date"
                value={trip.startDate}
                onChange={(e) => onUpdateStartDate(e.target.value)}
                className="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-slate-800 text-[11px] font-semibold outline-none focus:border-teal-500"
              />
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onUpdatePrefs({ avoidTolls: !prefs.avoidTolls })}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                  prefs.avoidTolls
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                No tolls
              </button>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ avoidHighways: !prefs.avoidHighways })}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                  prefs.avoidHighways
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                No highways
              </button>
              <div className="flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200/70">
                {(['mi', 'km'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdatePrefs({ distanceUnit: u })}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer ${
                      prefs.distanceUnit === u ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-3 gap-2">
            <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Distance</div>
              <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatWaymarkDistance(totalDistanceM, prefs.distanceUnit)}
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Drive time</div>
              <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {formatWaymarkDuration(totalDurationS)}
              </div>
            </div>
            <div className="px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Stops</div>
              <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                {flatStops.length} <span className="text-[11px] font-medium text-slate-400">/ {trip.days.length}d</span>
              </div>
            </div>
          </div>

          {/* Live Place Search Bar */}
          <div ref={searchRef} className="relative flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Search a stop to add..."
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 placeholder:text-slate-400 outline-none focus:bg-white focus:border-teal-500 focus:ring-2 focus:ring-teal-500/15"
              />
            </div>
            <select
              value={targetDayId}
              onChange={(e) => setTargetDayId(e.target.value)}
              className="h-9 px-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-700 outline-none focus:border-teal-500 cursor-pointer"
              title="Day to add new stop to"
            >
              {trip.days.map((d) => (
                <option key={d.id} value={d.id}>
                  Day {d.dayNumber}
                </option>
              ))}
            </select>

            {searchOpen && (searchQuery.trim().length >= 2 || isSearching) && (
              <div className="absolute top-full left-0 right-0 mt-1.5 rounded-xl bg-white border border-slate-200 shadow-xl z-40 overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-50">
                {isSearching && (
                  <div className="px-3 py-2.5 text-[11px] text-slate-500">Searching places...</div>
                )}
                {!isSearching && results.length === 0 && (
                  <div className="px-3 py-3 text-[11px] text-slate-400 text-center">No matching places found.</div>
                )}
                {results.map((r) => (
                  <button
                    key={String(r.place_id)}
                    type="button"
                    onClick={() => handlePickPlace(r)}
                    className="w-full px-3 py-2 text-left hover:bg-teal-50/70 transition-colors flex items-start gap-2 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-teal-600 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{r.name}</div>
                      <div className="text-[10px] text-slate-500 truncate">{r.display_name}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Day-by-Day Stop List (Drag & Drop + Reorder Buttons) */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
          {trip.days.map((day, dIdx) => {
            const date = addDaysToIsoDate(trip.startDate, dIdx);
            const dayStopsMeta = flatStops.filter((f) => f.dayId === day.id);
            const dayLegs = legs.filter((l) => l.dayNumber === day.dayNumber);
            const dayDistM = dayLegs.reduce((s, l) => s + l.distanceMeters, 0);
            const dayDurS = dayLegs.reduce((s, l) => s + l.durationSeconds, 0);

            return (
              <div
                key={day.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverTarget({ dayId: day.id, index: day.stops.length });
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragStopId) {
                    const idx =
                      dragOverTarget?.dayId === day.id ? dragOverTarget.index : day.stops.length;
                    onMoveStop(dragStopId, day.id, idx);
                  }
                  setDragStopId(null);
                  setDragOverTarget(null);
                }}
                className="rounded-2xl border border-slate-200/80 bg-[#fafbfc] overflow-hidden"
              >
                {/* Day Header */}
                <div className="px-3 py-2.5 bg-white border-b border-slate-100 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: day.color }}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0">
                          Day {day.dayNumber}
                        </span>
                        <span className="text-[10px] text-slate-400">· {formatShortDate(date)}</span>
                      </div>
                      <input
                        type="text"
                        value={day.title}
                        onChange={(e) => onUpdateDayTitle(day.id, e.target.value)}
                        className="w-full text-xs font-bold text-slate-900 bg-transparent outline-none focus:bg-slate-50 rounded px-0.5 -mx-0.5"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {dayDistM > 0 && (
                      <span className="text-[10px] font-semibold text-slate-500 tabular-nums hidden sm:inline">
                        {formatWaymarkDistance(dayDistM, prefs.distanceUnit)} · {formatWaymarkDuration(dayDurS)}
                      </span>
                    )}
                    {trip.days.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveDay(day.id)}
                        className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title="Remove day"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Stops */}
                <div className="p-2 space-y-1">
                  {day.stops.length === 0 && (
                    <div
                      className={`py-5 text-center text-[11px] font-medium rounded-xl border border-dashed transition-colors ${
                        dragOverTarget?.dayId === day.id
                          ? 'border-teal-500 bg-teal-50/50 text-teal-700'
                          : 'border-slate-200 text-slate-400'
                      }`}
                    >
                      Search above or drag a stop into Day {day.dayNumber}
                    </div>
                  )}

                  {day.stops.map((stop, sIdx) => {
                    const meta = dayStopsMeta.find((m) => m.stop.id === stop.id);
                    const legKey = prevStopId ? `${prevStopId}->${stop.id}` : null;
                    const leg = legKey ? legByKey.get(legKey) : null;
                    const wx = weatherByStopId.get(stop.id);
                    const isSelected = selectedStopId === stop.id;
                    const isLegSelected = leg && selectedLegKey === leg.key;
                    const isDropHere =
                      dragOverTarget?.dayId === day.id && dragOverTarget.index === sIdx;

                    prevStopId = stop.id;

                    return (
                      <React.Fragment key={stop.id}>
                        {/* Clickable Leg Connector */}
                        {leg && (
                          <button
                            type="button"
                            onClick={() => onSelectLeg(isLegSelected ? null : leg.key)}
                            className={`w-full flex items-center justify-between px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-all cursor-pointer ${
                              isLegSelected
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-500 hover:bg-slate-200/60'
                            }`}
                          >
                            <span className="flex items-center gap-1.5">
                              <Route className="w-3 h-3" style={{ color: isLegSelected ? '#5eead4' : leg.dayColor }} />
                              <span className="tabular-nums">
                                {formatWaymarkDistance(leg.distanceMeters, prefs.distanceUnit)} · {formatWaymarkDuration(leg.durationSeconds)} drive
                              </span>
                            </span>
                            {leg.source === 'estimated' && (
                              <span className="text-[9px] text-amber-600">est.</span>
                            )}
                          </button>
                        )}

                        {/* Stop Row */}
                        <div
                          draggable
                          onDragStart={() => setDragStopId(stop.id)}
                          onDragEnd={() => {
                            setDragStopId(null);
                            setDragOverTarget(null);
                          }}
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setDragOverTarget({ dayId: day.id, index: sIdx });
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (dragStopId && dragStopId !== stop.id) {
                              onMoveStop(dragStopId, day.id, sIdx);
                            }
                            setDragStopId(null);
                            setDragOverTarget(null);
                          }}
                          onClick={() => {
                            onSelectLeg(null);
                            onSelectStop(stop.id);
                          }}
                          className={`group rounded-xl p-2 bg-white border transition-all cursor-pointer flex items-start gap-2 ${
                            isDropHere ? 'border-teal-500 ring-2 ring-teal-500/20' : ''
                          } ${
                            isSelected
                              ? 'border-slate-900 shadow-sm'
                              : 'border-slate-200/70 hover:border-slate-300'
                          } ${dragStopId === stop.id ? 'opacity-45' : ''}`}
                        >
                          <div className="flex items-center gap-1 pt-0.5 shrink-0">
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 cursor-grab" />
                            <span
                              className="w-5 h-5 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums"
                              style={{ backgroundColor: day.color }}
                            >
                              {meta?.globalIndex || sIdx + 1}
                            </span>
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-slate-900 truncate">
                                {stop.name}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{stop.location}</div>

                            <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
                              <label
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-600"
                              >
                                <Clock className="w-2.5 h-2.5 text-slate-400" />
                                <input
                                  type="number"
                                  min={5}
                                  max={1440}
                                  step={15}
                                  value={stop.durationMinutes}
                                  onChange={(e) =>
                                    onUpdateStopDuration(stop.id, Math.max(5, Number(e.target.value) || 30))
                                  }
                                  className="w-9 bg-transparent outline-none tabular-nums text-slate-800 font-bold"
                                />
                                <span>m</span>
                              </label>

                              {wx && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenNotesForStop(stop.id);
                                  }}
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-50 border border-sky-100 text-[10px] font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer tabular-nums"
                                  title={wx.condition}
                                >
                                  <WaymarkWeatherIcon icon={wx.icon} className="w-3 h-3" />
                                  <span>{formatTemp(wx.highF, prefs.tempUnit)}/{formatTemp(wx.lowF, prefs.tempUnit)}</span>
                                </button>
                              )}

                              {stop.notes.trim() && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenNotesForStop(stop.id);
                                  }}
                                  className="text-[10px] font-semibold text-teal-700 hover:underline cursor-pointer"
                                >
                                  Notes
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Quick Reorder & Delete */}
                          <div
                            className="flex flex-col items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center">
                              <button
                                type="button"
                                onClick={() => onMoveStopStep(day.id, stop.id, 'up')}
                                className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                                title="Move up"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onMoveStopStep(day.id, stop.id, 'down')}
                                className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800 cursor-pointer"
                                title="Move down"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => onRemoveStop(stop.id)}
                              className="p-0.5 rounded hover:bg-rose-50 text-slate-300 hover:text-rose-600 cursor-pointer"
                              title="Remove stop"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <button
            type="button"
            onClick={onAddDay}
            className="w-full h-9 rounded-xl border border-dashed border-slate-300 hover:border-teal-500 hover:bg-teal-50/40 text-xs font-bold text-slate-600 hover:text-teal-700 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Day {trip.days.length + 1}</span>
          </button>
        </div>
      </div>

      {/* Right Interactive MapLibre Map */}
      <div className="flex-1 min-h-0 h-[48%] lg:h-full">
        <WaymarkMap
          trip={trip}
          flatStops={flatStops}
          legs={legs}
          prefs={prefs}
          selectedLegKey={selectedLegKey}
          selectedStopId={selectedStopId}
          weatherByStopId={weatherByStopId}
          isLoadingRoutes={isLoadingRoutes}
          onSelectLeg={onSelectLeg}
          onSelectStop={onSelectStop}
          onUpdateMapStyle={(style) => onUpdatePrefs({ mapStyle: style })}
          onOpenNotesForStop={onOpenNotesForStop}
          onNavigateInAetherNav={onNavigateInAetherNav}
        />
      </div>
    </div>
  );
};

