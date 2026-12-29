import React, { useState } from 'react';
import {
  formatDist,
  formatMoney,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { AttractionCategory } from '../../types/planner';
import {
  AlertTriangle,
  Car,
  Check,
  Clock,
  Hotel,
  Landmark,
  Plus,
  Shield,
  Star,
} from 'lucide-react';

export const UnifiedExploreView: React.FC = () => {
  const {
    request,
    prefs,
    selectedRoute,
    togglePoi,
    selectHotelForDay,
    setTab,
  } = useUnifiedTrip();

  const [section, setSection] = useState<'attractions' | 'hotels'>('attractions');
  const [catFilter, setCatFilter] = useState<AttractionCategory | 'all'>('all');

  if (!selectedRoute) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#f5f7fa]">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">Generate a route to discover nearby sights &amp; stays.</p>
          <button type="button" onClick={() => setTab('routes')} className="px-4 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
            Go to Routes
          </button>
        </div>
      </div>
    );
  }

  const selectedIds = new Set(selectedRoute.selectedAttractions.map((p) => p.id));
  const categories = Array.from(new Set(selectedRoute.attractions.map((p) => p.category)));
  const filteredPois = selectedRoute.attractions.filter((p) => catFilter === 'all' || p.category === catFilter);
  const overnightDays = selectedRoute.days.filter((d) => d.accommodationOptions.length > 0);

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Explore Along {selectedRoute.name}
            </h1>
            <p className="text-xs text-slate-500">
              DBSCAN-clustered attractions &amp; corridor overnight stays
            </p>
          </div>

          <div className="flex items-center bg-slate-200/70 p-1 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setSection('attractions')}
              className={`px-3.5 h-8 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                section === 'attractions' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" />
              Attractions ({selectedRoute.attractions.length})
            </button>
            <button
              type="button"
              onClick={() => setSection('hotels')}
              className={`px-3.5 h-8 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                section === 'hotels' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              <Hotel className="w-3.5 h-3.5" />
              Overnight Stays ({overnightDays.length} nights)
            </button>
          </div>
        </div>

        {section === 'attractions' ? (
          <>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                  catFilter === 'all' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                All ({selectedRoute.attractions.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCatFilter(c)}
                  className={`px-3 py-1 rounded-full text-[11px] font-bold capitalize border cursor-pointer ${
                    catFilter === c ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {c.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPois.map((p) => {
                const isSel = selectedIds.has(p.id);
                return (
                  <div
                    key={p.id}
                    className={`rounded-2xl bg-white border p-4 flex flex-col justify-between gap-3 ${
                      isSel ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-sm' : 'border-slate-200/80'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-1">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                          {p.category.replace('_', ' ')}
                        </span>
                        <div className="flex items-center gap-1">
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-bold tabular-nums">
                            Score {p.relevanceScore}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${p.dataOrigin === 'verified_osm' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {p.dataOrigin === 'verified_osm' ? 'OSM' : 'Est.'}
                          </span>
                        </div>
                      </div>
                      <h3 className="text-sm font-extrabold text-slate-900">{p.name}</h3>
                      <p className="text-[11px] text-slate-500 line-clamp-2">{p.description}</p>
                      <div className="flex items-center flex-wrap gap-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                          {p.rating.toFixed(1)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {p.visitDurationMin}m
                        </span>
                        <span>{formatDist(p.detourKm, prefs.distanceUnit)} detour</span>
                        {p.clusterId >= 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 font-bold">
                            Cluster #{p.clusterId + 1}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 flex justify-between">
                        <span>Hours: {p.openTime}–{p.closeTime} {p.hoursVerified ? '(OSM)' : '(est.)'}</span>
                        <span>{p.entryFee > 0 ? `${formatMoney(p.entryFee, request.currency)}` : 'Free'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => togglePoi(p.id)}
                      className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                        isSel ? 'bg-emerald-600 hover:bg-rose-600 text-white' : 'bg-slate-900 hover:bg-blue-600 text-white'
                      }`}
                    >
                      {isSel ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{isSel ? 'In Itinerary (Remove)' : 'Add to Itinerary'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-5">
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Live availability is not verified.</strong> Properties and nightly rates are planning estimates — confirm directly with a booking provider before travel.
              </div>
            </div>

            {overnightDays.length === 0 ? (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center text-sm text-slate-500">
                No overnight stay needed on this 1-day schedule. Increase travel days in Routes to plan overnight hubs.
              </div>
            ) : (
              overnightDays.map((day) => (
                <section key={day.dayNumber} className="space-y-3">
                  <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                    <Hotel className="w-4 h-4 text-blue-600" />
                    Night {day.dayNumber} — {day.overnightHub?.city || day.endLocation} ({day.date})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {day.accommodationOptions.map((h) => {
                      const active = day.selectedHotelId === h.id;
                      return (
                        <div
                          key={h.id}
                          className={`rounded-2xl bg-white border-2 p-4 flex flex-col justify-between gap-3 ${
                            active ? 'border-blue-600 shadow-md' : 'border-slate-200/80'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex justify-between items-center">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-700">{h.tier}</span>
                              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" /> {h.rating}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-slate-900">{h.name}</h3>
                            <p className="text-[11px] text-slate-500">
                              {formatDist(h.distanceFromRouteKm, prefs.distanceUnit)} off route · In {h.checkInTime} / Out {h.checkOutTime}
                            </p>
                            <div className="flex items-center gap-3 text-[11px] text-slate-600 font-semibold">
                              <span className="inline-flex items-center gap-1"><Car className="w-3 h-3 text-slate-400" />{h.parkingAvailable ? 'Parking' : 'Verify'}</span>
                              <span className="inline-flex items-center gap-1"><Shield className="w-3 h-3 text-emerald-600" />Safety {h.safetyScore}/10</span>
                            </div>
                            <div className="text-xs font-extrabold text-slate-900 tabular-nums">
                              Est. {formatMoney(h.pricePerNight, request.currency)} / night
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectHotelForDay(day.dayNumber, h.id)}
                            className={`h-9 rounded-xl text-xs font-bold flex items-center justify-center gap-1 cursor-pointer ${
                              active ? 'bg-blue-600 text-white' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
                            }`}
                          >
                            {active && <Check className="w-3.5 h-3.5" />}
                            <span>{active ? 'Selected Stay' : 'Select Stay'}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
