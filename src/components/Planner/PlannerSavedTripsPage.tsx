import React, { useState } from 'react';
import { PlannerResponse, SavedPlannerTrip } from '../../types/planner';
import { formatMin, formatMoney } from './usePlannerStore';
import { Bookmark, Copy, Trash2, ArrowRight, Plus } from 'lucide-react';

interface Props {
  savedTrips: SavedPlannerTrip[];
  currentPlan: PlannerResponse | null;
  onSaveCurrent: () => void;
  onLoad: (trip: SavedPlannerTrip) => void;
  onDuplicate: (trip: SavedPlannerTrip) => void;
  onRename: (id: string, label: string) => void;
  onDelete: (id: string) => void;
}

export const PlannerSavedTripsPage: React.FC<Props> = ({
  savedTrips,
  currentPlan,
  onSaveCurrent,
  onLoad,
  onDuplicate,
  onRename,
  onDelete,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-indigo-600" />
              <span>Saved Trips</span>
            </h1>
            <p className="text-xs text-slate-500">
              Stored locally in your browser so you can compare, reopen, or duplicate multi-route journeys anytime.
            </p>
          </div>
          {currentPlan && (
            <button
              type="button"
              onClick={onSaveCurrent}
              className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Save Current Plan</span>
            </button>
          )}
        </div>

        {savedTrips.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-slate-300 p-10 text-center space-y-2">
            <Bookmark className="w-6 h-6 text-slate-300 mx-auto" />
            <div className="text-sm font-bold text-slate-700">No saved journeys yet</div>
            <p className="text-xs text-slate-500">
              Generate a multi-route plan on the Home page and click Save to keep it here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedTrips.map((trip) => {
              const r = trip.plan.routes.find((x) => x.id === trip.selectedRouteId) || trip.plan.routes[0];
              return (
                <div key={trip.id} className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      {editingId === trip.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={draftName}
                            onChange={(e) => setDraftName(e.target.value)}
                            className="flex-1 h-8 px-2 rounded-lg border border-indigo-300 text-xs font-bold outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (draftName.trim()) onRename(trip.id, draftName.trim());
                              setEditingId(null);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-indigo-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(trip.id);
                            setDraftName(trip.label);
                          }}
                          className="text-left text-sm font-extrabold text-slate-900 hover:text-indigo-700 truncate block w-full cursor-pointer"
                          title="Click to rename"
                        >
                          {trip.label}
                        </button>
                      )}
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {trip.plan.request.origin.name} → {trip.plan.request.destination.name} · {trip.plan.request.availableDays} day(s)
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDuplicate(trip)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title="Duplicate"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(trip.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {r && (
                    <div className="flex items-center flex-wrap gap-3 text-[11px] font-semibold text-slate-600 tabular-nums pt-2 border-t border-slate-100">
                      <span>{r.distanceKm} km</span>
                      <span>{formatMin(r.durationMin)}</span>
                      <span>{r.selectedAttractions.length} stops</span>
                      <span className="text-indigo-700">{formatMoney(r.costBreakdown.total, r.costBreakdown.currency)}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400">
                      Saved {new Date(trip.savedAt).toLocaleDateString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLoad(trip)}
                      className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Open</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
