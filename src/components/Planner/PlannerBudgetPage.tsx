import React from 'react';
import { JourneyRequest, RoutePlanOption } from '../../types/planner';
import { formatMoney } from './usePlannerStore';
import { AlertTriangle, RefreshCw, Wallet } from 'lucide-react';

interface Props {
  request: JourneyRequest;
  route: RoutePlanOption;
  onUpdateRequest: (patch: Partial<JourneyRequest>) => void;
  onRegenerate: () => void;
  isGenerating: boolean;
}

export const PlannerBudgetPage: React.FC<Props> = ({
  request,
  route,
  onUpdateRequest,
  onRegenerate,
  isGenerating,
}) => {
  const cb = route.costBreakdown;
  const pct = request.totalBudget > 0 ? Math.min(100, (cb.total / request.totalBudget) * 100) : 0;

  const items = [
    { label: request.travelMode === 'car' || request.travelMode === 'bike' ? 'Fuel' : 'Transit Tickets', value: cb.fuelOrTransit, color: '#0d9488' },
    { label: 'Tolls (est.)', value: cb.tolls, color: '#0284c7' },
    { label: 'Lodging (est.)', value: cb.lodging, color: '#4f46e5' },
    { label: 'Food & Meals', value: cb.food, color: '#d97706' },
    { label: 'Attraction Fees', value: cb.attractions, color: '#e11d48' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Wallet className="w-5 h-5 text-indigo-600" />
              <span>Budget Calculator — {route.name}</span>
            </h1>
            <p className="text-xs text-slate-500">
              {request.travelers} traveler(s) · {route.days.length} day(s) · {route.distanceKm} km ({request.travelMode})
            </p>
          </div>
          <button
            type="button"
            onClick={onRegenerate}
            disabled={isGenerating}
            className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
            <span>Recalculate Plan</span>
          </button>
        </div>

        {/* Summary Hero */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Estimated Total Cost</div>
              <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                <span className="text-3xl font-extrabold text-slate-900">{formatMoney(cb.total, cb.currency)}</span>
                <span className="text-xs font-semibold text-slate-400">of {formatMoney(request.totalBudget, cb.currency)} budget</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold tabular-nums ${
              cb.withinBudget ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}>
              {!cb.withinBudget && <AlertTriangle className="w-3.5 h-3.5" />}
              {cb.withinBudget
                ? `${formatMoney(cb.varianceFromBudget, cb.currency)} under budget`
                : `${formatMoney(Math.abs(cb.varianceFromBudget), cb.currency)} over budget`}
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${cb.withinBudget ? 'bg-indigo-600' : 'bg-rose-500'}`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs tabular-nums">
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Per Traveler</span>
              <strong className="text-sm text-slate-900">{formatMoney(cb.perTraveler, cb.currency)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Per Day Avg</span>
              <strong className="text-sm text-slate-900">{formatMoney(cb.perDay, cb.currency)}</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Distance</span>
              <strong className="text-sm text-slate-900">{route.distanceKm} km</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-50">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Overnight Nights</span>
              <strong className="text-sm text-slate-900">{Math.max(0, route.days.length - 1)}</strong>
            </div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
          <h2 className="text-sm font-extrabold text-slate-900">Cost Breakdown</h2>
          <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
            {items.map((it) => {
              const p = cb.total > 0 ? (it.value / cb.total) * 100 : 0;
              if (p <= 0) return null;
              return <div key={it.label} style={{ width: `${p}%`, backgroundColor: it.color }} />;
            })}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {items.map((it) => (
              <div key={it.label} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: it.color }} />
                  <span>{it.label}</span>
                </div>
                <div className="text-base font-extrabold text-slate-900 tabular-nums mt-1">
                  {formatMoney(it.value, cb.currency)}
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">
                  {cb.total > 0 ? Math.round((it.value / cb.total) * 100) : 0}% of total
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Adjustable Assumptions */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
          <h2 className="text-sm font-extrabold text-slate-900">Edit Assumptions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Target Budget</span>
              <input
                type="number"
                value={request.totalBudget}
                onChange={(e) => onUpdateRequest({ totalBudget: Math.max(50, Number(e.target.value) || 0) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Travelers</span>
              <input
                type="number"
                min={1}
                value={request.travelers}
                onChange={(e) => onUpdateRequest({ travelers: Math.max(1, Number(e.target.value) || 1) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Vehicle MPG</span>
              <input
                type="number"
                min={5}
                value={request.vehicleMpg || 28}
                onChange={(e) => onUpdateRequest({ vehicleMpg: Math.max(5, Number(e.target.value) || 28) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-500 block">Fuel / Liter</span>
              <input
                type="number"
                step={0.1}
                value={request.fuelPricePerLiter ?? 1.5}
                onChange={(e) => onUpdateRequest({ fuelPricePerLiter: Math.max(0.1, Number(e.target.value) || 1) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold tabular-nums outline-none"
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-400">
            Click “Recalculate Plan” above to re-run cost, hotel, and itinerary optimization with updated assumptions.
          </p>
        </div>
      </div>
    </div>
  );
};
