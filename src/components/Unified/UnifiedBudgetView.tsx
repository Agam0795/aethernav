import React, { useRef, useState } from 'react';
import {
  CURRENCY_SYMBOL,
  formatDist,
  formatDur,
  formatMoney,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Fuel,
  Sparkles,
  Upload,
  Wallet,
} from 'lucide-react';

export const UnifiedBudgetView: React.FC = () => {
  const {
    request,
    updateRequest,
    prefs,
    selectedRoute,
    stopExpenses,
    legExpenses,
    updateStopExpense,
    updateLegExpense,
    estimateAllLegFuel,
    estimateSingleLegFuel,
    exportCurrentTripJson,
    importTripFromJson,
    buildMarkdownExport,
    setTab,
  } = useUnifiedTrip();

  const [copiedMd, setCopiedMd] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!selectedRoute) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#f5f7fa]">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">Plan a route first to track budget and expenses.</p>
          <button type="button" onClick={() => setTab('routes')} className="px-4 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
            Go to Routes
          </button>
        </div>
      </div>
    );
  }

  const sym = CURRENCY_SYMBOL[request.currency];
  const cb = selectedRoute.costBreakdown;

  // Combine algorithmic base estimates + custom user overrides seamlessly
  const customLegFuel = Object.values(legExpenses).reduce((s, e) => s + (e.fuel || 0), 0);
  const customLegTolls = Object.values(legExpenses).reduce((s, e) => s + (e.tolls || 0), 0);
  const hasCustomLegs = customLegFuel > 0 || customLegTolls > 0;

  const stopOverrides = Object.values(stopExpenses);
  const extraFuel = stopOverrides.reduce((s, e) => s + (e.fuel || 0), 0);
  const extraLodging = stopOverrides.reduce((s, e) => s + (e.lodging || 0), 0);
  const extraFood = stopOverrides.reduce((s, e) => s + (e.food || 0), 0);
  const extraAct = stopOverrides.reduce((s, e) => s + (e.activities || 0), 0);

  const totals = {
    fuel: (hasCustomLegs ? customLegFuel : cb.fuelOrTransit) + extraFuel,
    tolls: hasCustomLegs ? customLegTolls : cb.tolls,
    lodging: cb.lodging + extraLodging,
    food: cb.food + extraFood,
    activities: cb.attractions + extraAct,
  };
  const grandTotal = totals.fuel + totals.tolls + totals.lodging + totals.food + totals.activities;
  const remaining = request.totalBudget - grandTotal;
  const over = remaining < 0;
  const pct = request.totalBudget > 0 ? Math.min(100, (grandTotal / request.totalBudget) * 100) : 0;

  const categories = [
    { label: 'Fuel / Transit', val: totals.fuel, color: '#0d9488' },
    { label: 'Tolls', val: totals.tolls, color: '#0284c7' },
    { label: 'Lodging', val: totals.lodging, color: '#4f46e5' },
    { label: 'Food', val: totals.food, color: '#d97706' },
    { label: 'Activities', val: totals.activities, color: '#e11d48' },
  ];

  const handleCopyMd = async () => {
    try {
      await navigator.clipboard.writeText(buildMarkdownExport());
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 1800);
    } catch { /* ignore */ }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importTripFromJson(String(reader.result || ''));
        setStatusMsg('Imported trip successfully.');
      } catch (err: any) {
        setStatusMsg(err?.message || 'Import failed.');
      }
      setTimeout(() => setStatusMsg(null), 2500);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Top Controls */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                <Wallet className="w-4 h-4 text-blue-600" />
                Budget, Leg Fuel &amp; Expenses
              </h1>
              <p className="text-xs text-slate-500">
                {selectedRoute.name} · {formatDist(selectedRoute.distanceKm, prefs.distanceUnit)} · {request.travelers} traveler(s)
              </p>
            </div>
            <div className="flex items-center flex-wrap gap-1.5">
              <button type="button" onClick={handleCopyMd} className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                {copiedMd ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedMd ? 'Copied' : 'Copy Markdown'}
              </button>
              <button type="button" onClick={exportCurrentTripJson} className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                <Download className="w-3.5 h-3.5" /> Export JSON
              </button>
              <button type="button" onClick={() => fileRef.current?.click()} className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Import JSON
              </button>
              <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
            </div>
          </div>

          {statusMsg && <div className="px-3 py-2 rounded-lg bg-blue-50 text-blue-800 text-xs font-semibold">{statusMsg}</div>}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Budget ({sym})</span>
              <input type="number" min={0} step={50} value={request.totalBudget} onChange={(e) => updateRequest({ totalBudget: Math.max(0, Number(e.target.value) || 0) })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold tabular-nums outline-none focus:border-blue-500" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Currency</span>
              <select value={request.currency} onChange={(e) => updateRequest({ currency: e.target.value as any })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold outline-none cursor-pointer">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD (CA$)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Vehicle MPG</span>
              <input type="number" min={5} value={request.vehicleMpg || 28} onChange={(e) => updateRequest({ vehicleMpg: Math.max(5, Number(e.target.value) || 28) })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold tabular-nums outline-none focus:border-blue-500" />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Fuel / Liter ({sym})</span>
              <input type="number" min={0} step={0.1} value={request.fuelPricePerLiter ?? 1.5} onChange={(e) => updateRequest({ fuelPricePerLiter: Math.max(0, Number(e.target.value) || 0) })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold tabular-nums outline-none focus:border-blue-500" />
            </label>
          </div>
        </div>

        {/* Spend vs Budget + 5-Category Bar */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Estimated Spend</div>
              <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                <span className="text-3xl font-extrabold text-slate-900">{formatMoney(grandTotal, request.currency)}</span>
                <span className="text-xs font-semibold text-slate-400">of {formatMoney(request.totalBudget, request.currency)}</span>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
              over ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            }`}>
              {over && <AlertTriangle className="w-3.5 h-3.5" />}
              {over ? `${formatMoney(Math.abs(remaining), request.currency)} over` : `${formatMoney(remaining, request.currency)} left`}
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
            <div className={`h-full rounded-full transition-all ${over ? 'bg-rose-500' : 'bg-blue-600'}`} style={{ width: `${pct}%` }} />
          </div>

          <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden flex gap-0.5">
            {categories.map((c) => {
              const w = grandTotal > 0 ? (c.val / grandTotal) * 100 : 0;
              return w > 0 ? <div key={c.label} style={{ width: `${w}%`, backgroundColor: c.color }} title={`${c.label}: ${formatMoney(c.val, request.currency)}`} /> : null;
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {categories.map((c) => (
              <div key={c.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.label}
                </div>
                <div className="text-sm font-extrabold text-slate-900 tabular-nums mt-0.5">{formatMoney(c.val, request.currency)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Daily Driving Legs Fuel Table */}
        <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Fuel className="w-4 h-4 text-teal-600" /> Daily Drive Legs &amp; Fuel Estimation
            </h2>
            <button type="button" onClick={estimateAllLegFuel} className="h-8 px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer">
              <Sparkles className="w-3.5 h-3.5" /> Estimate All Fuel
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-100">
                  <th className="py-2.5 px-4">Day Leg</th>
                  <th className="py-2.5 px-4 text-right">Distance</th>
                  <th className="py-2.5 px-4 text-right">Drive</th>
                  <th className="py-2.5 px-4 text-right">Fuel ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Tolls ({sym})</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {selectedRoute.days.map((d) => {
                  const key = `day-${d.dayNumber}`;
                  const e = legExpenses[key] || { fuel: 0, tolls: 0 };
                  return (
                    <tr key={key}>
                      <td className="py-2.5 px-4 font-bold text-slate-900">Day {d.dayNumber}: {d.startLocation} → {d.endLocation}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{formatDist(d.distanceKm, prefs.distanceUnit)}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums">{formatDur(d.drivingDurationMin)}</td>
                      <td className="py-2.5 px-4 text-right">
                        <input type="number" min={0} step={1} value={e.fuel} onChange={(ev) => updateLegExpense(key, { fuel: Number(ev.target.value) || 0 })} className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold" />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <input type="number" min={0} step={1} value={e.tolls} onChange={(ev) => updateLegExpense(key, { tolls: Number(ev.target.value) || 0 })} className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold" />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button type="button" onClick={() => estimateSingleLegFuel(key, d.distanceKm)} className="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-[10px] font-bold cursor-pointer">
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

        {/* Per-Stop Extra Costs */}
        {selectedRoute.selectedAttractions.length > 0 && (
          <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-900">Extra Per-Stop Costs</h2>
              <p className="text-[11px] text-slate-500">Optional overrides added on top of baseline estimates</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500 border-b border-slate-100">
                    <th className="py-2.5 px-4">Stop</th>
                    <th className="py-2.5 px-4 text-right">Fuel</th>
                    <th className="py-2.5 px-4 text-right">Lodging</th>
                    <th className="py-2.5 px-4 text-right">Food</th>
                    <th className="py-2.5 px-4 text-right">Activities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedRoute.selectedAttractions.map((p) => {
                    const e = stopExpenses[p.id] || {};
                    return (
                      <tr key={p.id}>
                        <td className="py-2.5 px-4 font-bold text-slate-900 truncate max-w-[220px]">{p.name}</td>
                        {(['fuel', 'lodging', 'food', 'activities'] as const).map((f) => (
                          <td key={f} className="py-2.5 px-4 text-right">
                            <input type="number" min={0} value={e[f] || 0} onChange={(ev) => updateStopExpense(p.id, f, Number(ev.target.value) || 0)} className="w-20 h-7 px-2 rounded-lg border border-slate-200 text-right tabular-nums font-bold" />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
