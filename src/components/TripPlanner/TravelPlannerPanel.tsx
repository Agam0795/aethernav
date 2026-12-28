import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { formatDistance, formatDuration, getEstimatedArrivalTime } from '../../services/routingService';
import {
  RouteBadgeType,
  TouristSpot,
  RestStopSuggestion,
  RefuelStop,
  RouteRecommendation,
} from '../../types/navigation';
import {
  Compass,
  MapPin,
  Calendar,
  Clock,
  Fuel,
  Coffee,
  Landmark,
  Hotel,
  Shield,
  Sparkles,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  Check,
  AlertTriangle,
  Sliders,
  DollarSign,
  Maximize2,
  Minimize2,
  Navigation,
  ArrowRight,
  Info,
  Car,
  Utensils,
  Share2,
  Gauge,
  Zap,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';

export const TravelPlannerPanel: React.FC = () => {
  const {
    activeRoute,
    alternativeRoutes,
    selectedRouteIndex,
    selectRoute,
    origin,
    destination,
    waypoints,
    addTouristSpotAsStop,
    addRestStopAsStop,
    addRefuelStationAsStop,
    acceptRecommendation,
    dismissRecommendation,
    dismissedRecIds,
    travelPreferences,
    updateTravelPreferences,
    activePlannerTab,
    setActivePlannerTab,
    isTravelPlannerOpen,
    setIsTravelPlannerOpen,
    setSelectedPlace,
    setActiveModal,
    setMapCenter,
    setMapZoom,
    startNavigation,
    isNavigating,
    isPointerSelectionMode,
    isQuickCityBarOpen,
    settings,
    selectedRefuelStationId,
    setSelectedRefuelStationId,
    showFuelMapOverlay,
    setShowFuelMapOverlay,
  } = useNavigation();

  const [isMinimized, setIsMinimized] = useState<boolean>(false);
  const [filterCriteria, setFilterCriteria] = useState<RouteBadgeType | 'all'>('all');

  if (!activeRoute || isNavigating) return null;

  const allAvailableRoutes = [activeRoute, ...alternativeRoutes];
  const currency = travelPreferences.currencySymbol || '₹';

  // Active recommendations that have not been dismissed
  const activeRecs = (activeRoute.recommendations || []).filter(
    (r) => !dismissedRecIds.includes(r.id)
  );

  return (
    <>
      {/* 1. Smart Recommendation Pill (only when planner closed & no top banner active) */}
      {activeRecs.length > 0 && !isMinimized && !isTravelPlannerOpen && !isPointerSelectionMode && !isQuickCityBarOpen && (
        <div className="fixed top-[114px] left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-20 pointer-events-auto animate-in slide-in-from-top-3 hidden xl:block">
          <div className="rounded-2xl an-card p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 shrink-0">
                  {activeRecs[0].type === 'rest_stop' && <Coffee className="w-3.5 h-3.5" />}
                  {activeRecs[0].type === 'overnight' && <Hotel className="w-3.5 h-3.5" />}
                  {activeRecs[0].type === 'fuel' && <Fuel className="w-3.5 h-3.5" />}
                  {activeRecs[0].type === 'tourist' && <Landmark className="w-3.5 h-3.5" />}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 truncate">
                  Smart Suggestion
                </span>
              </div>
              <button
                onClick={() => dismissRecommendation(activeRecs[0].id)}
                className="text-slate-400 hover:text-slate-700 transition-colors p-0.5 cursor-pointer"
                title="Dismiss"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="mt-1.5 text-xs font-bold text-slate-900 leading-snug">
              {activeRecs[0].title}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
              {activeRecs[0].description}
            </p>

            <div className="mt-2.5 flex items-center justify-end gap-1.5">
              <button
                onClick={() => dismissRecommendation(activeRecs[0].id)}
                className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                Skip
              </button>
              <button
                onClick={() => acceptRecommendation(activeRecs[0])}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>{activeRecs[0].actionLabel}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Main Travel Planner Panel (cleanly aligned in right slot above dock & below header) */}
      {isTravelPlannerOpen && (
        <aside
          aria-label="Travel Planner & Itinerary"
          className={`fixed top-[114px] right-4 z-30 w-[calc(100%-2rem)] max-w-[372px] pointer-events-auto flex flex-col rounded-2xl an-card overflow-hidden transition-all duration-300 animate-in slide-in-from-right ${
            isMinimized ? 'h-14' : 'bottom-[72px]'
          }`}
        >
          {/* Header Bar */}
          <div className="px-4 py-3 bg-gradient-to-r from-slate-900 via-slate-800 to-cyan-950 text-white flex items-center justify-between shrink-0 shadow-md">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
                <Compass className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-xs font-black tracking-wider uppercase text-cyan-300 flex items-center gap-1.5 truncate">
                  <span>Travel Planner & Itinerary</span>
                </h2>
                <div className="flex items-center gap-1 text-[11px] font-bold text-slate-200 truncate">
                  <span className="truncate">{origin?.name || 'Start'}</span>
                  <ArrowRight className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span className="truncate">{destination?.name || 'Destination'}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                title={isMinimized ? 'Expand Panel' : 'Minimize Panel'}
              >
                {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
              </button>
              <button
                onClick={() => setIsTravelPlannerOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Close Planner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Trip Quick Metrics Summary Strip */}
              <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between text-xs shrink-0">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Total Distance</span>
                  <span className="font-extrabold text-slate-900">
                    {formatDistance(activeRoute.distanceMeters, settings.imperialUnits)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Driving Time</span>
                  <span className="font-extrabold text-cyan-700">{formatDuration(activeRoute.durationSeconds)}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Est. Fuel Cost</span>
                  <span className="font-extrabold text-emerald-700">
                    {currency}{activeRoute.fuelPlan?.totalFuelCost || activeRoute.fuelEstimate?.costEstimateUsd}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Tolls</span>
                  <span className="font-extrabold text-slate-700">
                    {activeRoute.tollEstimate?.hasTolls ? `${currency}${activeRoute.tollEstimate.totalCost}` : 'Free'}
                  </span>
                </div>
              </div>

              {/* Navigation Tabs Bar */}
              <div className="px-2 pt-2 bg-white border-b border-slate-100 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0 text-xs">
                {[
                  { id: 'overview', label: `Routes (${allAvailableRoutes.length})`, icon: <Navigation className="w-3.5 h-3.5" /> },
                  { id: 'itinerary', label: 'Itinerary', icon: <Calendar className="w-3.5 h-3.5" /> },
                  { id: 'tourist', label: `Tourist (${activeRoute.touristSpots?.length || 0})`, icon: <Landmark className="w-3.5 h-3.5" /> },
                  { id: 'rest_stops', label: `Rest (${activeRoute.restStops?.length || 0})`, icon: <Coffee className="w-3.5 h-3.5" /> },
                  { id: 'fuel', label: 'Fuel Management', icon: <Fuel className="w-3.5 h-3.5" /> },
                  { id: 'hotels', label: 'Overnight', icon: <Hotel className="w-3.5 h-3.5" /> },
                  { id: 'comparison', label: 'Compare', icon: <Sliders className="w-3.5 h-3.5" /> },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActivePlannerTab(tab.id as any)}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-t-xl font-bold whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                      activePlannerTab === tab.id
                        ? 'border-cyan-600 text-cyan-700 bg-cyan-50/60'
                        : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>

              {/* Tab Content Body (Scrollable) */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
                {/* TAB 1: ROUTES OVERVIEW */}
                {activePlannerTab === 'overview' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Available Route Options
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">Click a route to select</span>
                    </div>

                    {allAvailableRoutes.map((route, idx) => {
                      const isSelected = selectedRouteIndex === idx;
                      const distKm = (route.distanceMeters / 1000).toFixed(1);

                      return (
                        <div
                          key={route.id}
                          onClick={() => selectRoute(idx)}
                          className={`rounded-2xl p-3.5 border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-cyan-50/70 border-cyan-400 ring-2 ring-cyan-500/20 shadow-md'
                              : 'bg-white border-slate-200 hover:border-cyan-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                                    idx === 0
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : idx === 1
                                      ? 'bg-purple-100 text-purple-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {idx === 0 ? 'Fastest' : idx === 1 ? 'Cultural & Scenic' : 'Toll-Free Byway'}
                                </span>
                                {isSelected && (
                                  <span className="flex items-center gap-1 text-[10px] font-bold text-cyan-700 bg-cyan-100/70 px-2 py-0.5 rounded-full">
                                    <Check className="w-3 h-3" /> Active
                                  </span>
                                )}
                              </div>
                              <h3 className="font-extrabold text-sm text-slate-900 mt-1">{route.name}</h3>
                            </div>

                            <div className="text-right shrink-0">
                              <span className="font-extrabold text-sm text-slate-900 block">
                                {formatDuration(route.durationSeconds)}
                              </span>
                              <span className="text-[11px] text-slate-500">{distKm} km</span>
                            </div>
                          </div>

                          {/* Major Highways & Cities Passed */}
                          <div className="mt-2.5 pt-2 border-t border-slate-100 space-y-1.5">
                            {route.majorHighways && route.majorHighways.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Roads:</span>
                                {route.majorHighways.slice(0, 3).map((hw, hIdx) => (
                                  <span
                                    key={hIdx}
                                    className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold text-[10px]"
                                  >
                                    {hw}
                                  </span>
                                ))}
                              </div>
                            )}

                            {route.citiesAlongRoute && route.citiesAlongRoute.length > 0 && (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-[10px] font-bold text-slate-400 uppercase">Passes Through:</span>
                                {route.citiesAlongRoute.slice(0, 4).map((c) => (
                                  <span
                                    key={c.id}
                                    className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-800 font-semibold text-[10px] border border-cyan-100"
                                  >
                                    {c.name}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Toll and Tourist Stats */}
                            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                              <span>
                                Tolls: <strong className="text-slate-800">{route.tollEstimate?.hasTolls ? `${currency}${route.tollEstimate.totalCost}` : 'Free'}</strong>
                              </span>
                              <span>
                                Fuel: <strong className="text-slate-800">{currency}{route.fuelPlan?.totalFuelCost || 0}</strong>
                              </span>
                              <span>
                                Tourist spots: <strong className="text-purple-700">{route.touristSpots?.length || 0}</strong>
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* TAB 2: DAY-BY-DAY ITINERARY */}
                {activePlannerTab === 'itinerary' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Trip Timeline ({activeRoute.dailyItineraries?.length || 1} {activeRoute.dailyItineraries?.length === 1 ? 'Day' : 'Days'})
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">Starts {travelPreferences.startTime}</span>
                    </div>

                    {(activeRoute.dailyItineraries || []).map((day) => (
                      <div key={day.dayNumber} className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm">
                        {/* Day Header Banner */}
                        <div className="px-3.5 py-2.5 bg-slate-900 text-white flex items-center justify-between">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-cyan-400">
                              DAY {day.dayNumber} • {day.date}
                            </span>
                            <h3 className="font-extrabold text-xs text-white">
                              {day.startLocation} → {day.endLocation}
                            </h3>
                          </div>
                          <div className="text-right text-[11px]">
                            <span className="font-bold text-white block">{day.distanceKm} km</span>
                            <span className="text-slate-400">{Math.round(day.drivingTimeMinutes / 60)}h driving</span>
                          </div>
                        </div>

                        {/* Day Timeline Events */}
                        <div className="p-3.5 space-y-3">
                          {day.timeline.map((evt, eIdx) => {
                            let icon = <Navigation className="w-3.5 h-3.5 text-cyan-600" />;
                            let bg = 'bg-cyan-50 border-cyan-200';
                            if (evt.type === 'rest_stop') {
                              icon = <Coffee className="w-3.5 h-3.5 text-teal-600" />;
                              bg = 'bg-teal-50 border-teal-200';
                            } else if (evt.type === 'tourist_spot') {
                              icon = <Landmark className="w-3.5 h-3.5 text-purple-600" />;
                              bg = 'bg-purple-50 border-purple-200';
                            } else if (evt.type === 'lunch') {
                              icon = <Utensils className="w-3.5 h-3.5 text-orange-600" />;
                              bg = 'bg-orange-50 border-orange-200';
                            } else if (evt.type === 'fuel') {
                              icon = <Fuel className="w-3.5 h-3.5 text-rose-600" />;
                              bg = 'bg-rose-50 border-rose-200';
                            } else if (evt.type === 'overnight_arrival') {
                              icon = <Hotel className="w-3.5 h-3.5 text-indigo-600" />;
                              bg = 'bg-indigo-50 border-indigo-200';
                            }

                            return (
                              <div key={eIdx} className="flex items-start gap-2.5 relative">
                                {eIdx < day.timeline.length - 1 && (
                                  <div className="absolute left-3.5 top-6 bottom-0 w-0.5 bg-slate-100" />
                                )}
                                <span className={`w-7 h-7 rounded-xl border flex items-center justify-center shrink-0 ${bg}`}>
                                  {icon}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-extrabold text-xs text-slate-900 truncate">{evt.title}</h4>
                                    <span className="font-black text-[11px] text-cyan-700 shrink-0">{evt.time}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{evt.description}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Day Summary Footer */}
                        <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-600">
                          <span>Fuel: <strong>{day.fuelRequiredL} L ({currency}{day.fuelCost})</strong></span>
                          <span>Breaks: <strong>{day.breakTimeMinutes} mins</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 3: TOURIST SPOTS ALONG ROUTE */}
                {activePlannerTab === 'tourist' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Attractions Along Route
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">Within 25 km detour</span>
                    </div>

                    {(!activeRoute.touristSpots || activeRoute.touristSpots.length === 0) ? (
                      <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        No major tourist attractions detected directly on this specific corridor.
                      </div>
                    ) : (
                      activeRoute.touristSpots.map((spot) => (
                        <div key={spot.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                          {spot.photoUrl && (
                            <div className="h-28 w-full relative overflow-hidden bg-slate-100">
                              <img src={spot.photoUrl} alt={spot.name} className="w-full h-full object-cover" />
                              <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-sm text-white text-[10px] font-extrabold uppercase">
                                ★ {spot.rating} ({spot.reviewsCount.toLocaleString()})
                              </div>
                              <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-purple-600 text-white text-[10px] font-bold">
                                {spot.distanceFromRouteKm} km detour
                              </div>
                            </div>
                          )}

                          <div className="p-3">
                            <h4 className="font-extrabold text-xs text-slate-900">{spot.name}</h4>
                            <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{spot.description}</p>

                            <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 mt-2">
                              <span>Detour: ~{spot.detourMinutes} mins</span>
                              <span>Est. visit: {Math.round(spot.estimatedVisitTimeMinutes / 60)}h</span>
                            </div>

                            <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setMapCenter(spot.coordinates);
                                  setMapZoom(15);
                                }}
                                className="px-2.5 py-1 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
                              >
                                View on Map
                              </button>
                              <button
                                onClick={() => addTouristSpotAsStop(spot)}
                                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-sm shadow-purple-600/30 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Stop</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 4: REST STOPS */}
                {activePlannerTab === 'rest_stops' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                        Suggested Stoppage & Rest Stops
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">Every ~2.5 hrs of driving</span>
                    </div>

                    {(!activeRoute.restStops || activeRoute.restStops.length === 0) ? (
                      <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        This route is under 2 hours, so no mandatory rest stops are scheduled.
                      </div>
                    ) : (
                      activeRoute.restStops.map((stop) => (
                        <div key={stop.id} className="rounded-2xl border border-slate-200 p-3.5 bg-white shadow-sm space-y-2">
                          <div className="flex items-start justify-between">
                            <div>
                              <span className="text-[10px] font-black uppercase text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                                Recommended Arrival: {stop.recommendedReachTime}
                              </span>
                              <h4 className="font-extrabold text-sm text-slate-900 mt-1">{stop.name}</h4>
                            </div>
                            <span className="text-xs font-bold text-slate-500">{stop.stopDurationMinutes} min stop</span>
                          </div>

                          <p className="text-[11px] text-slate-600">{stop.reason}</p>

                          <div className="flex items-center gap-1.5 flex-wrap pt-1">
                            {stop.facilities.map((f, fIdx) => (
                              <span key={fIdx} className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-semibold">
                                ✓ {f}
                              </span>
                            ))}
                          </div>

                          <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setMapCenter(stop.coordinates);
                                setMapZoom(15);
                              }}
                              className="px-2.5 py-1 text-slate-600 hover:text-slate-900 font-bold text-xs cursor-pointer"
                            >
                              View on Map
                            </button>
                            <button
                              onClick={() => addRestStopAsStop(stop)}
                              className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm shadow-teal-600/30 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add Rest Stop</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 5: FUEL MANAGEMENT */}
                {activePlannerTab === 'fuel' && (() => {
                  const routeDistanceKm = Math.round((activeRoute.distanceMeters || 0) / 1000);
                  const vehicleMileage = Math.max(1, travelPreferences.vehicleMileageKmPerL || 15);
                  const tankCap = Math.max(1, travelPreferences.fuelTankCapacityL || 45);
                  const fuelNeededL = Number((routeDistanceKm / vehicleMileage).toFixed(1));
                  const consumptionPct = Math.round((fuelNeededL / tankCap) * 100);
                  const cappedBarPct = Math.min(100, consumptionPct);
                  const remainingL = Math.max(0, Number((tankCap - fuelNeededL).toFixed(1)));
                  const isRefuelRequired = fuelNeededL > tankCap;
                  const deficitL = isRefuelRequired ? Number((fuelNeededL - tankCap).toFixed(1)) : 0;
                  const fullTankKm = Math.round(tankCap * vehicleMileage);
                  const tanksRequired = (routeDistanceKm / fullTankKm).toFixed(1);

                  return (
                    <div className="space-y-4">
                      {/* Header with Map Visualization Toggle */}
                      <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                        <div>
                          <span className="text-xs font-black text-slate-900 uppercase tracking-wider block">
                            Fuel Management & Range Intelligence
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Tailor vehicle efficiency & tank capacity to map your trip's fuel consumption
                          </span>
                        </div>
                        <button
                          onClick={() => setShowFuelMapOverlay(!showFuelMapOverlay)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                            showFuelMapOverlay
                              ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/30'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                          title="Toggle color-coded fuel range segments on the map"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{showFuelMapOverlay ? 'Map Fuel View: ON' : 'Map Fuel View: OFF'}</span>
                        </button>
                      </div>

                      {/* SECTION 1: VEHICLE EFFICIENCY & TANK CAPACITY CONFIGURATION */}
                      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3.5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center font-bold text-xs">
                              <Car className="w-4 h-4" />
                            </span>
                            <div>
                              <h4 className="font-extrabold text-xs text-slate-900 uppercase tracking-wider">
                                Vehicle Specs & Efficiency
                              </h4>
                              <p className="text-[10px] text-slate-500">Configure parameters for accurate route refueling math</p>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-cyan-600 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200">
                            Live Calibrated
                          </span>
                        </div>

                        {/* Vehicle Efficiency (km/l) Input */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                              <span>Vehicle Efficiency (km/l):</span>
                              <span className="text-cyan-700 font-extrabold">{travelPreferences.vehicleMileageKmPerL} km/l</span>
                            </label>
                            <span className="text-[10px] text-slate-400">Kilometers per Litre</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="1"
                              max="80"
                              step="0.5"
                              value={travelPreferences.vehicleMileageKmPerL}
                              onChange={(e) => updateTravelPreferences({ vehicleMileageKmPerL: Math.max(1, parseFloat(e.target.value) || 1) })}
                              className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            />
                            {/* Mileage Presets */}
                            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                              {[
                                { label: '🏍️ Bike', val: 35 },
                                { label: '🚗 Hatch', val: 18 },
                                { label: '🚙 Sedan', val: 15 },
                                { label: '🚐 SUV', val: 11 },
                                { label: '⚡ Hybrid', val: 24 },
                              ].map((preset) => (
                                <button
                                  key={preset.label}
                                  onClick={() => updateTravelPreferences({ vehicleMileageKmPerL: preset.val })}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                    travelPreferences.vehicleMileageKmPerL === preset.val
                                      ? 'bg-cyan-500 text-white shadow-xs'
                                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                  }`}
                                >
                                  {preset.label} ({preset.val})
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Fuel Tank Capacity (L) Input */}
                        <div className="space-y-1.5 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                              <span>Fuel Tank Capacity (L):</span>
                              <span className="text-cyan-700 font-extrabold">{travelPreferences.fuelTankCapacityL} Litres</span>
                            </label>
                          <span className="text-[10px] text-slate-400">Full Volume</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="5"
                            max="200"
                            step="1"
                            value={travelPreferences.fuelTankCapacityL}
                            onChange={(e) => updateTravelPreferences({ fuelTankCapacityL: Math.max(5, parseInt(e.target.value) || 5) })}
                            className="w-24 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                          {/* Tank Presets */}
                          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                            {[
                              { label: '15 L (2-W)', val: 15 },
                              { label: '35 L (Compact)', val: 35 },
                              { label: '45 L (Standard)', val: 45 },
                              { label: '60 L (SUV)', val: 60 },
                              { label: '75 L (Full SUV)', val: 75 },
                            ].map((preset) => (
                              <button
                                key={preset.val}
                                onClick={() => updateTravelPreferences({ fuelTankCapacityL: preset.val })}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                  travelPreferences.fuelTankCapacityL === preset.val
                                    ? 'bg-cyan-500 text-white shadow-xs'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {preset.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Current Fuel Level in Tank Slider */}
                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-bold text-slate-700">
                            Current Fuel Level: <strong className="text-cyan-700">{travelPreferences.currentFuelPercent}%</strong> ({((travelPreferences.fuelTankCapacityL * travelPreferences.currentFuelPercent) / 100).toFixed(1)} L)
                          </label>
                          <div className="flex items-center gap-1">
                            {[25, 50, 75, 100].map((pct) => (
                              <button
                                key={pct}
                                onClick={() => updateTravelPreferences({ currentFuelPercent: pct })}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition-colors cursor-pointer ${
                                  travelPreferences.currentFuelPercent === pct
                                    ? 'bg-cyan-600 text-white'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                              >
                                {pct}%
                              </button>
                            ))}
                          </div>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="100"
                          step="5"
                          value={travelPreferences.currentFuelPercent}
                          onChange={(e) => updateTravelPreferences({ currentFuelPercent: parseInt(e.target.value) })}
                          className="w-full accent-cyan-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
                        />
                      </div>

                      {/* Fuel Price per Litre */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-[11px] font-bold text-slate-700">Fuel Price ({currency}/L):</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-400 font-bold text-xs">{currency}</span>
                          <input
                            type="number"
                            min="1"
                            max="500"
                            step="1"
                            value={travelPreferences.fuelPrice}
                            onChange={(e) => updateTravelPreferences({ fuelPrice: Math.max(1, parseFloat(e.target.value) || 1) })}
                            className="w-20 px-2 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-900 text-right focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          />
                        </div>
                      </div>
                    </div>

                    {/* SECTION 2: TRIP FUEL USAGE & RANGE INTELLIGENCE CARD */}
                    <div className="rounded-2xl p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 text-white shadow-xl space-y-3.5 border border-cyan-900/40">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold">
                            <Fuel className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-extrabold text-sm block">Trip Fuel Consumption</span>
                            <span className="text-[10px] text-cyan-300">
                              Based on {formatDistance(activeRoute.distanceMeters, settings.imperialUnits)} total distance
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-black px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                          {travelPreferences.currentFuelPercent}% Tank Full
                        </span>
                      </div>

                      {/* Visual Dynamic Fuel Consumption Meter */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                          <span>0 km (Start)</span>
                          <span className="text-cyan-300 font-bold">
                            Safe Limit: ~{activeRoute.fuelPlan ? Math.round(activeRoute.fuelPlan.currentRangeKm * 0.82) : 0} km
                          </span>
                          <span className={activeRoute.fuelPlan?.needsRefueling ? 'text-rose-400 font-bold' : 'text-emerald-400 font-bold'}>
                            {activeRoute.fuelPlan?.needsRefueling
                              ? `Empty at ~${activeRoute.fuelPlan.exhaustionPointKm} km`
                              : `${Math.round(activeRoute.distanceMeters / 1000)} km (End)`}
                          </span>
                        </div>

                        {/* Multi-Segment Range Bar */}
                        <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden p-0.5 border border-slate-700 flex gap-0.5">
                          {/* Segment 1: Safe Range */}
                          <div
                            className="h-full rounded-l-full bg-gradient-to-r from-emerald-500 to-cyan-400 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                (((activeRoute.fuelPlan?.currentRangeKm || 0) * 0.82) / (activeRoute.distanceMeters / 1000)) * 100
                              )}%`,
                            }}
                            title="Safe Driving Range (Green)"
                          />
                          {/* Segment 2: Low-Fuel Reserve Range */}
                          <div
                            className="h-full bg-amber-400 transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                (((activeRoute.fuelPlan?.currentRangeKm || 0) * 0.18) / (activeRoute.distanceMeters / 1000)) * 100
                              )}%`,
                            }}
                            title="Reserve Warning Range (Amber)"
                          />
                          {/* Segment 3: Fuel Deficit (if any) */}
                          {activeRoute.fuelPlan?.needsRefueling && (
                            <div
                              className="h-full rounded-r-full bg-rose-500 animate-pulse transition-all"
                              style={{
                                width: `${Math.max(
                                  0,
                                  100 -
                                    (((activeRoute.fuelPlan?.currentRangeKm || 0)) / (activeRoute.distanceMeters / 1000)) * 100
                                )}%`,
                              }}
                              title="Fuel Deficit / Refueling Required (Red)"
                            />
                          )}
                        </div>

                        <div className="flex items-center justify-between text-[9px] text-slate-400 pt-0.5">
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" /> Safe Range
                          </span>
                          <span className="flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-amber-400" /> Reserve (&lt;18%)
                          </span>
                          {activeRoute.fuelPlan?.needsRefueling && (
                            <span className="flex items-center gap-1 text-rose-400 font-bold">
                              <span className="w-2 h-2 rounded-full bg-rose-500" /> Refuel Required
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 4-Tile Analytics Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-center">
                        <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Current Range</span>
                          <span className="font-black text-sm text-cyan-300">
                            {activeRoute.fuelPlan?.currentRangeKm || 0} km
                          </span>
                        </div>
                        <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Full Tank Range</span>
                          <span className="font-black text-sm text-sky-200">
                            {activeRoute.fuelPlan?.fullTankRangeKm || Math.round(travelPreferences.fuelTankCapacityL * travelPreferences.vehicleMileageKmPerL)} km
                          </span>
                        </div>
                        <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Total Fuel Needed</span>
                          <span className="font-black text-sm text-white">
                            {activeRoute.fuelPlan?.totalFuelRequiredL || 0} L
                          </span>
                        </div>
                        <div className="bg-white/5 p-2 rounded-xl border border-white/5">
                          <span className="text-[10px] text-slate-400 block uppercase font-bold">Est. Fuel Cost</span>
                          <span className="font-black text-sm text-emerald-400">
                            {currency}{activeRoute.fuelPlan?.totalFuelCost || 0}
                          </span>
                        </div>
                      </div>

                      {/* Fuel Coverage Status Banner */}
                      {activeRoute.fuelPlan?.needsRefueling ? (
                        <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                          <div className="space-y-1">
                            <span className="font-bold text-rose-300 block">
                              Refueling Required on this Route
                            </span>
                            <p className="text-[11px] leading-relaxed">
                              Your vehicle's current tank ({activeRoute.fuelPlan.currentRangeKm} km) will be exhausted near <strong>km {activeRoute.fuelPlan.exhaustionPointKm}</strong>. We've identified <strong>{activeRoute.fuelPlan.refuelStops.length} strategic highway petrol pump(s)</strong> along the route to keep your journey uninterrupted.
                            </p>
                            <button
                              onClick={() => {
                                if (activeRoute.fuelPlan?.refuelStops?.[0]) {
                                  setMapCenter(activeRoute.fuelPlan.refuelStops[0].coordinates);
                                  setMapZoom(15);
                                  setSelectedRefuelStationId(activeRoute.fuelPlan.refuelStops[0].id);
                                }
                              }}
                              className="mt-1 text-[11px] font-extrabold text-cyan-300 hover:text-cyan-200 underline cursor-pointer flex items-center gap-1"
                            >
                              <span>View first refueling pump on map</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <span className="font-bold text-[11px]">
                            Full trip reachable on current fuel! You have approximately {((activeRoute.fuelPlan?.currentRangeKm || 0) - (activeRoute.distanceMeters / 1000)).toFixed(0)} km buffer range remaining.
                          </span>
                        </div>
                      )}
                    </div>

                    {/* SECTION 3: RECOMMENDED HIGHWAY PETROL STATIONS ALONG ROUTE */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="font-black text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                          <Fuel className="w-3.5 h-3.5 text-rose-600" />
                          <span>Recommended Highway Refuel Stations ({activeRoute.fuelPlan?.refuelStops?.length || 0})</span>
                        </h4>
                        <span className="text-[10px] text-slate-400">Positioned by fuel depletion</span>
                      </div>

                      {(!activeRoute.fuelPlan?.refuelStops || activeRoute.fuelPlan.refuelStops.length === 0) ? (
                        <div className="p-4 text-center text-slate-600 bg-emerald-50 rounded-2xl border border-emerald-200">
                          <CheckCircle2 className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
                          <div className="font-bold text-slate-900">No Intermediate Refueling Required</div>
                          <div className="text-[11px] text-slate-600 mt-0.5">
                            Your current fuel level covers the full {formatDistance(activeRoute.distanceMeters, settings.imperialUnits)} drive. You can still view nearby pumps along the way.
                          </div>
                        </div>
                      ) : (
                        activeRoute.fuelPlan.refuelStops.map((st, idx) => (
                          <div
                            key={st.id}
                            className={`rounded-2xl border transition-all p-3.5 bg-white shadow-sm space-y-2.5 ${
                              selectedRefuelStationId === st.id
                                ? 'border-cyan-500 ring-2 ring-cyan-500/30 bg-cyan-50/20'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                    Refuel Stop #{idx + 1} • km {st.atKm}
                                  </span>
                                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                                    {st.distanceFromRouteKm} km detour
                                  </span>
                                </div>
                                <h5 className="font-extrabold text-sm text-slate-900 mt-1">{st.stationName}</h5>
                                <div className="text-[11px] text-slate-500 font-medium">{st.brand}</div>
                              </div>
                              <div className="text-right shrink-0">
                                <span className="text-xs font-black text-rose-600 block">~{st.remainingRangeBeforeKm} km</span>
                                <span className="text-[10px] text-slate-400">range before pump</span>
                              </div>
                            </div>

                            {/* Refuel details banner */}
                            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                              <div>
                                <span className="text-[10px] text-slate-400 block uppercase font-bold">Recommended Refill</span>
                                <span className="font-extrabold text-slate-800">{st.litresToRefuel} Litres</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block uppercase font-bold">Estimated Cost</span>
                                <span className="font-extrabold text-emerald-600">{currency}{st.estimatedCost}</span>
                              </div>
                              <div>
                                <span className="text-[10px] text-slate-400 block uppercase font-bold">Projected Arrival</span>
                                <span className="font-extrabold text-slate-700">{st.estimatedReachTime}</span>
                              </div>
                            </div>

                            {/* Station Amenities Badges */}
                            {st.amenities && st.amenities.length > 0 && (
                              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                                {st.amenities.map((amenity) => (
                                  <span
                                    key={amenity}
                                    className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold"
                                  >
                                    ✓ {amenity}
                                  </span>
                                ))}
                              </div>
                            )}

                            {/* Actions Buttons */}
                            <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                              <button
                                onClick={() => {
                                  setSelectedRefuelStationId(st.id);
                                  setMapCenter(st.coordinates);
                                  setMapZoom(16);
                                }}
                                className="px-3 py-1.5 text-slate-700 hover:text-cyan-700 hover:bg-cyan-50 rounded-xl font-bold text-xs transition-colors flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View on Map</span>
                              </button>
                              <button
                                onClick={() => addRefuelStationAsStop(st)}
                                className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm shadow-rose-600/30 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add to Route Stops</span>
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* SECTION 4: HIGHWAY FUEL EFFICIENCY & DRIVING TIPS */}
                    <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center gap-1.5 font-extrabold text-slate-800 text-[11px] uppercase tracking-wider">
                        <Zap className="w-3.5 h-3.5 text-amber-500" />
                        <span>Highway Fuel Economy Advice</span>
                      </div>
                      <ul className="space-y-1.5 text-[11px] text-slate-600 list-disc pl-4">
                        <li>
                          <strong>Cruising Sweet Spot:</strong> Maintaining a steady 80–90 km/h on expressways improves fuel economy by 15–20% compared to driving at 120 km/h.
                        </li>
                        <li>
                          <strong>Cold Tire Pressure:</strong> Under-inflated tires increase rolling resistance by 10%, costing up to 1 extra litre of fuel per 100 km.
                        </li>
                        <li>
                          <strong>Strategic Refueling:</strong> Expressway service stations typically offer cleaner fuel and calibrated dispensers with highway rest amenities.
                        </li>
                      </ul>
                    </div>
                  </div>
                );
              })()}

                {/* TAB 6: OVERNIGHT STAYS */}
                {activePlannerTab === 'hotels' && (
                  <div className="space-y-4">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
                      Smart Overnight Stays & Lodging Hubs
                    </span>

                    {(!activeRoute.overnightSuggestions || activeRoute.overnightSuggestions.length === 0) ? (
                      <div className="p-5 text-center text-slate-600 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        This journey is well within your {travelPreferences.maxDailyDrivingHours}h daily driving limit. No mandatory overnight stay required.
                      </div>
                    ) : (
                      activeRoute.overnightSuggestions.map((ov, oIdx) => (
                        <div key={oIdx} className="rounded-2xl border border-indigo-200 p-4 bg-indigo-50/40 shadow-sm space-y-3">
                          <div className="flex items-start justify-between">
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 bg-indigo-100/80 px-2 py-0.5 rounded-full">
                                Recommended Stopover Hub
                              </span>
                              <h4 className="font-black text-base text-slate-900 mt-1">{ov.city}</h4>
                            </div>
                            <div className="text-right text-xs">
                              <span className="font-extrabold text-slate-800 block">Arrive ~{ov.recommendedArrival}</span>
                              <span className="text-slate-500">Depart {ov.nextDayDeparture}</span>
                            </div>
                          </div>

                          <p className="text-[11px] text-slate-700 leading-relaxed bg-white p-2.5 rounded-xl border border-indigo-100">
                            {ov.reason}
                          </p>

                          {/* Hotels list */}
                          <div className="space-y-2 pt-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase block">
                              Verified Lodging Options in {ov.city}
                            </span>
                            {ov.suggestedHotels.map((h) => (
                              <div key={h.id} className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <h5 className="font-bold text-xs text-slate-900 truncate">{h.name}</h5>
                                  <span className="text-[10px] text-slate-500">★ {h.rating} • {h.priceLevel} • Secured Parking</span>
                                </div>
                                <button
                                  onClick={() => setSelectedPlace(h)}
                                  className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold text-[11px] shrink-0 cursor-pointer"
                                >
                                  Details
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {/* TAB 7: ROUTE COMPARISON MATRIX */}
                {activePlannerTab === 'comparison' && (
                  <div className="space-y-4">
                    <span className="text-xs font-black text-slate-800 uppercase tracking-wider block">
                      Multi-Factor Route Comparison
                    </span>

                    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-sm">
                      <table className="w-full text-left border-collapse text-[11px]">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-black border-b border-slate-200">
                            <th className="p-2.5">Route</th>
                            <th className="p-2.5">Distance</th>
                            <th className="p-2.5">Time</th>
                            <th className="p-2.5">Tolls</th>
                            <th className="p-2.5">Fuel</th>
                            <th className="p-2.5">Attractions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {allAvailableRoutes.map((r, rIdx) => {
                            const isSelected = selectedRouteIndex === rIdx;
                            return (
                              <tr
                                key={r.id}
                                onClick={() => selectRoute(rIdx)}
                                className={`cursor-pointer transition-colors ${
                                  isSelected ? 'bg-cyan-50/80 font-bold' : 'hover:bg-slate-50'
                                }`}
                              >
                                <td className="p-2.5 font-bold text-slate-900">
                                  {rIdx === 0 ? 'Route A (Fastest)' : rIdx === 1 ? 'Route B (Cultural)' : 'Route C (Scenic)'}
                                </td>
                                <td className="p-2.5">{(r.distanceMeters / 1000).toFixed(0)} km</td>
                                <td className="p-2.5">{formatDuration(r.durationSeconds)}</td>
                                <td className="p-2.5 text-slate-700">
                                  {r.tollEstimate?.hasTolls ? `${currency}${r.tollEstimate.totalCost}` : '₹0'}
                                </td>
                                <td className="p-2.5 text-emerald-700">
                                  {currency}{r.fuelPlan?.totalFuelCost || 0}
                                </td>
                                <td className="p-2.5 text-purple-700">{r.touristSpots?.length || 0} stops</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Travel Preferences Adjuster */}
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-cyan-600" />
                          <span>Vehicle & Travel Preferences</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Departure Time</label>
                          <input
                            type="time"
                            value={travelPreferences.startTime}
                            onChange={(e) => updateTravelPreferences({ startTime: e.target.value })}
                            className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Max Daily Driving</label>
                          <select
                            value={travelPreferences.maxDailyDrivingHours}
                            onChange={(e) => updateTravelPreferences({ maxDailyDrivingHours: Number(e.target.value) })}
                            className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          >
                            <option value={6}>6 Hours / day</option>
                            <option value={8}>8 Hours / day</option>
                            <option value={10}>10 Hours / day</option>
                            <option value={12}>12 Hours / day</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Mileage (km/L)</label>
                          <input
                            type="number"
                            value={travelPreferences.vehicleMileageKmPerL}
                            onChange={(e) => updateTravelPreferences({ vehicleMileageKmPerL: Number(e.target.value) })}
                            className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase block">Fuel Price ({currency}/L)</label>
                          <input
                            type="number"
                            value={travelPreferences.fuelPrice}
                            onChange={(e) => updateTravelPreferences({ fuelPrice: Number(e.target.value) })}
                            className="w-full mt-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white font-bold"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Quick Start Navigation Action Bar */}
              <div className="p-3 bg-white border-t border-slate-100 flex items-center justify-between gap-3 shrink-0">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Selected</span>
                  <span className="font-black text-xs text-slate-900 truncate block max-w-[170px]">
                    {activeRoute.name}
                  </span>
                </div>
                <button
                  onClick={startNavigation}
                  className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-cyan-600 via-cyan-500 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-black text-xs shadow-xl shadow-cyan-600/30 active:scale-95 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Navigation className="w-4 h-4 fill-white" />
                  <span>Start Turn-by-Turn Drive</span>
                </button>
              </div>
            </>
          )}
        </aside>
      )}
    </>
  );
};
