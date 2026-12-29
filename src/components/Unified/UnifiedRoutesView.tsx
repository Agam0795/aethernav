import React, { useState, useEffect, useRef } from 'react';
import {
  formatDist,
  formatDur,
  formatMoney,
  formatTemp,
  STARTER_PRESETS,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { useNavigation } from '../../context/NavigationContext';
import { AttractionCategory, LatLngPoint, TravelMode } from '../../types/planner';
import { WaymarkWeatherIcon } from '../Waymark/WaymarkWeatherIcon';
import {
  ArrowDownUp,
  ArrowUp,
  ArrowDown,
  Bike,
  Bus,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  GripVertical,
  MapPin,
  Plus,
  RotateCcw,
  Route,
  Search,
  SlidersHorizontal,
  Sparkles,
  Train,
  Trash2,
} from 'lucide-react';

interface GeoHit {
  place_id: string | number;
  name: string;
  display_name: string;
  lat: string;
  lon: string;
}

const INTERESTS: { id: AttractionCategory; label: string }[] = [
  { id: 'monument', label: 'Monuments' },
  { id: 'viewpoint', label: 'Viewpoints' },
  { id: 'nature', label: 'Nature' },
  { id: 'waterfall_lake', label: 'Lakes & Falls' },
  { id: 'temple', label: 'Temples' },
  { id: 'food', label: 'Food' },
  { id: 'market', label: 'Markets' },
  { id: 'museum', label: 'Museums' },
];

const GeoInput: React.FC<{
  label: string;
  value: LatLngPoint;
  placeholder: string;
  onSelect: (pt: LatLngPoint) => void;
}> = ({ label, value, placeholder, onSelect }) => {
  const [text, setText] = useState(value.name);
  const [hits, setHits] = useState<GeoHit[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setText(value.name); }, [value.name]);

  useEffect(() => {
    if (!open || text.trim().length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(text.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setHits(Array.isArray(data) ? data.slice(0, 6) : []);
        }
      } catch {
        setHits([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [text, open]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={wrapRef} className="relative">
      <label className="block py-2.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
          {label}
        </span>
        <input
          type="text"
          value={text}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            if (!e.target.value.trim()) onSelect({ name: '', lat: 0, lng: 0 });
          }}
          placeholder={placeholder}
          className="w-full text-[14px] font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium bg-transparent outline-none mt-0.5 truncate"
        />
      </label>

      {open && hits.length > 0 && (
        <div className="absolute left-[-40px] right-[-40px] top-full mt-1 rounded-xl bg-white border border-slate-200 shadow-2xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-50">
          {hits.map((h) => (
            <button
              key={String(h.place_id)}
              type="button"
              onClick={() => {
                onSelect({
                  name: h.name || h.display_name.split(',')[0],
                  address: h.display_name,
                  lat: Number(h.lat),
                  lng: Number(h.lon),
                });
                setText(h.name || h.display_name.split(',')[0]);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-start gap-2 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">{h.name}</div>
                <div className="text-[10px] text-slate-500 truncate">{h.display_name}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const UnifiedRoutesView: React.FC = () => {
  const {
    request,
    updateRequest,
    prefs,
    updatePrefs,
    plan,
    routes,
    selectedRoute,
    setSelectedRouteId,
    isGenerating,
    error,
    clearError,
    clearActivePlan,
    generateRoutes,
    loadPreset,
    togglePoi,
    reorderPoiOrder,
    addCustomStop,
    weatherByStopId,
    setFocusedStopId,
    setTab,
  } = useUnifiedTrip();

  const { teleportTo: navTeleport } = useNavigation();

  const [moreOpen, setMoreOpen] = useState(false);
  const [stopQuery, setStopQuery] = useState('');
  const [stopHits, setStopHits] = useState<GeoHit[]>([]);
  const [dragPoiId, setDragPoiId] = useState<string | null>(null);

  useEffect(() => {
    if (stopQuery.trim().length < 2) {
      setStopHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(stopQuery.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setStopHits(Array.isArray(data) ? data.slice(0, 5) : []);
        }
      } catch {
        setStopHits([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [stopQuery]);

  const handleSwap = () => {
    updateRequest({ origin: request.destination, destination: request.origin });
  };

  const toggleInterest = (cat: AttractionCategory) => {
    const has = request.preferredAttractions.includes(cat);
    updateRequest({
      preferredAttractions: has
        ? request.preferredAttractions.filter((c) => c !== cat)
        : [...request.preferredAttractions, cat],
    });
  };

  const movePoi = (idx: number, dir: 'up' | 'down') => {
    if (!selectedRoute) return;
    const ids = selectedRoute.selectedAttractions.map((p) => p.id);
    const target = dir === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    reorderPoiOrder(ids);
  };

  const handleDropPoi = (targetIdx: number) => {
    if (!selectedRoute || !dragPoiId) return;
    const ids = selectedRoute.selectedAttractions.map((p) => p.id);
    const fromIdx = ids.indexOf(dragPoiId);
    if (fromIdx === -1 || fromIdx === targetIdx) {
      setDragPoiId(null);
      return;
    }
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(targetIdx, 0, moved);
    setDragPoiId(null);
    reorderPoiOrder(ids);
  };

  const modes: { id: TravelMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'car', label: 'Car', icon: Car },
    { id: 'bike', label: 'Bike', icon: Bike },
    { id: 'bus', label: 'Bus', icon: Bus },
    { id: 'train', label: 'Train', icon: Train },
  ];

  return (
    <aside className="w-full lg:w-[400px] xl:w-[425px] flex flex-col min-h-0 border-b lg:border-b-0 lg:border-r border-slate-200 bg-white overflow-y-auto shrink-0 max-h-[48%] lg:max-h-none lg:h-full z-20">
        {/* Form Block */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generateRoutes();
          }}
          className="p-5 border-b border-slate-100 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h1 className="text-[20px] font-extrabold tracking-[-0.025em] text-slate-900">
              Plan your trip
            </h1>
            {plan && (
              <button
                type="button"
                onClick={clearActivePlan}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-800 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>

          {/* Connected From / To Box */}
          <div className="relative rounded-2xl border border-slate-200/90 bg-white px-10 shadow-xs focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 transition-all">
            <span className="absolute left-4 top-[26%] w-3 h-3 rounded-full border-[3px] border-blue-600 bg-white" />
            <span className="absolute left-[21px] top-[38%] bottom-[38%] border-l-2 border-dotted border-slate-300" />
            <MapPin className="w-4 h-4 text-rose-500 fill-rose-500 absolute left-[14px] bottom-[22%]" />

            <div className="divide-y divide-slate-100">
              <GeoInput
                label="From"
                value={request.origin}
                placeholder="Starting city or place..."
                onSelect={(origin) => {
                  updateRequest({ origin });
                  if (origin.lat || origin.lng) {
                    navTeleport([origin.lng, origin.lat], 11);
                  }
                  clearError();
                }}
              />
              <GeoInput
                label="To"
                value={request.destination}
                placeholder="Destination city or place..."
                onSelect={(destination) => {
                  updateRequest({ destination });
                  if (destination.lat || destination.lng) {
                    navTeleport([destination.lng, destination.lat], 11);
                  }
                  clearError();
                }}
              />
            </div>

            <button
              type="button"
              onClick={handleSwap}
              title="Swap origin & destination"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 shadow-xs flex items-center justify-center text-slate-500 hover:text-blue-600 cursor-pointer transition-colors"
            >
              <ArrowDownUp className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Mode + Unit Row */}
          <div className="flex items-center gap-2">
            <div className="flex-1 grid grid-cols-4 gap-0.5 p-1 bg-slate-100 rounded-xl">
              {modes.map((m) => {
                const Icon = m.icon;
                const active = request.travelMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateRequest({ travelMode: m.id })}
                    className={`h-8 rounded-lg flex items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition-all ${
                      active ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center bg-slate-100 p-1 rounded-xl shrink-0">
              {(['km', 'mi'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => updatePrefs({ distanceUnit: u })}
                  className={`px-2 h-8 rounded-lg text-[11px] font-bold cursor-pointer ${
                    prefs.distanceUnit === u ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>

          {/* Compact Start Date / Days / Max Drive */}
          <div className="grid grid-cols-3 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Date</span>
              <input
                type="date"
                value={request.startDate}
                onChange={(e) => updateRequest({ startDate: e.target.value })}
                className="w-full h-9 px-2 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-semibold outline-none focus:border-blue-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Days</span>
              <input
                type="number"
                min={1}
                max={14}
                value={request.availableDays}
                onChange={(e) => updateRequest({ availableDays: Math.max(1, Math.min(14, Number(e.target.value) || 1)) })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-blue-500"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Drive hrs/d</span>
              <input
                type="number"
                min={2}
                max={12}
                value={request.maxDailyDrivingHours}
                onChange={(e) => updateRequest({ maxDailyDrivingHours: Math.max(2, Math.min(12, Number(e.target.value) || 6)) })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-blue-500"
              />
            </label>
          </div>

          {/* Expandable Preferences */}
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            className="w-full flex items-center justify-between text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
              Interests, budget &amp; route options
            </span>
            {moreOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {moreOpen && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 block">Start time</span>
                  <input type="time" value={request.startTime} onChange={(e) => updateRequest({ startTime: e.target.value, preferredDepartureTime: e.target.value })} className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold" />
                </label>
                <label className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 block">Travelers</span>
                  <input type="number" min={1} max={20} value={request.travelers} onChange={(e) => updateRequest({ travelers: Math.max(1, Number(e.target.value) || 1) })} className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 block">Budget</span>
                  <input type="number" min={50} step={50} value={request.totalBudget} onChange={(e) => updateRequest({ totalBudget: Math.max(50, Number(e.target.value) || 50) })} className="w-full h-8 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 block">Currency</span>
                  <select value={request.currency} onChange={(e) => updateRequest({ currency: e.target.value as any })} className="w-full h-8 px-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold">
                    <option value="INR">INR</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="GBP">GBP</option>
                    <option value="CAD">CAD</option>
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INTERESTS.map((i) => {
                  const active = request.preferredAttractions.includes(i.id);
                  return (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => toggleInterest(i.id)}
                      className={`px-2 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                        active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {i.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold text-[13px] shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            {isGenerating ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Optimizing routes &amp; stops...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Find optimized routes</span>
              </>
            )}
          </button>
        </form>

        {/* Bottom Half: Starters when empty, OR Route Options + Drag-and-Drop Stops */}
        <div className="p-5 space-y-5">
          {!plan ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Starter Road Trips
                </h2>
                <span className="text-[10px] font-semibold text-slate-400">1-click plan</span>
              </div>
              {STARTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => loadPreset(preset)}
                  className="w-full p-3 rounded-xl border border-slate-200/80 hover:border-blue-400 hover:bg-blue-50/40 text-left transition-all cursor-pointer flex items-center justify-between gap-3 group disabled:opacity-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: preset.color }} />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 group-hover:text-blue-700 truncate">
                        {preset.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{preset.subtitle}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0 tabular-nums">
                    {preset.badge}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <>
              {/* Route Alternatives */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Route className="w-3.5 h-3.5 text-blue-600" />
                    <span>Route options ({routes.length})</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('compare')}
                    className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Compare &amp; weights →
                  </button>
                </div>

                {routes.map((r) => {
                  const chosen = selectedRoute?.id === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRouteId(r.id)}
                      className={`w-full text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                        chosen ? 'bg-blue-50/40 shadow-xs' : 'bg-white border-slate-200/80 hover:border-slate-300'
                      }`}
                      style={chosen ? { borderColor: r.color } : undefined}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-extrabold text-sm text-slate-900">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: chosen ? r.color : '#fff', border: `2px solid ${r.color}` }}
                          />
                          <span>{formatDur(r.durationMin)}</span>
                          <span className="text-xs font-bold text-slate-500">{r.name.replace(' Route', '')}</span>
                          {r.isParetoOptimal && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                              Pareto
                            </span>
                          )}
                        </span>
                        <span className="text-xs font-bold text-slate-600 tabular-nums">
                          {formatDist(r.distanceKm, prefs.distanceUnit)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between tabular-nums">
                        <span className="truncate">{r.selectedAttractions.length} stops · Scenic {r.scenicScore.toFixed(1)}/10</span>
                        <span className="font-bold text-slate-800 ml-2 shrink-0">
                          {formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Waymark-style Drag & Drop Stops Editor */}
              {selectedRoute && (
                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Stops in route ({selectedRoute.selectedAttractions.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('explore')}
                      className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                    >
                      + Browse POIs
                    </button>
                  </div>

                  {/* Quick custom stop search */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={stopQuery}
                      onChange={(e) => setStopQuery(e.target.value)}
                      placeholder="Add a custom stop anywhere..."
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs outline-none focus:bg-white focus:border-blue-500"
                    />
                    {stopHits.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 rounded-xl bg-white border border-slate-200 shadow-xl z-40 max-h-48 overflow-y-auto divide-y divide-slate-50">
                        {stopHits.map((h) => (
                          <button
                            key={String(h.place_id)}
                            type="button"
                            onClick={() => {
                              addCustomStop({
                                name: h.name || h.display_name.split(',')[0],
                                address: h.display_name,
                                lat: Number(h.lat),
                                lng: Number(h.lon),
                              });
                              setStopQuery('');
                              setStopHits([]);
                            }}
                            className="w-full px-3 py-2 text-left hover:bg-blue-50 flex items-center gap-2 text-xs cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                            <span className="truncate font-semibold text-slate-800">{h.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {selectedRoute.selectedAttractions.length === 0 ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-200 text-center text-[11px] text-slate-400">
                      No stops added yet. Search above or open Explore to add attractions.
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {selectedRoute.selectedAttractions.map((p, idx) => {
                        const wx = weatherByStopId.get(p.id);
                        return (
                          <div
                            key={p.id}
                            draggable
                            onDragStart={() => setDragPoiId(p.id)}
                            onDragEnd={() => setDragPoiId(null)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => handleDropPoi(idx)}
                            onClick={() => setFocusedStopId(p.id)}
                            className="group p-2 rounded-xl border border-slate-200/80 hover:border-blue-300 bg-white flex items-center gap-2 cursor-pointer"
                          >
                            <GripVertical className="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 cursor-grab shrink-0" />
                            <span className="w-5 h-5 rounded-full bg-violet-600 text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                              {idx + 1}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold text-slate-900 truncate">{p.name}</div>
                              <div className="flex items-center gap-2 text-[10px] text-slate-500 tabular-nums">
                                <span className="inline-flex items-center gap-0.5">
                                  <Clock className="w-2.5 h-2.5" />
                                  {p.visitDurationMin}m
                                </span>
                                {wx && (
                                  <span className="inline-flex items-center gap-0.5 text-sky-700 font-semibold">
                                    <WaymarkWeatherIcon icon={wx.icon} className="w-3 h-3" />
                                    {formatTemp(wx.highF, prefs.tempUnit)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center shrink-0" onClick={(e) => e.stopPropagation()}>
                              <button type="button" onClick={() => movePoi(idx, 'up')} disabled={idx === 0} className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-25 cursor-pointer">
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => movePoi(idx, 'down')} disabled={idx === selectedRoute.selectedAttractions.length - 1} className="p-0.5 text-slate-400 hover:text-slate-800 disabled:opacity-25 cursor-pointer">
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button type="button" onClick={() => togglePoi(p.id)} className="p-0.5 text-slate-300 hover:text-rose-600 cursor-pointer">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </aside>
  );
};
