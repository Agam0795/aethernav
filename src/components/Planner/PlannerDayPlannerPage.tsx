import React, { useState } from 'react';
import { JourneyRequest, RoutePlanOption, ScheduleEvent } from '../../types/planner';
import { formatMin, formatMoney } from './usePlannerStore';
import {
  AlertTriangle,
  Car,
  Coffee,
  Flag,
  Hotel,
  Landmark,
  ShieldCheck,
  Utensils,
  Map as MapIcon,
} from 'lucide-react';

interface Props {
  route: RoutePlanOption;
  request: JourneyRequest;
  onOpenHotels: () => void;
  onOpenMap: () => void;
  onSetCustomOvernight: (dayNumber: number, city: string, lat: number, lng: number) => void;
}

const EVENT_META: Record<ScheduleEvent['type'], { icon: React.ComponentType<{ className?: string }>; bg: string; ink: string }> = {
  departure: { icon: Flag, bg: 'bg-emerald-50 border-emerald-200', ink: 'text-emerald-700' },
  drive: { icon: Car, bg: 'bg-sky-50 border-sky-200', ink: 'text-sky-700' },
  attraction: { icon: Landmark, bg: 'bg-violet-50 border-violet-200', ink: 'text-violet-700' },
  lunch: { icon: Utensils, bg: 'bg-amber-50 border-amber-200', ink: 'text-amber-700' },
  dinner: { icon: Utensils, bg: 'bg-orange-50 border-orange-200', ink: 'text-orange-700' },
  rest_break: { icon: Coffee, bg: 'bg-teal-50 border-teal-200', ink: 'text-teal-700' },
  hotel_checkin: { icon: Hotel, bg: 'bg-indigo-50 border-indigo-200', ink: 'text-indigo-700' },
};

const FATIGUE_STYLES = {
  low: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  moderate: 'bg-sky-50 text-sky-700 border-sky-200',
  elevated: 'bg-amber-50 text-amber-800 border-amber-200',
  high: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const PlannerDayPlannerPage: React.FC<Props> = ({
  route,
  request,
  onOpenHotels,
  onOpenMap,
  onSetCustomOvernight,
}) => {
  const [editingHubDay, setEditingHubDay] = useState<number | null>(null);
  const [customCity, setCustomCity] = useState('');

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              Day Planner — {route.name}
            </h1>
            <p className="text-xs text-slate-500">
              Dynamic Programming split into {route.days.length} day(s) · VRPTW time-window schedule with automatic rest breaks &amp; fatigue checks
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenHotels}
              className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Hotel className="w-3.5 h-3.5 text-indigo-600" />
              <span>Hotels</span>
            </button>
            <button
              type="button"
              onClick={onOpenMap}
              className="h-8 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map</span>
            </button>
          </div>
        </div>

        {route.days.map((day) => (
          <section key={day.dayNumber} className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Day Header */}
            <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900 text-white">
                    Day {day.dayNumber}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">{day.date}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${FATIGUE_STYLES[day.fatigueRisk]}`}>
                    Fatigue: {day.fatigueRisk}
                  </span>
                  {day.feasible ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                      <ShieldCheck className="w-3 h-3" /> Feasible
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700">
                      <AlertTriangle className="w-3 h-3" /> Review schedule
                    </span>
                  )}
                </div>
                <h2 className="text-base font-extrabold text-slate-900 mt-1">
                  {day.startLocation} → {day.endLocation}
                </h2>
              </div>

              <div className="grid grid-cols-4 gap-3 text-center text-[11px] tabular-nums">
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Drive</span>
                  <strong className="text-slate-900">{formatMin(day.drivingDurationMin)}</strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Dist</span>
                  <strong className="text-slate-900">{day.distanceKm} km</strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Sights</span>
                  <strong className="text-violet-700">{formatMin(day.sightseeingDurationMin)}</strong>
                </div>
                <div>
                  <span className="text-[9px] text-slate-400 font-bold uppercase block">Breaks</span>
                  <strong className="text-teal-700">{formatMin(day.breakDurationMin)}</strong>
                </div>
              </div>
            </div>

            {/* Warnings */}
            {day.warnings.length > 0 && (
              <div className="px-5 py-2.5 bg-amber-50/70 border-b border-amber-100 text-[11px] text-amber-900 space-y-1">
                {day.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Timeline */}
            <div className="p-5 space-y-3">
              {day.events.map((ev, i) => {
                const meta = EVENT_META[ev.type];
                const Icon = meta.icon;
                return (
                  <div key={ev.id} className="flex items-start gap-3 relative">
                    {i < day.events.length - 1 && (
                      <div className="absolute left-[15px] top-8 bottom-[-12px] w-px bg-slate-200" aria-hidden="true" />
                    )}
                    <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 z-10 ${meta.bg} ${meta.ink}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0 pb-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900">{ev.title}</span>
                            {ev.openStatus === 'open' && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold">Open</span>
                            )}
                            {ev.openStatus === 'tight' && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[9px] font-bold">Tight window</span>
                            )}
                            {ev.openStatus === 'closed' && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[9px] font-bold">Check hours</span>
                            )}
                            {ev.openStatus === 'unknown' && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px] font-bold">Hours est.</span>
                            )}
                          </div>
                          {ev.subtitle && <div className="text-[11px] text-slate-500 mt-0.5">{ev.subtitle}</div>}
                          {ev.notes && <div className="text-[10px] text-slate-400 mt-0.5">{ev.notes}</div>}
                        </div>

                        <div className="text-right shrink-0 tabular-nums">
                          <div className="text-xs font-bold text-slate-900">
                            {ev.startTime}{ev.durationMin > 0 ? ` – ${ev.endTime}` : ''}
                          </div>
                          {ev.cost ? (
                            <div className="text-[10px] font-semibold text-emerald-700">
                              {formatMoney(ev.cost, request.currency)}
                            </div>
                          ) : ev.distanceKm ? (
                            <div className="text-[10px] text-slate-400">{ev.distanceKm} km</div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Overnight hub adjuster */}
            {day.overnightHub && (
              <div className="px-5 py-3 bg-indigo-50/40 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-indigo-900 font-semibold">
                  Overnight hub: <strong>{day.overnightHub.city}</strong> · Max continuous drive: {formatMin(day.maxContinuousDrivingMin)}
                </span>

                {editingHubDay === day.dayNumber ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      placeholder="New stopover city name"
                      className="h-7 px-2.5 rounded-lg border border-indigo-200 bg-white text-xs outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (customCity.trim()) {
                          onSetCustomOvernight(day.dayNumber, customCity.trim(), day.overnightHub!.lat, day.overnightHub!.lng);
                        }
                        setEditingHubDay(null);
                        setCustomCity('');
                      }}
                      className="h-7 px-2.5 rounded-lg bg-indigo-600 text-white font-bold text-[11px] cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingHubDay(day.dayNumber);
                      setCustomCity(day.overnightHub!.city);
                    }}
                    className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Rename / Change Stopover
                  </button>
                )}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};
