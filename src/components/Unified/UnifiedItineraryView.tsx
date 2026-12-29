import React, { useState } from 'react';
import {
  formatDist,
  formatDur,
  formatMoney,
  formatTemp,
  useUnifiedTrip,
} from '../../context/UnifiedTripContext';
import { ScheduleEvent } from '../../types/planner';
import { WaymarkWeatherIcon } from '../Waymark/WaymarkWeatherIcon';
import {
  AlertTriangle,
  Backpack,
  Car,
  Check,
  CloudSun,
  Coffee,
  Droplets,
  ExternalLink,
  Flag,
  Hotel,
  Landmark,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Utensils,
  Wind,
} from 'lucide-react';

const EVENT_META: Record<ScheduleEvent['type'], { icon: React.ComponentType<{ className?: string }>; cls: string }> = {
  departure: { icon: Flag, cls: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
  drive: { icon: Car, cls: 'bg-blue-50 border-blue-200 text-blue-700' },
  attraction: { icon: Landmark, cls: 'bg-violet-50 border-violet-200 text-violet-700' },
  lunch: { icon: Utensils, cls: 'bg-amber-50 border-amber-200 text-amber-700' },
  dinner: { icon: Utensils, cls: 'bg-orange-50 border-orange-200 text-orange-700' },
  rest_break: { icon: Coffee, cls: 'bg-teal-50 border-teal-200 text-teal-700' },
  hotel_checkin: { icon: Hotel, cls: 'bg-indigo-50 border-indigo-200 text-indigo-700' },
};

const NOTE_CHIPS = ['Viewpoint:', 'Lighting:', 'Parking:', 'Food stop:', 'Trail note:'];

export const UnifiedItineraryView: React.FC = () => {
  const {
    request,
    prefs,
    updatePrefs,
    selectedRoute,
    notesByStopId,
    updateStopNote,
    weather,
    weatherByStopId,
    isLoadingWeather,
    weatherError,
    fetchWeather,
    setCustomOvernight,
    setFocusedDayNumber,
    setTab,
  } = useUnifiedTrip();

  const [editingHubDay, setEditingHubDay] = useState<number | null>(null);
  const [hubDraft, setHubDraft] = useState('');

  if (!selectedRoute) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-[#f5f7fa]">
        <div className="text-center space-y-2">
          <p className="text-sm font-bold text-slate-700">No itinerary yet.</p>
          <button type="button" onClick={() => setTab('routes')} className="px-4 h-9 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer">
            Plan a Route
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-[#f5f7fa]">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 space-y-5">
        {/* Header + Grounded Weather Controls */}
        <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 tracking-[-0.02em]">
              Day-by-Day Itinerary, Scenic Notes &amp; Weather
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedRoute.name} · {selectedRoute.days.length} day(s) scheduled with fatigue checks, auto-saved notes &amp; Gemini Search-grounded forecasts
            </p>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <div className="flex items-center bg-slate-100 p-0.5 rounded-xl">
              {(['C', 'F'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => updatePrefs({ tempUnit: u })}
                  className={`px-2.5 h-8 rounded-lg text-xs font-bold cursor-pointer ${
                    prefs.tempUnit === u ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  °{u}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => fetchWeather(Boolean(weather))}
              disabled={isLoadingWeather}
              className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
              <span>{isLoadingWeather ? 'Fetching forecast...' : weather ? 'Refresh weather' : 'Fetch weather'}</span>
            </button>
          </div>
        </div>

        {weatherError && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs text-rose-800 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{weatherError}</span>
          </div>
        )}

        {weather && weather.sources.length > 0 && (
          <div className="rounded-xl bg-sky-50/70 border border-sky-200/70 px-3.5 py-2.5 flex flex-wrap items-center gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-sky-900">
              <Sparkles className="w-3.5 h-3.5 text-sky-600" />
              {weather.basis === 'seasonal' ? 'Seasonal norms grounded via' : 'Live forecast grounded via'} Google Search:
            </span>
            {weather.sources.slice(0, 6).map((s, i) => (
              <a
                key={i}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-sky-200 text-sky-800 hover:bg-sky-100 font-semibold max-w-[190px]"
              >
                <span className="truncate">{s.title}</span>
                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
              </a>
            ))}
          </div>
        )}

        {/* Days */}
        {selectedRoute.days.map((day) => {
          const dayWx = weather?.daySummaries.find((w) => w.dayNumber === day.dayNumber);
          return (
            <section key={day.dayNumber} className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
              <div className="px-5 py-4 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider">
                      Day {day.dayNumber}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">{day.date}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border capitalize ${
                      day.fatigueRisk === 'high' ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : day.fatigueRisk === 'elevated' ? 'bg-amber-50 text-amber-800 border-amber-200'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}>
                      Fatigue: {day.fatigueRisk}
                    </span>
                    {day.feasible && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <ShieldCheck className="w-3 h-3" /> Feasible
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 mt-1">
                    {day.startLocation} → {day.endLocation}
                  </h2>
                </div>

                <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <span>{formatDist(day.distanceKm, prefs.distanceUnit)} · {formatDur(day.drivingDurationMin)} drive</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFocusedDayNumber(day.dayNumber);
                      setTab('routes');
                    }}
                    className="px-2.5 h-7 rounded-lg bg-white border border-slate-200 hover:border-blue-400 text-blue-600 font-bold cursor-pointer"
                  >
                    Highlight Day
                  </button>
                </div>
              </div>

              {dayWx && (
                <div className="px-5 py-2.5 bg-sky-50/40 border-b border-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <span className="text-slate-800 font-medium inline-flex items-center gap-1.5">
                    <CloudSun className="w-4 h-4 text-sky-600 shrink-0" />
                    {dayWx.summary}
                  </span>
                  <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-1 rounded-lg">
                    {dayWx.drivingAdvisory}
                  </span>
                </div>
              )}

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

              {/* Timeline Events with Inline Scenic Notes & Weather */}
              <div className="p-5 space-y-3.5">
                {day.events.map((ev, idx) => {
                  const meta = EVENT_META[ev.type];
                  const Icon = meta.icon;
                  const noteObj = ev.poiId ? notesByStopId[ev.poiId] : undefined;
                  const wx = ev.poiId ? weatherByStopId.get(ev.poiId) : undefined;

                  return (
                    <div key={ev.id} className="flex items-start gap-3 relative">
                      {idx < day.events.length - 1 && (
                        <div className="absolute left-[15px] top-8 bottom-[-14px] w-px bg-slate-200" aria-hidden="true" />
                      )}
                      <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 z-10 ${meta.cls}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0 space-y-2 pb-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center flex-wrap gap-1.5">
                              <span className="text-xs font-extrabold text-slate-900">{ev.title}</span>
                              {ev.openStatus === 'open' && <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[9px] font-bold">Open</span>}
                              {ev.openStatus === 'tight' && <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[9px] font-bold">Tight window</span>}
                              {ev.openStatus === 'closed' && <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 text-[9px] font-bold">Check hours</span>}
                              {ev.openStatus === 'unknown' && <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px] font-bold">Hours est.</span>}
                            </div>
                            {ev.subtitle && <div className="text-[11px] text-slate-500">{ev.subtitle}</div>}
                          </div>

                          <div className="text-right shrink-0 tabular-nums">
                            <div className="text-xs font-bold text-slate-900">
                              {ev.startTime}{ev.durationMin > 0 ? ` – ${ev.endTime}` : ''}
                            </div>
                            {ev.cost ? (
                              <div className="text-[10px] font-semibold text-emerald-700">{formatMoney(ev.cost, request.currency)}</div>
                            ) : ev.distanceKm ? (
                              <div className="text-[10px] text-slate-400">{formatDist(ev.distanceKm, prefs.distanceUnit)}</div>
                            ) : null}
                          </div>
                        </div>

                        {/* Inline Scenic Notes + Stop Weather Card */}
                        {ev.poiId && (
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                            <div className="lg:col-span-7 space-y-1.5">
                              <textarea
                                rows={2}
                                value={noteObj?.text || ''}
                                onChange={(e) => updateStopNote(ev.poiId!, e.target.value)}
                                placeholder="Scenic notes (viewpoints, golden hour lighting, parking, food, trail tips)..."
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-blue-500 p-2.5 text-[11px] text-slate-800 outline-none resize-y"
                              />
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center flex-wrap gap-1">
                                  {NOTE_CHIPS.map((c) => (
                                    <button
                                      key={c}
                                      type="button"
                                      onClick={() => {
                                        const curr = noteObj?.text || '';
                                        const sep = curr.trim() && !curr.endsWith('\n') ? '\n' : '';
                                        updateStopNote(ev.poiId!, `${curr}${sep}${c} `);
                                      }}
                                      className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[9px] font-bold text-slate-500 cursor-pointer"
                                    >
                                      + {c.replace(':', '')}
                                    </button>
                                  ))}
                                </div>
                                {noteObj?.updatedAt && (
                                  <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-emerald-700">
                                    <Check className="w-2.5 h-2.5" /> Saved {noteObj.updatedAt}
                                  </span>
                                )}
                              </div>
                            </div>

                            {wx && (
                              <div className="lg:col-span-5 rounded-xl bg-sky-50/60 border border-sky-100 p-2.5 text-[11px] space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <WaymarkWeatherIcon icon={wx.icon} className="w-4 h-4 shrink-0" />
                                  <span className="font-extrabold text-slate-900 tabular-nums">
                                    {formatTemp(wx.highF, prefs.tempUnit)} / {formatTemp(wx.lowF, prefs.tempUnit)}
                                  </span>
                                  <span className="text-slate-600 truncate">{wx.condition}</span>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] font-semibold text-slate-600 tabular-nums">
                                  <span className="inline-flex items-center gap-1"><Droplets className="w-3 h-3 text-sky-500" />{Math.round(wx.precipChance)}%</span>
                                  <span className="inline-flex items-center gap-1"><Wind className="w-3 h-3 text-teal-600" />{prefs.distanceUnit === 'km' ? `${Math.round(wx.windMph * 1.609)} km/h` : `${Math.round(wx.windMph)} mph`}</span>
                                </div>
                                <div className="text-[10px] text-slate-600 flex items-start gap-1">
                                  <Backpack className="w-3 h-3 text-teal-600 shrink-0 mt-0.5" />
                                  <span>{wx.packingTip}</span>
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {day.overnightHub && (
                <div className="px-5 py-3 bg-indigo-50/40 border-t border-indigo-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-indigo-900 font-semibold">
                    Overnight hub: <strong>{day.overnightHub.city}</strong>
                  </span>
                  {editingHubDay === day.dayNumber ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={hubDraft}
                        onChange={(e) => setHubDraft(e.target.value)}
                        className="h-7 px-2.5 rounded-lg border border-indigo-200 bg-white text-xs outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (hubDraft.trim()) {
                            setCustomOvernight(day.dayNumber, hubDraft.trim(), day.overnightHub!.lat, day.overnightHub!.lng);
                          }
                          setEditingHubDay(null);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-blue-600 text-white font-bold text-[11px] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingHubDay(day.dayNumber);
                          setHubDraft(day.overnightHub!.city);
                        }}
                        className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                      >
                        Change city
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('explore')}
                        className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer"
                      >
                        View hotels →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
