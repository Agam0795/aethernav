import React from 'react';
import {
  PlannerResponse,
  RoutePlanOption,
  RouteWeightConfig,
} from '../../types/planner';
import { formatMin, formatMoney } from './usePlannerStore';
import {
  Award,
  Check,
  AlertTriangle,
  Sliders,
  Map as MapIcon,
  Calendar,
  Sparkles,
} from 'lucide-react';

interface Props {
  plan: PlannerResponse;
  routes: RoutePlanOption[];
  selectedRouteId: string;
  weights: RouteWeightConfig;
  onSelectRoute: (id: string) => void;
  onChangeWeights: (w: RouteWeightConfig) => void;
  onOpenMap: () => void;
  onOpenDayPlanner: () => void;
  onEditJourney: () => void;
}

const WEIGHT_LABELS: { key: keyof RouteWeightConfig; label: string }[] = [
  { key: 'time', label: 'Travel Time' },
  { key: 'distance', label: 'Distance' },
  { key: 'attractions', label: 'Attractions' },
  { key: 'scenic', label: 'Scenic Value' },
  { key: 'cost', label: 'Total Cost' },
  { key: 'fatigue', label: 'Low Fatigue' },
];

export const PlannerComparePage: React.FC<Props> = ({
  plan,
  routes,
  selectedRouteId,
  weights,
  onSelectRoute,
  onChangeWeights,
  onOpenMap,
  onOpenDayPlanner,
  onEditJourney,
}) => {
  const sorted = [...routes].sort((a, b) => b.weightedScore - a.weightedScore);
  const topId = sorted[0]?.id;

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-[-0.02em]">
              {plan.request.origin.name} → {plan.request.destination.name}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {routes.length} distinct corridors generated via Yen’s K-Shortest Paths, Dijkstra &amp; A* · {plan.paretoFrontierIds.length} Pareto-optimal
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onEditJourney}
              className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Edit Journey
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>View on Map</span>
            </button>
          </div>
        </div>

        {/* Notices */}
        {plan.notices.length > 0 && (
          <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 px-3.5 py-2.5 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {plan.notices.map((n, i) => (
                <div key={i}>{n}</div>
              ))}
            </div>
          </div>
        )}

        {/* Route Alternative Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {sorted.map((r) => {
            const isSelected = r.id === selectedRouteId;
            const isBest = r.id === topId;
            return (
              <div
                key={r.id}
                onClick={() => onSelectRoute(r.id)}
                className={`rounded-2xl bg-white border-2 transition-all p-4 flex flex-col justify-between gap-3 cursor-pointer ${
                  isSelected
                    ? 'border-slate-900 shadow-lg'
                    : 'border-slate-200/80 hover:border-slate-400 shadow-xs'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <span
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
                      style={{ backgroundColor: r.color }}
                    >
                      {r.category}
                    </span>
                    <div className="flex items-center gap-1">
                      {r.isParetoOptimal && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-bold text-emerald-700">
                          Pareto
                        </span>
                      )}
                      {isBest && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-indigo-600 text-[9px] font-bold text-white">
                          <Award className="w-2.5 h-2.5" />
                          Top
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h2 className="text-sm font-extrabold text-slate-900">{r.name}</h2>
                    <p className="text-[11px] text-slate-500 mt-0.5">{r.tagline}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs tabular-nums">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Distance</span>
                      <span className="font-extrabold text-slate-900">{r.distanceKm} km</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Drive Time</span>
                      <span className="font-extrabold text-slate-900">{formatMin(r.durationMin)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Attractions</span>
                      <span className="font-extrabold text-indigo-700">{r.selectedAttractions.length} selected</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Est. Cost</span>
                      <span className="font-extrabold text-slate-900">
                        {formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-600 pt-1">
                    <div className="flex items-center justify-between">
                      <span>Scenic score</span>
                      <strong className="tabular-nums text-emerald-700">{r.scenicScore.toFixed(1)}/10</strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Tolls (est.)</span>
                      <strong className="tabular-nums">
                        {r.tollEstimate > 0 ? formatMoney(r.tollEstimate, r.costBreakdown.currency) : 'Free'}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Fatigue risk</span>
                      <strong className={`capitalize ${r.fatigueRisk === 'high' ? 'text-rose-600' : r.fatigueRisk === 'elevated' ? 'text-amber-600' : 'text-emerald-700'}`}>
                        {r.fatigueRisk}
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Score (weighted)</span>
                      <strong className="tabular-nums text-indigo-700">{r.weightedScore}/100</strong>
                    </div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700 leading-snug">
                    <div className="font-bold text-slate-900 flex items-center gap-1 text-[10px] uppercase tracking-wider mb-0.5">
                      <Sparkles className="w-3 h-3 text-indigo-600" />
                      Why recommended
                    </div>
                    {r.whyRecommended}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectRoute(r.id);
                      onOpenDayPlanner();
                    }}
                    className={`flex-1 h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                    }`}
                  >
                    {isSelected ? <Check className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                    <span>{isSelected ? 'Selected' : 'Plan Days'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Configurable Multi-Objective Weight Sliders */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-600" />
                <span>Configurable Route Evaluation Weights</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Metrics are normalized [0–1] before scoring; Pareto-optimal trade-offs remain visible without locking you to one score.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {WEIGHT_LABELS.map((w) => (
              <label key={w.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-slate-700">{w.label}</span>
                  <span className="text-indigo-700 tabular-nums">{weights[w.key]}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={weights[w.key]}
                  onChange={(e) => onChangeWeights({ ...weights, [w.key]: Number(e.target.value) })}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
