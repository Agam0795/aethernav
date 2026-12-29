import React, { useState } from 'react';
import {
  formatDist,
  formatDur,
  formatMoney,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { RouteWeightConfig } from '../../types/planner';
import {
  AlertTriangle,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  Sliders,
  Sparkles,
} from 'lucide-react';

const WEIGHT_FIELDS: { key: keyof RouteWeightConfig; label: string }[] = [
  { key: 'time', label: 'Travel Time' },
  { key: 'distance', label: 'Distance' },
  { key: 'attractions', label: 'Attractions' },
  { key: 'scenic', label: 'Scenic Value' },
  { key: 'cost', label: 'Total Cost' },
  { key: 'fatigue', label: 'Low Fatigue' },
];

export const UnifiedCompareView: React.FC = () => {
  const {
    plan,
    routes,
    selectedRouteId,
    setSelectedRouteId,
    weights,
    setWeights,
    prefs,
    algorithms,
    setTab,
  } = useUnifiedTrip();

  const [showSpecs, setShowSpecs] = useState(false);

  if (!plan) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#f5f7fa]">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">No routes generated yet.</p>
          <button type="button" onClick={() => setTab('routes')} className="px-4 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
            Go to Routes
          </button>
        </div>
      </div>
    );
  }

  const sorted = [...routes].sort((a, b) => b.weightedScore - a.weightedScore);
  const topId = sorted[0]?.id;

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-[-0.02em]">
            Compare Corridors — {plan.request.origin.name} → {plan.request.destination.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {routes.length} distinct alternatives computed via Yen’s K-Shortest Paths, Dijkstra &amp; A* · {plan.paretoFrontierIds.length} Pareto-optimal
          </p>
        </div>

        {plan.notices.length > 0 && (
          <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-4 py-2.5 text-[11px] text-amber-900 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              {plan.notices.map((n, i) => <div key={i}>{n}</div>)}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {sorted.map((r) => {
            const active = r.id === selectedRouteId;
            const best = r.id === topId;
            return (
              <div
                key={r.id}
                onClick={() => setSelectedRouteId(r.id)}
                className={`rounded-2xl bg-white border-2 p-4 flex flex-col justify-between gap-3 transition-all cursor-pointer ${
                  active ? 'border-slate-900 shadow-lg' : 'border-slate-200/80 hover:border-slate-400 shadow-xs'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white" style={{ backgroundColor: r.color }}>
                      {r.category}
                    </span>
                    <div className="flex items-center gap-1">
                      {r.isParetoOptimal && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[9px] font-bold text-emerald-700">
                          Pareto
                        </span>
                      )}
                      {best && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-blue-600 text-[9px] font-bold text-white">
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
                      <span className="font-extrabold text-slate-900">{formatDist(r.distanceKm, prefs.distanceUnit)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Drive</span>
                      <span className="font-extrabold text-slate-900">{formatDur(r.durationMin)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Stops</span>
                      <span className="font-extrabold text-violet-700">{r.selectedAttractions.length}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Est. Cost</span>
                      <span className="font-extrabold text-slate-900">{formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}</span>
                    </div>
                  </div>

                  <div className="space-y-1 text-[11px] text-slate-600 pt-1">
                    <div className="flex justify-between"><span>Scenic score</span><strong className="text-emerald-700 tabular-nums">{r.scenicScore.toFixed(1)}/10</strong></div>
                    <div className="flex justify-between"><span>Fatigue risk</span><strong className="capitalize">{r.fatigueRisk}</strong></div>
                    <div className="flex justify-between"><span>Score</span><strong className="text-blue-700 tabular-nums">{r.weightedScore}/100</strong></div>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700 leading-snug">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1 mb-0.5">
                      <Sparkles className="w-3 h-3 text-blue-600" /> Why recommended
                    </div>
                    {r.whyRecommended}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedRouteId(r.id);
                    setTab('itinerary');
                  }}
                  className={`h-8 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    active ? 'bg-slate-900 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                  }`}
                >
                  {active && <Check className="w-3 h-3" />}
                  <span>{active ? 'Active — Open Itinerary' : 'Choose & Plan'}</span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Weight Sliders */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-blue-600" />
              Configurable Multi-Objective Weights
            </h2>
            <p className="text-[11px] text-slate-500">
              All metrics are normalized [0–1] before weighting. Pareto trade-offs stay visible so no single formula locks you in.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {WEIGHT_FIELDS.map((w) => (
              <label key={w.key} className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-bold">
                  <span className="text-slate-700">{w.label}</span>
                  <span className="text-blue-700 tabular-nums">{weights[w.key]}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={50}
                  value={weights[w.key]}
                  onChange={(e) => setWeights({ ...weights, [w.key]: Number(e.target.value) })}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>

        {/* Algorithm Inspector */}
        <div className="rounded-2xl bg-white border border-slate-200/80 overflow-hidden">
          <button
            type="button"
            onClick={() => setShowSpecs((v) => !v)}
            className="w-full px-5 py-3.5 flex items-center justify-between hover:bg-slate-50 text-left cursor-pointer"
          >
            <span className="flex items-center gap-2 text-xs font-extrabold text-slate-900">
              <Cpu className="w-4 h-4 text-blue-600" />
              Algorithm Engine Specs &amp; Complexity ({algorithms.length})
            </span>
            {showSpecs ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>
          {showSpecs && (
            <div className="p-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-3">
              {algorithms.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-[11px] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-slate-900">{a.name}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">{a.complexity.split(' ')[0]}</span>
                  </div>
                  <p className="text-slate-600">{a.purpose}</p>
                  <div className="text-[10px] text-slate-500"><strong>Limit:</strong> {a.limitations[0]}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
