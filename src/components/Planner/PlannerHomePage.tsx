import React, { useState, useEffect, useRef } from 'react';
import {
  AccommodationTier,
  AlgorithmSpec,
  AttractionCategory,
  JourneyRequest,
  LatLngPoint,
  TravelMode,
} from '../../types/planner';
import { JOURNEY_PRESETS } from './usePlannerStore';
import {
  Car,
  Bike,
  Bus,
  Train,
  MapPin,
  Sparkles,
  ArrowRight,
  Cpu,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface GeocodeHit {
  place_id: string | number;
  name: string;
  display_name: string;
  lat: string;
  lon: string;
}

const ATTRACTION_CHIPS: { id: AttractionCategory; label: string }[] = [
  { id: 'monument', label: 'Monuments' },
  { id: 'attraction', label: 'Attractions' },
  { id: 'nature', label: 'Nature' },
  { id: 'waterfall_lake', label: 'Waterfalls & Lakes' },
  { id: 'viewpoint', label: 'Viewpoints' },
  { id: 'temple', label: 'Temples' },
  { id: 'food', label: 'Local Food' },
  { id: 'market', label: 'Markets' },
  { id: 'museum', label: 'Museums' },
];

const LocationInput: React.FC<{
  label: string;
  value: LatLngPoint;
  dotColor: string;
  onSelect: (pt: LatLngPoint) => void;
}> = ({ label, value, dotColor, onSelect }) => {
  const [query, setQuery] = useState(value.name);
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setQuery(value.name);
  }, [value.name]);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setHits([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/geocode?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setHits(Array.isArray(data) ? data.slice(0, 6) : []);
        }
      } catch {
        setHits([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, open]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  return (
    <div ref={wrapRef} className="relative space-y-1">
      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: dotColor }} />
        <span>{label}</span>
      </label>
      <input
        type="text"
        value={query}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        placeholder={`Search ${label.toLowerCase()}...`}
        className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 text-xs font-semibold text-slate-900 outline-none"
      />
      {open && hits.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-1 rounded-xl bg-white border border-slate-200 shadow-xl z-40 max-h-52 overflow-y-auto divide-y divide-slate-50">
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
                setQuery(h.name || h.display_name.split(',')[0]);
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-indigo-50 flex items-start gap-2 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-indigo-600 mt-0.5 shrink-0" />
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

interface Props {
  request: JourneyRequest;
  algorithms: AlgorithmSpec[];
  isGenerating: boolean;
  onUpdateRequest: (patch: Partial<JourneyRequest>) => void;
  onGenerate: (override?: JourneyRequest) => void;
}

export const PlannerHomePage: React.FC<Props> = ({
  request,
  algorithms,
  isGenerating,
  onUpdateRequest,
  onGenerate,
}) => {
  const [showAlgorithms, setShowAlgorithms] = useState(false);

  const toggleCategory = (cat: AttractionCategory) => {
    const exists = request.preferredAttractions.includes(cat);
    const next = exists
      ? request.preferredAttractions.filter((c) => c !== cat)
      : [...request.preferredAttractions, cat];
    onUpdateRequest({ preferredAttractions: next });
  };

  const modes: { id: TravelMode; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'car', label: 'Car', icon: Car },
    { id: 'bike', label: 'Bike', icon: Bike },
    { id: 'bus', label: 'Bus', icon: Bus },
    { id: 'train', label: 'Train', icon: Train },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-8 space-y-6">
        {/* Hero */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-200/70 text-[10px] font-bold uppercase tracking-wider text-indigo-700">
            <Sparkles className="w-3 h-3" />
            <span>Hybrid Multi-Objective Optimization Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-[-0.03em]">
            Plan the full journey, not just the shortest line.
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Generate distinct fastest, sightseeing, scenic, and budget corridors using Dijkstra, A*, Yen’s K-Shortest Paths, DBSCAN clustering, Orienteering Problem selection, DP multi-day splits, and fatigue-aware scheduling.
          </p>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center flex-wrap gap-2">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1">
            Quick Start:
          </span>
          {JOURNEY_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                const merged = { ...request, ...preset.req } as JourneyRequest;
                onUpdateRequest(preset.req);
                onGenerate(merged);
              }}
              disabled={isGenerating}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-800 flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span>{preset.label}</span>
              <span className="text-[10px] font-semibold text-slate-400">{preset.tag}</span>
            </button>
          ))}
        </div>

        {/* Main Journey Form Card */}
        <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5">
          {/* Origin & Destination */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <LocationInput
              label="Starting Location"
              value={request.origin}
              dotColor="#10b981"
              onSelect={(origin) => onUpdateRequest({ origin })}
            />
            <LocationInput
              label="Final Destination"
              value={request.destination}
              dotColor="#e11d48"
              onSelect={(destination) => onUpdateRequest({ destination })}
            />
          </div>

          {/* Core Trip Parameters */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Start Date</span>
              <input
                type="date"
                value={request.startDate}
                onChange={(e) => onUpdateRequest({ startDate: e.target.value })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold outline-none focus:border-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Start Time</span>
              <input
                type="time"
                value={request.startTime}
                onChange={(e) => onUpdateRequest({ startTime: e.target.value, preferredDepartureTime: e.target.value })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold outline-none focus:border-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Travel Days</span>
              <input
                type="number"
                min={1}
                max={14}
                value={request.availableDays}
                onChange={(e) => onUpdateRequest({ availableDays: Math.max(1, Math.min(14, Number(e.target.value) || 1)) })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Travelers</span>
              <input
                type="number"
                min={1}
                max={20}
                value={request.travelers}
                onChange={(e) => onUpdateRequest({ travelers: Math.max(1, Number(e.target.value) || 1) })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Budget</span>
              <input
                type="number"
                min={100}
                step={50}
                value={request.totalBudget}
                onChange={(e) => onUpdateRequest({ totalBudget: Math.max(50, Number(e.target.value) || 500) })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-indigo-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Currency</span>
              <select
                value={request.currency}
                onChange={(e) => onUpdateRequest({ currency: e.target.value as JourneyRequest['currency'] })}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </label>
          </div>

          {/* Travel Mode, Accommodation, Comfort Limits */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
            <div className="md:col-span-4 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Travel Mode</span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl">
                {modes.map((m) => {
                  const Icon = m.icon;
                  const active = request.travelMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateRequest({ travelMode: m.id })}
                      className={`h-8 rounded-lg flex items-center justify-center gap-1 text-[11px] font-bold cursor-pointer transition-all ${
                        active ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-500 hover:text-slate-900'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-3 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Hotel Tier</span>
              <select
                value={request.accommodationTier}
                onChange={(e) => onUpdateRequest({ accommodationTier: e.target.value as AccommodationTier })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="budget">Budget</option>
                <option value="moderate">Moderate</option>
                <option value="premium">Premium</option>
              </select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Max Drive/Day</span>
              <input
                type="number"
                min={2}
                max={12}
                value={request.maxDailyDrivingHours}
                onChange={(e) => onUpdateRequest({ maxDailyDrivingHours: Math.max(2, Math.min(12, Number(e.target.value) || 6)) })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-indigo-500"
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">Max Detour (km)</span>
              <input
                type="number"
                min={5}
                max={80}
                value={request.maxDetourKm ?? 30}
                onChange={(e) => onUpdateRequest({ maxDetourKm: Math.max(5, Math.min(80, Number(e.target.value) || 30)) })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Preferred Attractions */}
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Preferred Attractions (used by POI scorer &amp; Orienteering solver)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ATTRACTION_CHIPS.map((c) => {
                const active = request.preferredAttractions.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleCategory(c.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generate CTA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="text-[11px] text-slate-500">
              Computes Fastest, Sightseeing, Scenic &amp; Budget corridors with live OSRM road paths &amp; Overpass attractions.
            </div>
            <button
              type="button"
              onClick={() => onGenerate()}
              disabled={isGenerating}
              className="h-11 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white text-xs font-extrabold shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              {isGenerating ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Running Optimization Engine...</span>
                </>
              ) : (
                <>
                  <span>Generate Multi-Route Plan</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Algorithm Inspector */}
        <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAlgorithms((v) => !v)}
            className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <Cpu className="w-4 h-4 text-indigo-600" />
              <span>Algorithmic Architecture &amp; Complexity Specs ({algorithms.length})</span>
            </span>
            {showAlgorithms ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>

          {showAlgorithms && (
            <div className="px-5 pb-5 grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              {algorithms.map((alg) => (
                <div key={alg.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900">{alg.name}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 shrink-0">
                      {alg.complexity.split(' ')[0]}
                    </span>
                  </div>
                  <p className="text-slate-600">{alg.purpose}</p>
                  <div className="text-[10px] text-slate-500">
                    <strong>Limits:</strong> {alg.limitations[0]}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
