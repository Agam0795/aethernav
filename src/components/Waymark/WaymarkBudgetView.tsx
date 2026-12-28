import React, { useRef, useState } from 'react';
import {
  CurrencyCode,
  ExpenseBreakdown,
  FlattenedStop,
  LegExpenseEntry,
  WaymarkLegInfo,
  WaymarkPreferences,
  WaymarkTrip,
  WeatherResponse,
} from '../../types/waymark';
import {
  CURRENCY_SYMBOLS,
  exportTripToMarkdown,
  formatCurrency,
  formatWaymarkDistance,
  formatWaymarkDuration,
} from '../../services/waymarkService';
import {
  Wallet,
  Fuel,
  Copy,
  Check,
  Download,
  Upload,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Route,
} from 'lucide-react';

interface Props {
  trip: WaymarkTrip;
  flatStops: FlattenedStop[];
  legs: WaymarkLegInfo[];
  prefs: WaymarkPreferences;
  weather: WeatherResponse | null;
  onUpdateTripMeta: (patch: Partial<Pick<WaymarkTrip, 'budget' | 'currency' | 'mpg' | 'fuelPrice'>>) => void;
  onUpdateStopExpense: (stopId: string, field: keyof ExpenseBreakdown, value: number) => void;
  onUpdateLegExpense: (legKey: string, patch: Partial<LegExpenseEntry>) => void;
  onEstimateLegFuel: (leg: WaymarkLegInfo) => void;
  onEstimateAllLegsFuel: () => void;
  onImportTripJson: (raw: string) => void;
}

const CATEGORIES = [
  { key: 'fuel', label: 'Fuel & Tolls', color: '#0d9488' },
  { key: 'lodging', label: 'Lodging', color: '#4f46e5' },
  { key: 'food', label: 'Food & Drink', color: '#d97706' },
  { key: 'activities', label: 'Activities', color: '#e11d48' },
] as const;

