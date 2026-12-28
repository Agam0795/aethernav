import React, { useState } from 'react';
import { AttractionCategory, JourneyRequest, RoutePlanOption } from '../../types/planner';
import { formatMoney } from './usePlannerStore';
import { Plus, Check, Star, Clock, Map as MapIcon } from 'lucide-react';

interface Props {
  route: RoutePlanOption;
  currency: JourneyRequest['currency'];
  onTogglePoi: (poiId: string) => void;
  onOpenMap: () => void;
}

export const PlannerAttractionsPage: React.FC<Props> = ({
  route,
  currency,
  onTogglePoi,
  onOpenMap,
}) => {
  const [catFilter, setCatFilter] = useState<AttractionCategory | 'all'>('all');
  const [onlySelected, setOnlySelected] = useState(false);

  const selectedIds = new Set(route.selectedAttractions.map((p) => p.id));
  const filtered = route.attractions.filter((p) => {
    if (onlySelected && !selectedIds.has(p.id)) return false;
    if (catFilter !== 'all' && p.category !== catFilter) return false;
    return true;
  });

  const categories = Array.from(new Set(route.attractions.map((p) => p.category)));

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Attractions Explorer — {route.name}
            </h1>
            <p className="text-xs text-slate-500">
              {route.attractions.length} corridor candidates clustered via DBSCAN · {route.selectedAttractions.length} selected by Orienteering Problem solver
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenMap}
            className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Back to Map</span>
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
              catFilter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            All ({route.attractions.length})
          </button>
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold capitalize border cursor-pointer ${
                catFilter === c ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {c.replace('_', ' ')}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlySelected((v) => !v)}
            className={`ml-auto px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
              onlySelected ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {onlySelected ? 'Showing Selected Only' : 'Show Selected Only'}
          </button>
        </div>

        {/* Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((p) => {
            const isSel = selectedIds.has(p.id);
            return (
              <div
                key={p.id}
                className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-3 transition-all ${
                  isSel ? 'border-indigo-500 ring-2 ring-indigo-500/15 shadow-sm' : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                      {p.category.replace('_', ' ')}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold tabular-nums">
                        Score {p.relevanceScore}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${p.dataOrigin === 'verified_osm' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                        {p.dataOrigin === 'verified_osm' ? 'OSM' : 'Est.'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900">{p.name}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{p.description}</p>
                  </div>

                  <div className="flex items-center flex-wrap gap-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                    <span className="inline-flex items-center gap-1 text-amber-600">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {p.rating.toFixed(1)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {p.visitDurationMin}m
                    </span>
                    <span>{p.detourKm} km detour</span>
                    {p.clusterId >= 0 && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-50 text-violet-700">
                        Cluster #{p.clusterId + 1}
                      </span>
                    )}
                  </div>

                  <div className="text-[10px] text-slate-400 flex items-center justify-between">
                    <span>
                      Hours: {p.openTime}–{p.closeTime} {p.hoursVerified ? '(OSM)' : '(est.)'}
                    </span>
                    <span>{p.entryFee > 0 ? `${formatMoney(p.entryFee, currency)} entry` : 'Free'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onTogglePoi(p.id)}
                  className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    isSel
                      ? 'bg-emerald-600 hover:bg-rose-600 text-white'
                      : 'bg-slate-900 hover:bg-indigo-600 text-white'
                  }`}
                >
                  {isSel ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                  <span>{isSel ? 'In Itinerary (Click to Remove)' : 'Add to Itinerary'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
