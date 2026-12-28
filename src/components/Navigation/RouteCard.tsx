import React, { useState } from 'react';
import { useNavigation } from '../../context/NavigationContext';
import { formatDistance, formatDuration, getEstimatedArrivalTime } from '../../services/routingService';
import { NavigationInstructions } from './NavigationInstructions';
import {
  Navigation,
  Zap,
  Leaf,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Play,
  ArrowRight,
  Share2,
  Calendar,
} from 'lucide-react';

export const RouteCard: React.FC = () => {
  const {
    activeRoute,
    alternativeRoutes,
    selectedRouteIndex,
    selectRoute,
    startNavigation,
    isNavigating,
    isTravelPlannerOpen,
    setIsTravelPlannerOpen,
    isPlacesPanelOpen,
    setIsPlacesPanelOpen,
    setActiveModal,
    setMapCenter,
    setMapZoom,
    settings,
    origin,
    destination,
  } = useNavigation();

  const [showDirectionsList, setShowDirectionsList] = useState(false);

  // Yield cleanly when right-side drawers or live HUD own the space
  if (!activeRoute || isNavigating || isTravelPlannerOpen || isPlacesPanelOpen) return null;

  const arrivalTime = getEstimatedArrivalTime(activeRoute.durationSeconds);
  const totalDistFormatted = formatDistance(activeRoute.distanceMeters, settings.imperialUnits);
  const totalDurFormatted = formatDuration(activeRoute.durationSeconds);

  return (
    <section
      aria-label="Active route summary"
      className="fixed bottom-[72px] left-4 right-4 md:left-auto md:right-4 z-25 md:w-[356px] pointer-events-auto animate-in slide-in-from-bottom-4"
    >
      <div className="rounded-2xl an-card overflow-hidden divide-y divide-slate-100">
        {/* Alternative Routes Pill Strip */}
        {alternativeRoutes.length > 0 && (
          <div className="px-3 py-2 bg-slate-50/90 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              onClick={() => selectRoute(0)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                selectedRouteIndex === 0
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80'
              }`}
            >
              <span>{activeRoute.name}</span>
              <span className={`tabular-nums ${selectedRouteIndex === 0 ? 'text-cyan-300' : 'text-slate-400'}`}>
                {totalDurFormatted}
              </span>
            </button>

            {alternativeRoutes.map((alt, idx) => (
              <button
                key={alt.id}
                onClick={() => selectRoute(idx + 1)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  selectedRouteIndex === idx + 1
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200/80'
                }`}
              >
                <span>{alt.name}</span>
                <span className={`tabular-nums ${selectedRouteIndex === idx + 1 ? 'text-cyan-300' : 'text-slate-400'}`}>
                  {formatDuration(alt.durationSeconds)}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Primary Metrics & Actions */}
        <div className="p-3.5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-[28px] font-extrabold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
                  {totalDurFormatted}
                </span>
                <span className="text-xs font-bold text-slate-500 tabular-nums">
                  {totalDistFormatted}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5 text-[11px] font-medium text-slate-500">
                <span className="tabular-nums">
                  ETA <strong className="text-slate-900 font-bold">{arrivalTime}</strong>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {activeRoute.trafficLevel === 'light' ? 'Light traffic' : 'Moderate traffic'}
                </span>
              </div>
            </div>

            {activeRoute.fuelEstimate && (
              <div className="flex flex-col items-end shrink-0">
                <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200/60 tabular-nums">
                  {settings.vehicleType === 'ev' ? (
                    <>
                      <Zap className="w-3 h-3 text-emerald-600" />
                      <span>{activeRoute.fuelEstimate.evKwh} kWh</span>
                    </>
                  ) : (
                    <>
                      <Leaf className="w-3 h-3 text-emerald-600" />
                      <span>{activeRoute.fuelEstimate.fuelLiters} L</span>
                    </>
                  )}
                </div>
                <span className="text-[10px] text-slate-400 mt-1 tabular-nums">
                  ~${activeRoute.fuelEstimate.costEstimateUsd} est.
                </span>
              </div>
            )}
          </div>

          {/* Origin -> Destination strip */}
          {origin && destination && (
            <div className="px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-semibold text-slate-700 truncate">{origin.name}</span>
              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              <span className="font-semibold text-slate-700 truncate">{destination.name}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={startNavigation}
              className="flex-1 h-10 px-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold text-xs shadow-md shadow-cyan-600/20 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>Start Drive</span>
            </button>

            <button
              onClick={() => setIsTravelPlannerOpen(true)}
              className="h-10 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              title="Open full itinerary & fuel planner"
            >
              <Calendar className="w-3.5 h-3.5 text-cyan-600" />
              <span>Plan</span>
            </button>

            <button
              onClick={() => setIsPlacesPanelOpen(true)}
              className="h-10 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-[11px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
              title="Explore places along route"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>POIs</span>
            </button>

            <button
              onClick={() => setActiveModal('share-route')}
              className="h-10 w-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              title="Export GPX / Share"
              aria-label="Export GPX"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Turn-by-Turn Accordion */}
        <button
          onClick={() => setShowDirectionsList(!showDirectionsList)}
          className="w-full px-3.5 py-2 bg-slate-50/70 hover:bg-slate-100/70 flex items-center justify-between text-[11px] font-bold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            <Navigation className="w-3 h-3 text-cyan-600" />
            <span>Turn-by-turn ({activeRoute.steps.length} steps)</span>
          </span>
          {showDirectionsList ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>

        {showDirectionsList && (
          <NavigationInstructions
            steps={activeRoute.steps}
            imperial={settings.imperialUnits}
            onSelectStep={(step) => {
              setMapCenter(step.location);
              setMapZoom(16);
            }}
          />
        )}
      </div>
    </section>
  );
};