export const WaymarkBudgetView: React.FC<Props> = ({
  trip,
  flatStops,
  legs,
  prefs,
  weather,
  onUpdateTripMeta,
  onUpdateStopExpense,
  onUpdateLegExpense,
  onEstimateLegFuel,
  onEstimateAllLegsFuel,
  onImportTripJson,
}) => {
  const [copiedMd, setCopiedMd] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sym = CURRENCY_SYMBOLS[trip.currency];

  const legFuelTotal = legs.reduce((s, l) => s + (trip.legExpenses[l.key]?.fuel || 0), 0);
  const legTollTotal = legs.reduce((s, l) => s + (trip.legExpenses[l.key]?.tolls || 0), 0);
  const stopFuelTotal = flatStops.reduce((s, f) => s + (f.stop.expenses.fuel || 0), 0);

  const totals = {
    fuel: legFuelTotal + legTollTotal + stopFuelTotal,
    lodging: flatStops.reduce((s, f) => s + (f.stop.expenses.lodging || 0), 0),
    food: flatStops.reduce((s, f) => s + (f.stop.expenses.food || 0), 0),
    activities: flatStops.reduce((s, f) => s + (f.stop.expenses.activities || 0), 0),
  };

  const totalSpend = totals.fuel + totals.lodging + totals.food + totals.activities;
  const remaining = trip.budget - totalSpend;
  const isOver = remaining < 0;
  const budgetPct = trip.budget > 0 ? Math.min(100, (totalSpend / trip.budget) * 100) : 0;

  const totalDistM = legs.reduce((s, l) => s + l.distanceMeters, 0);
  const totalDurS = legs.reduce((s, l) => s + l.durationSeconds, 0);

  const daySpending = trip.days.map((day) => {
    const stopSum = day.stops.reduce(
      (s, st) => s + st.expenses.fuel + st.expenses.lodging + st.expenses.food + st.expenses.activities,
      0
    );
    const legSum = legs
      .filter((l) => l.dayNumber === day.dayNumber)
      .reduce((s, l) => s + (trip.legExpenses[l.key]?.fuel || 0) + (trip.legExpenses[l.key]?.tolls || 0), 0);
    return { day, total: stopSum + legSum };
  });
  const maxDaySpend = Math.max(1, ...daySpending.map((d) => d.total));

  const handleCopyMarkdown = () => {
    const md = exportTripToMarkdown(trip, legs, prefs, weather);
    navigator.clipboard.writeText(md);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 2000);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(trip, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trip.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-waymark.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportTripJson(String(reader.result || ''));
        setImportStatus('Trip imported successfully.');
        setTimeout(() => setImportStatus(null), 2500);
      } catch (err: any) {
        setImportStatus(err?.message || 'Failed to import JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f7f8fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Controls & Export Header */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 tracking-[-0.02em] flex items-center gap-2">
                <Wallet className="w-4 h-4 text-teal-600" />
                <span>Summary, Expenses &amp; Budget</span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Live cost tracking paired with route distances and fuel estimates
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-1.5">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedMd ? 'Copied Markdown' : 'Copy Markdown'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
          </div>

          {importStatus && (
            <div className="px-3 py-2 rounded-lg bg-teal-50 border border-teal-200 text-[11px] font-semibold text-teal-800">
              {importStatus}
            </div>
          )}

          {/* Budget / Vehicle Assumptions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Budget ({sym})
              </span>
              <input
                type="number"
                min={0}
                step={25}
                value={trip.budget}
                onChange={(e) => onUpdateTripMeta({ budget: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-900 tabular-nums outline-none focus:bg-white focus:border-teal-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Currency
              </span>
              <select
                value={trip.currency}
                onChange={(e) => onUpdateTripMeta({ currency: e.target.value as CurrencyCode })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 outline-none focus:bg-white focus:border-teal-500 cursor-pointer"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD (CA$)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Vehicle MPG
              </span>
              <input
                type="number"
                min={5}
                max={150}
                step={1}
                value={trip.mpg}
                onChange={(e) => onUpdateTripMeta({ mpg: Math.max(5, Number(e.target.value) || 25) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-900 tabular-nums outline-none focus:bg-white focus:border-teal-500"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Fuel Price ({sym}/gal)
              </span>
              <input
                type="number"
                min={0}
                step={0.05}
                value={trip.fuelPrice}
                onChange={(e) => onUpdateTripMeta({ fuelPrice: Math.max(0, Number(e.target.value) || 0) })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-900 tabular-nums outline-none focus:bg-white focus:border-teal-500"
              />
            </label>
          </div>
        </div>

        {/* Spend vs Budget + Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Total Planned Spend
                </div>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
                    {formatCurrency(totalSpend, trip.currency)}
                  </span>
                  <span className="text-xs font-semibold text-slate-400 tabular-nums">
                    of {formatCurrency(trip.budget, trip.currency)}
                  </span>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums ${
                  isOver
                    ? 'bg-rose-50 text-rose-700 border border-rose-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}
              >
                {isOver && <AlertTriangle className="w-3.5 h-3.5" />}
                {isOver
                  ? `${formatCurrency(Math.abs(remaining), trip.currency)} over`
                  : `${formatCurrency(remaining, trip.currency)} left`}
              </span>
            </div>

            {/* Budget Progress Bar */}
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOver ? 'bg-rose-500' : budgetPct > 85 ? 'bg-amber-500' : 'bg-teal-600'
                }`}
                style={{ width: `${budgetPct}%` }}
              />
            </div>

            {/* Category Breakdown Bar */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Category Breakdown
              </div>
              <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
                {CATEGORIES.map((cat) => {
                  const pct = totalSpend > 0 ? (totals[cat.key] / totalSpend) * 100 : 0;
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={cat.key}
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                      title={`${cat.label}: ${formatCurrency(totals[cat.key], trip.currency)}`}
                      className="h-full transition-all duration-300"
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                {CATEGORIES.map((cat) => {
                  const val = totals[cat.key];
                  const pct = totalSpend > 0 ? Math.round((val / totalSpend) * 100) : 0;
                  return (
                    <div key={cat.key} className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.color }} />
                        <span className="truncate">{cat.label}</span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">
                        {formatCurrency(val, trip.currency)}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">{pct}%</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Day-by-Day Spending */}
          <div className="lg:col-span-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Spending by Day
              </h3>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                Avg {formatCurrency(trip.days.length > 0 ? totalSpend / trip.days.length : 0, trip.currency)}/day
              </span>
            </div>

            <div className="space-y-2.5 pt-1">
              {daySpending.map(({ day, total }) => (
                <div key={day.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800 truncate flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: day.color }} />
                      <span>Day {day.dayNumber}: {day.title}</span>
                    </span>
                    <span className="font-extrabold text-slate-900 tabular-nums shrink-0 ml-2">
                      {formatCurrency(total, trip.currency)}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${(total / maxDaySpend) * 100}%`, backgroundColor: day.color }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 mt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
              <span className="inline-flex items-center gap-1">
                <Route className="w-3.5 h-3.5 text-slate-400" />
                {formatWaymarkDistance(totalDistM, prefs.distanceUnit)} total
              </span>
              <span>{formatWaymarkDuration(totalDurS)} driving</span>
            </div>
          </div>
        </div>

        {/* Driving Legs & Fuel Estimation Table */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <Fuel className="w-4 h-4 text-teal-600" />
                <span>Drive-Time Legs &amp; Fuel Estimates</span>
              </h3>
              <p className="text-[11px] text-slate-500">
                Using {trip.mpg} MPG at {sym}{trip.fuelPrice.toFixed(2)}/gal
              </p>
            </div>
            <button
              type="button"
              onClick={onEstimateAllLegsFuel}
              disabled={legs.length === 0}
              className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Estimate All Leg Fuel</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-4">Day</th>
                  <th className="py-2.5 px-4">Driving Leg</th>
                  <th className="py-2.5 px-4 text-right">Distance</th>
                  <th className="py-2.5 px-4 text-right">Drive Time</th>
                  <th className="py-2.5 px-4 text-right">Fuel ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Tolls ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {legs.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-400">
                      Add at least 2 stops in Itinerary &amp; Map to view driving legs.
                    </td>
                  </tr>
                )}
                {legs.map((leg) => {
                  const entry = trip.legExpenses[leg.key] || { fuel: 0, tolls: 0 };
                  return (
                    <tr key={leg.key} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-700">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: leg.dayColor }} />
                          D{leg.dayNumber}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-semibold text-slate-900">
                        <div className="flex items-center gap-1.5 max-w-xs truncate">
                          <span className="truncate">{leg.fromStopName}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate">{leg.toStopName}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {formatWaymarkDistance(leg.distanceMeters, prefs.distanceUnit)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {formatWaymarkDuration(leg.durationSeconds)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={entry.fuel}
                          onChange={(e) => onUpdateLegExpense(leg.key, { fuel: Number(e.target.value) || 0 })}
                          className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold text-slate-900 outline-none focus:border-teal-500"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={0}
                          step={0.5}
                          value={entry.tolls}
                          onChange={(e) => onUpdateLegExpense(leg.key, { tolls: Number(e.target.value) || 0 })}
                          className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold text-slate-900 outline-none focus:border-teal-500"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEstimateLegFuel(leg)}
                          className="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[10px] font-bold cursor-pointer transition-colors"
                        >
                          Est. fuel
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Per-Stop Costs Table */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100">
            <h3 className="text-sm font-extrabold text-slate-900">Per-Stop Expenses</h3>
            <p className="text-[11px] text-slate-500">Lodging, meals, activities, and extra fuel stops</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-4">Stop</th>
                  <th className="py-2.5 px-4 text-right">Fuel ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Lodging ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Food ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Activities ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flatStops.map((f) => {
                  const e = f.stop.expenses;
                  const rowTotal = e.fuel + e.lodging + e.food + e.activities;
                  return (
                    <tr key={f.stop.id} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-5 h-5 rounded-full text-white text-[10px] font-extrabold flex items-center justify-center shrink-0 tabular-nums"
                            style={{ backgroundColor: f.dayColor }}
                          >
                            {f.globalIndex}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate max-w-[200px]">{f.stop.name}</div>
                            <div className="text-[10px] text-slate-400">Day {f.dayNumber} · {f.stop.location}</div>
                          </div>
                        </div>
                      </td>
                      {(['fuel', 'lodging', 'food', 'activities'] as const).map((field) => (
                        <td key={field} className="py-2.5 px-4 text-right">
                          <input
                            type="number"
                            min={0}
                            step={1}
                            value={e[field]}
                            onChange={(ev) => onUpdateStopExpense(f.stop.id, field, Number(ev.target.value) || 0)}
                            className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold text-slate-900 outline-none focus:border-teal-500"
                          />
                        </td>
                      ))}
                      <td className="py-2.5 px-4 text-right font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatCurrency(rowTotal, trip.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

