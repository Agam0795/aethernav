import React, { useMemo, useState } from 'react';
import { WaymarkView } from '../../types/waymark';
import { useWaymarkStore } from './useWaymarkStore';
import { flattenTripStops } from '../../services/waymarkService';
import { WaymarkItineraryView } from './WaymarkItineraryView';
import { WaymarkNotesWeatherView } from './WaymarkNotesWeatherView';
import { WaymarkBudgetView } from './WaymarkBudgetView';
import { useNavigation } from '../../context/NavigationContext';
import {
  Signpost,
  Map as MapIcon,
  CloudSun,
  Wallet,
  Plus,
  Trash2,
  ChevronDown,
  ArrowLeft,
  Check,
} from 'lucide-react';

interface WaymarkWorkspaceProps {
  onExitToLiveMap: () => void;
}

export const WaymarkWorkspace: React.FC<WaymarkWorkspaceProps> = ({ onExitToLiveMap }) => {
  const store = useWaymarkStore();
  const { setOrigin, setDestination, addWaypoint, clearRoute, setIsRoutePanelOpen } = useNavigation();
  const [activeView, setActiveView] = useState<WaymarkView>('itinerary');
  const [tripMenuOpen, setTripMenuOpen] = useState(false);
  const [focusNoteStopId, setFocusNoteStopId] = useState<string | null>(null);

  const flatStops = useMemo(() => flattenTripStops(store.activeTrip), [store.activeTrip]);

  const weatherByStopId = useMemo(() => {
    const map = new Map<string, NonNullable<typeof store.weather>['forecasts'][number]>();
    (store.weather?.forecasts || []).forEach((f) => map.set(f.stopId, f));
    return map;
  }, [store.weather]);

  const handleOpenNotesForStop = (stopId: string) => {
    setFocusNoteStopId(stopId);
    setActiveView('notes-weather');
  };

  const handleViewStopOnMap = (stopId: string) => {
    store.setSelectedLegKey(null);
    store.setSelectedStopId(stopId);
    setActiveView('itinerary');
  };

  const handleNavigateInAetherNav = () => {
    if (flatStops.length < 2) return;
    clearRoute();
    const first = flatStops[0].stop;
    const last = flatStops[flatStops.length - 1].stop;
    setOrigin({
      id: first.id,
      name: first.name,
      address: first.location,
      coordinates: first.coordinates,
    });
    setDestination({
      id: last.id,
      name: last.name,
      address: last.location,
      coordinates: last.coordinates,
    });
    flatStops.slice(1, -1).forEach((f) => {
      addWaypoint({
        id: f.stop.id,
        name: f.stop.name,
        address: f.stop.location,
        coordinates: f.stop.coordinates,
      });
    });
    setIsRoutePanelOpen(true);
    onExitToLiveMap();
  };

  const views: { id: WaymarkView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'itinerary', label: 'Itinerary & Map', icon: MapIcon },
    { id: 'notes-weather', label: 'Notes & Weather', icon: CloudSun },
    { id: 'budget', label: 'Summary & Budget', icon: Wallet },
  ];

  return (
    <div className="w-screen h-screen flex flex-col bg-[#f7f8fa] text-slate-900 overflow-hidden select-text">
      {/* Unified Top Workspace Header */}
      <header className="h-14 px-3 sm:px-4 bg-white border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 z-40">
        {/* Left: Back + Waymark Brand + Trip Switcher */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onExitToLiveMap}
            className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            title="Return to AetherNav Live Map"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Live Map</span>
          </button>

          <div className="h-5 w-px bg-slate-200 hidden sm:block" />

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-teal-600 to-slate-900 text-white flex items-center justify-center shadow-xs">
              <Signpost className="w-3.5 h-3.5" />
            </div>
            <span className="font-extrabold text-sm tracking-[-0.025em] text-slate-900 hidden md:inline">
              Waymark
            </span>
          </div>

          {/* Trip Switcher Dropdown */}
          <div className="relative min-w-0">
            <button
              type="button"
              onClick={() => setTripMenuOpen((v) => !v)}
              className="h-8 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-900 flex items-center gap-1.5 max-w-[180px] sm:max-w-[240px] cursor-pointer"
            >
              <span className="truncate">{store.activeTrip.name}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            </button>

            {tripMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setTripMenuOpen(false)}
                />
                <div className="absolute left-0 top-10 w-72 rounded-2xl bg-white border border-slate-200 shadow-2xl p-1.5 z-50 space-y-1">
                  <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Your Road Trips
                  </div>
                  {store.trips.map((t) => {
                    const isActive = t.id === store.activeTrip.id;
                    return (
                      <div
                        key={t.id}
                        className={`flex items-center justify-between gap-1 px-2.5 py-2 rounded-xl cursor-pointer transition-colors ${
                          isActive ? 'bg-teal-50 text-teal-900' : 'hover:bg-slate-50 text-slate-700'
                        }`}
                        onClick={() => {
                          store.setActiveTripId(t.id);
                          store.setSelectedLegKey(null);
                          store.setSelectedStopId(null);
                          setTripMenuOpen(false);
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{t.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {t.days.length} days · {t.days.reduce((s, d) => s + d.stops.length, 0)} stops
                          </div>
                        </div>
                        {store.trips.length > 1 && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              store.deleteTrip(t.id);
                            }}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Delete trip"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      store.createNewTrip();
                      setTripMenuOpen(false);
                      setActiveView('itinerary');
                    }}
                    className="w-full mt-1 pt-2 border-t border-slate-100 px-2.5 py-2 rounded-xl text-xs font-bold text-teal-700 hover:bg-teal-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New blank road trip</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center: 3 Connected View Switcher Tabs */}
        <nav
          aria-label="Waymark views"
          className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200/70 shrink-0"
        >
          {views.map((v) => {
            const Icon = v.icon;
            const active = activeView === v.id;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setActiveView(v.id)}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 h-7 rounded-lg text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-teal-600' : ''}`} />
                <span className="hidden sm:inline">{v.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Auto-Save Status */}
        <div className="hidden lg:flex items-center gap-1.5 text-[11px] font-medium text-slate-500 shrink-0 tabular-nums">
          <Check className="w-3.5 h-3.5 text-emerald-600" />
          <span>{store.lastSavedAt ? `Saved ${store.lastSavedAt}` : 'Auto-saved'}</span>
        </div>
      </header>

      {/* Active View Body */}
      {activeView === 'itinerary' && (
        <WaymarkItineraryView
          trip={store.activeTrip}
          flatStops={flatStops}
          legs={store.legs}
          prefs={store.prefs}
          selectedLegKey={store.selectedLegKey}
          selectedStopId={store.selectedStopId}
          weatherByStopId={weatherByStopId}
          isLoadingRoutes={store.isLoadingRoutes}
          onSelectLeg={store.setSelectedLegKey}
          onSelectStop={store.setSelectedStopId}
          onUpdatePrefs={store.updatePrefs}
          onUpdateStartDate={(startDate) => store.updateActiveTrip((t) => ({ ...t, startDate }))}
          onAddDay={store.addDay}
          onUpdateDayTitle={store.updateDayTitle}
          onRemoveDay={store.removeDay}
          onAddStop={(dayId, stop) => store.addStop(dayId, stop)}
          onRemoveStop={store.removeStop}
          onUpdateStopDuration={(stopId, durationMinutes) => store.updateStop(stopId, { durationMinutes })}
          onMoveStop={store.moveStop}
          onMoveStopStep={store.moveStopStep}
          onOpenNotesForStop={handleOpenNotesForStop}
          onNavigateInAetherNav={handleNavigateInAetherNav}
        />
      )}

      {activeView === 'notes-weather' && (
        <WaymarkNotesWeatherView
          trip={store.activeTrip}
          flatStops={flatStops}
          legs={store.legs}
          prefs={store.prefs}
          weather={store.weather}
          weatherByStopId={weatherByStopId}
          isLoadingWeather={store.isLoadingWeather}
          weatherError={store.weatherError}
          focusStopId={focusNoteStopId}
          onClearFocusStop={() => setFocusNoteStopId(null)}
          onUpdatePrefs={store.updatePrefs}
          onUpdateStartDate={(startDate) => store.updateActiveTrip((t) => ({ ...t, startDate }))}
          onFetchWeather={store.loadWeather}
          onUpdateStopNote={store.updateStopNote}
          onViewStopOnMap={handleViewStopOnMap}
        />
      )}

      {activeView === 'budget' && (
        <WaymarkBudgetView
          trip={store.activeTrip}
          flatStops={flatStops}
          legs={store.legs}
          prefs={store.prefs}
          weather={store.weather}
          onUpdateTripMeta={(patch) => store.updateActiveTrip((t) => ({ ...t, ...patch }))}
          onUpdateStopExpense={store.updateStopExpense}
          onUpdateLegExpense={store.updateLegExpense}
          onEstimateLegFuel={store.estimateLegFuel}
          onEstimateAllLegsFuel={store.estimateAllLegsFuel}
          onImportTripJson={store.importTripFromJson}
        />
      )}
    </div>
  );
};

