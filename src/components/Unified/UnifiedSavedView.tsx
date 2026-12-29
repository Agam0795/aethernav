import React, { useState } from 'react';
import {
  formatDist,
  formatDur,
  formatMoney,
  STARTER_PRESETS,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import {
  ArrowRight,
  Bookmark,
  Cloud,
  Copy,
  HardDrive,
  Plus,
  Trash2,
} from 'lucide-react';

export const UnifiedSavedView: React.FC = () => {
  const {
    plan,
    prefs,
    savedTrips,
    dbConnected,
    saveCurrentTrip,
    loadSavedTrip,
    duplicateSavedTrip,
    renameSavedTrip,
    deleteSavedTrip,
    loadPreset,
    setTab,
  } = useUnifiedTrip();

  const [editId, setEditId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-blue-600" />
              Saved Trips &amp; Starters
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              {dbConnected ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                  Synced with MongoDB Atlas + browser localStorage backup
                </>
              ) : (
                <>
                  <HardDrive className="w-3.5 h-3.5 text-slate-400" />
                  Saved in this browser (localStorage)
                </>
              )}
            </p>
          </div>
          {plan && (
            <button
              type="button"
              onClick={() => saveCurrentTrip()}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Save Active Trip
            </button>
          )}
        </div>

        {/* Saved List */}
        {savedTrips.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-8 text-center space-y-1.5">
            <Bookmark className="w-6 h-6 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No saved trips yet</div>
            <p className="text-xs text-slate-500">Find a route on Routes or click a starter trip below to save it here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedTrips.map((trip) => {
              const r = trip.plan.routes.find((x) => x.id === trip.selectedRouteId) || trip.plan.routes[0];
              return (
                <div key={trip.id} className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {editId === trip.id ? (
                        <div className="flex gap-1.5">
                          <input value={draft} onChange={(e) => setDraft(e.target.value)} className="flex-1 h-8 px-2 rounded-lg border border-blue-300 text-xs font-bold outline-none" />
                          <button type="button" onClick={() => { if (draft.trim()) renameSavedTrip(trip.id, draft.trim()); setEditId(null); }} className="h-8 px-2.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold cursor-pointer">
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setEditId(trip.id); setDraft(trip.label); }}
                          className="text-left text-sm font-extrabold text-slate-900 hover:text-blue-700 truncate block w-full cursor-pointer"
                          title="Click to rename"
                        >
                          {trip.label}
                        </button>
                      )}
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {trip.plan.request.origin.name} → {trip.plan.request.destination.name} · {trip.plan.request.availableDays}d
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button type="button" onClick={() => duplicateSavedTrip(trip)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer" title="Duplicate">
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => deleteSavedTrip(trip.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {r && (
                    <div className="flex flex-wrap gap-3 text-[11px] font-semibold text-slate-600 tabular-nums pt-2 border-t border-slate-100">
                      <span>{formatDist(r.distanceKm, prefs.distanceUnit)}</span>
                      <span>{formatDur(r.durationMin)}</span>
                      <span>{r.selectedAttractions.length} stops</span>
                      <span className="text-blue-700">{formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400">Saved {new Date(trip.savedAt).toLocaleDateString()}</span>
                    <button type="button" onClick={() => loadSavedTrip(trip)} className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                      Open <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Starter Road Trips Gallery */}
        <div className="space-y-3 pt-2 border-t border-slate-200">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            Curated Starter Road Trips
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {STARTER_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={async () => {
                  setTab('routes');
                  await loadPreset(p);
                }}
                className="p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-400 hover:shadow-md text-left transition-all cursor-pointer space-y-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{p.badge}</span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">{p.title}</div>
                <div className="text-[11px] text-slate-500">{p.subtitle}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
